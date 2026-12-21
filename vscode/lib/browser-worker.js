'use strict';

// Dedicated browser worker. It is forked by lib/browser-tool.js with an
// operator-provided Node 22/24 and an absolute playwright-core package.
// Page content and model actions are untrusted; every action is bounded here.

const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { parseBrowserUrl, sameOrigin, allowedResource, boundNodes, renderNodes, MAX_TEXT } = require('./browser-policy');

const LAUNCH_ARGS = [
  '--disable-dev-shm-usage', '--disable-background-networking', '--disable-component-update',
  '--disable-default-apps', '--disable-sync', '--disable-extensions', '--mute-audio',
  '--no-first-run', '--no-default-browser-check', '--password-store=basic', '--use-mock-keychain'
];
// Root cannot use Chromium's setuid sandbox. This path is only reachable when
// the operator explicitly enables tvijo.browserAllowRoot.
function launchArgs(source = process) {
  const root = typeof source.getuid === 'function' && source.getuid() === 0;
  return root ? [...LAUNCH_ARGS, '--no-sandbox'] : [...LAUNCH_ARGS];
}
const SECRET = /(?:^|[^a-z])(pass(?:word)?|otp|one[-_ ]?time|token|secret|card|cvv|cvc|iban|routing|ssn|social[-_ ]?security)(?:$|[^a-z])/i;
const MAX_SCAN = 2000;
const MAX_SCREENSHOT = 2 * 1024 * 1024;

const state = { playwright: null, browser: null, context: null, page: null, origin: null, refs: new Map(), nextRef: 1, closed: false };

function send(message) {
  if (process.connected) process.send(message);
}

function safeError(error) {
  const raw = String(error?.message || error || 'browser failure');
  if (error?.code === 'stale_ref' || /not found|detached|no element|strict mode violation|element is not attached/i.test(raw)) return { reason: 'stale_ref', error: 'The element changed. Take a new snapshot.' };
  if (/timeout/i.test(raw)) return { reason: 'timeout', error: 'The browser action timed out.' };
  if (/Target page, context or browser has been closed|browser has been closed|crash/i.test(raw)) return { reason: 'browser_crashed', error: 'The browser session ended. Open the page again.' };
  return { reason: 'browser_error', error: raw.replace(/\s+/g, ' ').slice(0, 240) };
}

function isSecretField(descriptor) {
  return descriptor.type === 'password' || descriptor.type === 'file' ||
    /^(?:cc-|one-time-code$)/i.test(descriptor.autocomplete || '') || SECRET.test(descriptor.hint || '');
}

async function launch() {
  if (state.browser) return;
  const { chromium } = state.playwright;
  state.browser = await chromium.launch({ headless: true, args: launchArgs(), timeout: 15000 });
  state.context = await state.browser.newContext({
    viewport: { width: 1280, height: 800 }, serviceWorkers: 'block',
    acceptDownloads: false, ignoreHTTPSErrors: false, javaScriptEnabled: true
  });
  await state.context.route('**/*', route => {
    const request = route.request();
    if (allowedResource(request.url(), state.origin)) return route.continue();
    return route.abort('blockedbyclient');
  });
  state.context.on('page', page => {
    if (state.page && page !== state.page) page.close().catch(() => {});
  });
  state.page = await state.context.newPage();
  state.page.on('dialog', dialog => dialog.dismiss().catch(() => {}));
  state.page.on('popup', popup => popup.close().catch(() => {}));
  state.page.on('download', download => download.cancel().catch(() => {}));
  state.page.on('filechooser', chooser => chooser.setFiles([]).catch(() => {}));
}

async function snapshot(action = {}) {
  if (!state.page) return { ok: false, reason: 'no_session', error: 'Open a page first.' };
  const raw = await state.page.evaluate(scanPage, MAX_SCAN);
  const selected = boundNodes(raw.nodes, {
    find: action.find || '', offset: Number(action.offset) || 0,
    limit: action.auto ? 20 : 80, maxChars: action.auto ? 3000 : 8192
  });
  state.refs = new Map(selected.nodes.filter(node => node?.ref).map(node => [node.ref, '[data-tvijo-ref="' + node.ref + '"]']));
  return {
    ok: true, untrusted: true, action: action.auto ? 'result' : 'snapshot',
    url: raw.url, title: raw.title, origin: state.origin,
    nodes: selected.nodes, total: selected.total,
    ...(selected.nextOffset !== undefined ? { nextOffset: selected.nextOffset } : {}),
    ...(raw.truncated || selected.nextOffset !== undefined ? { truncated: true } : {})
  };
}

async function open(action) {
  const parsed = parseBrowserUrl(action.url);
  if (!parsed.ok) return { ok: false, refused: true, reason: parsed.reason, error: 'That address is not allowed.' };
  await launch();
  state.origin = parsed.origin;
  if (!state.page || state.page.isClosed?.()) state.page = await state.context.newPage();
  const response = await state.page.goto(parsed.url, { waitUntil: 'domcontentloaded', timeout: 15000 });
  const finalUrl = state.page.url();
  if (!sameOrigin(finalUrl, parsed.origin)) {
    await state.page.goto('about:blank').catch(() => {});
    return { ok: false, refused: true, reason: 'origin_denied', error: 'The page left the approved origin.' };
  }
  const result = await snapshot({ auto: false });
  return { ...result, action: 'open', httpStatus: response?.status?.() ?? null };
}

async function resolve(ref) {
  const selector = state.refs.get(ref);
  if (!selector) throw Object.assign(new Error('stale ref'), { code: 'stale_ref' });
  return state.page.locator(selector).first();
}

async function settle() {
  await state.page.waitForLoadState('domcontentloaded', { timeout: 5000 }).catch(() => {});
  await state.page.waitForTimeout?.(150).catch?.(() => {});
}

async function interact(action) {
  if (!state.page) return { ok: false, reason: 'no_session', error: 'Open a page first.' };
  const locator = await resolve(action.ref);
  if (action.action === 'click') await locator.click({ timeout: 5000 });
  else if (action.action === 'fill') await locator.fill(action.text, { timeout: 5000 });
  else if (action.action === 'press') await locator.press(action.key, { timeout: 5000 });
  else if (action.action === 'select') {
    try { await locator.selectOption({ label: action.text }, { timeout: 5000 }); }
    catch { await locator.selectOption(action.text, { timeout: 5000 }); }
  }
  await settle();
  const result = await snapshot({ auto: true });
  return { ...result, action: action.action };
}

async function screenshot() {
  if (!state.page) return { ok: false, reason: 'no_session', error: 'Open a page first.' };
  const image = await state.page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', timeout: 5000 });
  if (!image || image.length > MAX_SCREENSHOT) return { ok: false, reason: 'screenshot_too_large', error: 'The screenshot exceeded 2 MiB.' };
  const file = path.join(os.tmpdir(), 'tvijo-browser-' + process.pid + '-' + Date.now() + '.png');
  await fs.writeFile(file, image, { mode: 0o600 });
  return { ok: true, action: 'screenshot', preview: false, path: file, bytes: image.length, width: 1280, height: 800 };
}

async function close() {
  const context = state.context, browser = state.browser;
  state.context = null; state.browser = null; state.page = null; state.origin = null; state.refs.clear(); state.nextRef = 1;
  if (context) await context.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
}

async function handle(message) {
  if (message.type === 'init') {
    try {
      state.playwright = require(message.playwrightPath);
      if (!state.playwright?.chromium) throw new Error('playwright chromium is unavailable');
      send({ id: message.id, ok: true, ready: true, version: message.version || null });
    } catch (error) {
      send({ id: message.id, ok: false, reason: 'playwright_unavailable', error: 'The pinned Playwright package could not be loaded.' });
    }
    return;
  }
  if (message.type === 'close') { await close(); send({ id: message.id, ok: true, closed: true }); setTimeout(() => process.exit(0), 20); return; }
  const action = message.action;
  try {
    if (action.action === 'open') send({ id: message.id, ...(await open(action)) });
    else if (action.action === 'snapshot') send({ id: message.id, ...(await snapshot({ find: action.find, offset: action.offset })) });
    else if (['click', 'fill', 'press', 'select'].includes(action.action)) send({ id: message.id, ...(await interact(action)) });
    else if (action.action === 'screenshot') send({ id: message.id, ...(await screenshot()) });
    else send({ id: message.id, ok: false, reason: 'invalid_action', error: 'Unknown browser action.' });
  } catch (error) {
    send({ id: message.id, ok: false, ...safeError(error) });
  }
}

process.on('message', message => { handle(message).catch(error => send({ id: message?.id, ok: false, ...safeError(error) })); });
process.on('disconnect', () => { close().finally(() => process.exit(0)); });
process.on('uncaughtException', error => { send({ id: null, ok: false, ...safeError(error) }); close().finally(() => process.exit(1)); });
process.on('unhandledRejection', error => { send({ id: null, ok: false, ...safeError(error) }); });

// Runs inside the page. It only observes and labels; it never reads input values.
function scanPage(maxScan) {
  const visible = element => {
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };
  const textOf = element => (element.innerText || element.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  const roleOf = element => {
    const explicit = element.getAttribute('role');
    if (explicit) return explicit.toLowerCase();
    const tag = element.tagName.toLowerCase();
    if (tag === 'a') return 'link';
    if (tag === 'button' || tag === 'summary') return 'button';
    if (tag === 'select') return 'combobox';
    if (tag === 'textarea') return 'textbox';
    if (tag === 'input') {
      const type = (element.getAttribute('type') || 'text').toLowerCase();
      if (type === 'checkbox') return 'checkbox';
      if (type === 'radio') return 'radio';
      if (['submit', 'button', 'reset'].includes(type)) return 'button';
      if (type === 'file') return 'file';
      return 'textbox';
    }
    if (/^h[1-6]$/.test(tag)) return 'heading';
    if (tag === 'p') return 'paragraph';
    if (tag === 'li') return 'listitem';
    if (tag === 'td') return 'cell';
    if (tag === 'th') return 'columnheader';
    if (tag === 'label') return 'label';
    return null;
  };
  const secretHint = element => [
    element.getAttribute('type'), element.getAttribute('name'), element.getAttribute('id'),
    element.getAttribute('autocomplete'), element.getAttribute('aria-label'), element.getAttribute('placeholder')
  ].filter(Boolean).join(' ');
  const nameOf = (element, role) => {
    const aria = element.getAttribute('aria-label');
    if (aria) return aria.trim().slice(0, 160);
    const labelled = element.labels && element.labels[0] ? textOf(element.labels[0]) : '';
    const visible = role === 'button' || role === 'link' ? textOf(element) : '';
    return (element.getAttribute('alt') || element.getAttribute('placeholder') || labelled || visible ||
      element.getAttribute('name') || element.getAttribute('id') || textOf(element)).trim().slice(0, 160);
  };
  const nodes = [];
  const elements = document.querySelectorAll('a,button,input,select,textarea,summary,label,[role],[contenteditable="true"],h1,h2,h3,h4,h5,h6,p,li,td,th');
  let scanned = 0;
  for (const element of elements) {
    if (scanned++ >= maxScan) break;
    if (!visible(element)) continue;
    const role = roleOf(element);
    if (!role) continue;
    const type = (element.getAttribute('type') || '').toLowerCase();
    const hint = secretHint(element);
    const secret = type === 'password' || type === 'file' || /^(cc-|one-time-code$)/i.test(element.getAttribute('autocomplete') || '') ||
      /(?:^|[^a-z])(pass(?:word)?|otp|one[-_ ]?time|token|secret|card|cvv|cvc|iban|routing|ssn)(?:$|[^a-z])/i.test(hint);
    const interactive = ['link', 'button', 'textbox', 'checkbox', 'radio', 'combobox', 'file'].includes(role) || element.isContentEditable;
    const node = { role };
    const name = nameOf(element, role);
    if (name) node.name = name;
    if (!interactive) {
      const text = textOf(element);
      if (!text) continue;
      node.text = text;
    }
    if (type === 'checkbox' || type === 'radio') node.checked = !!element.checked;
    if (element.disabled) node.disabled = true;
    if (secret) node.secret = true;
    if (role === 'combobox') {
      node.options = [...element.options].slice(0, 20).map(option => ({ label: option.label, value: option.value, selected: option.selected }));
    }
    if (interactive && !secret) {
      const ref = 'r' + (++window.__tvijoRefSeq || (window.__tvijoRefSeq = 1));
      element.setAttribute('data-tvijo-ref', ref);
      node.ref = ref;
    }
    nodes.push(node);
  }
  return { url: location.href, title: document.title, nodes, truncated: scanned >= maxScan };
}

module.exports = { state, scanPage, SECRET, LAUNCH_ARGS, launchArgs, MAX_SCREENSHOT };
