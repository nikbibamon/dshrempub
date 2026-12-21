'use strict';

// One browser session per agent run. The heavy browser lives in a separate
// worker so a page crash, timeout or Playwright fault cannot take the editor
// extension host with it. The model never receives a raw Playwright error.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, fork } = require('node:child_process');
const { validateAction, parseBrowserUrl } = require('./browser-policy');

const PLAYWRIGHT_VERSION = '1.66.1';
const INIT_TIMEOUT = 15000;
const ACTION_TIMEOUT = 35000;
const CLOSE_TIMEOUT = 3000;
const IDLE_TIMEOUT = 120000;
const WORKER = path.join(__dirname, 'browser-worker.js');

function cleanEnv(source = process.env) {
  const env = {};
  for (const key of ['PATH', 'HOME', 'USERPROFILE', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TMPDIR', 'TEMP', 'TMP', 'SYSTEMROOT', 'WINDIR']) {
    if (typeof source[key] === 'string') env[key] = source[key];
  }
  // Do not inherit an editor/agent PLAYWRIGHT_BROWSERS_PATH: it often points at
  // a cache without the pinned browser. An explicit Tvijo override still works.
  if (typeof source.TVIJO_PLAYWRIGHT_BROWSERS_PATH === 'string') env.PLAYWRIGHT_BROWSERS_PATH = source.TVIJO_PLAYWRIGHT_BROWSERS_PATH;
  return env;
}

function nodeVersion(executable) {
  try {
    fs.accessSync(executable, fs.constants.X_OK);
    const value = execFileSync(executable, ['-p', 'process.versions.node'], { encoding: 'utf8', timeout: 5000, env: cleanEnv() }).trim();
    const major = Number(value.split('.')[0]);
    return Number.isInteger(major) && major >= 22 ? value : null;
  } catch { return null; }
}

function playwrightPackage(candidate) {
  try {
    const root = path.resolve(candidate);
    const meta = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    return meta.version === PLAYWRIGHT_VERSION ? root : null;
  } catch { return null; }
}

function defaultPlaywrightPath(env = process.env) {
  if (env.TVIJO_PLAYWRIGHT_CORE) return env.TVIJO_PLAYWRIGHT_CORE;
  return path.join(os.homedir(), '.tvijo', 'browser', PLAYWRIGHT_VERSION, 'node_modules', 'playwright-core');
}

function createBrowserTool({
  root, nodePath = '', playwrightPath = '', confirm = async () => false, guard = async () => {},
  signal, autonomous = () => false, allowRoot = false, env = process.env,
  forkImpl = fork, workerPath = WORKER, idleMs = IDLE_TIMEOUT
} = {}) {
  let child = null, closed = false, seq = 0, idle = null;
  const pending = new Map();
  const privileged = typeof process.getuid === 'function' && process.getuid() === 0;

  function unavailable(reason, error) {
    return { ok: false, refused: true, reason, error };
  }

  function status() {
    if (privileged && !allowRoot) return { available: false, reason: 'root_host', node: false, playwright: false };
    const node = typeof nodePath === 'string' && nodePath ? nodeVersion(nodePath) : null;
    if (!node) return { available: false, reason: 'node_missing', node: false, playwright: false };
    const pkg = playwrightPackage(playwrightPath || defaultPlaywrightPath(env));
    if (!pkg) return { available: false, reason: 'playwright_missing', node: true, playwright: false };
    return { available: true, reason: null, node: true, playwright: true, node_version: node, playwright_version: PLAYWRIGHT_VERSION };
  }

  function clearIdle() { if (idle) { clearTimeout(idle); idle = null; } }
  function touch() {
    clearIdle();
    if (!child || idleMs <= 0) return;
    idle = setTimeout(() => { close().catch(() => {}); }, idleMs);
    idle.unref?.();
  }

  function failPending(reason, error) {
    for (const [id, entry] of pending) {
      clearTimeout(entry.timer);
      entry.resolve({ id, ok: false, reason, error });
    }
    pending.clear();
  }

  function request(payload, timeout = ACTION_TIMEOUT) {
    return new Promise(resolve => {
      if (!child || !child.connected) return resolve({ ok: false, reason: 'no_session', error: 'Open a page first.' });
      const id = ++seq;
      const timer = setTimeout(() => {
        pending.delete(id);
        resolve({ ok: false, reason: 'timeout', error: 'The browser did not answer in time.' });
        close().catch(() => {});
      }, timeout);
      pending.set(id, { resolve, timer });
      try { child.send({ id, ...payload }); }
      catch (error) {
        clearTimeout(timer); pending.delete(id);
        resolve({ ok: false, reason: 'browser_crashed', error: 'The browser worker is not available.' });
      }
    });
  }

  function onMessage(message) {
    if (!message || typeof message !== 'object') return;
    if (message.id === null) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    clearTimeout(entry.timer);
    entry.resolve(message);
  }

  async function ensureWorker() {
    if (child && child.connected) return true;
    const ready = status();
    if (!ready.available) throw Object.assign(new Error(ready.reason), { reason: ready.reason });
    const execPath = nodePath;
    const modulePath = playwrightPath || defaultPlaywrightPath(env);
    child = forkImpl(workerPath, [], {
      execPath, execArgv: [], cwd: os.tmpdir(), env: cleanEnv(env),
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'], serialization: 'json'
    });
    child.on('message', onMessage);
    child.on('error', () => { failPending('browser_crashed', 'The browser worker failed.'); child = null; });
    child.on('exit', () => { failPending('browser_crashed', 'The browser session ended.'); child = null; });
    const init = await request({ type: 'init', playwrightPath: modulePath, version: PLAYWRIGHT_VERSION }, INIT_TIMEOUT);
    if (!init.ok) {
      await close();
      throw Object.assign(new Error(init.reason || 'playwright_unavailable'), { reason: init.reason || 'playwright_unavailable' });
    }
    return true;
  }

  async function close() {
    closed = true;
    clearIdle();
    const current = child;
    child = null;
    if (!current) return;
    if (current.exitCode !== null || current.signalCode) { failPending('browser_crashed', 'The browser session ended.'); return; }
    await new Promise(resolve => {
      const timer = setTimeout(() => { try { current.kill('SIGKILL'); } catch {} resolve(); }, CLOSE_TIMEOUT);
      const done = () => { clearTimeout(timer); resolve(); };
      current.once('exit', done);
      try { current.send({ id: ++seq, type: 'close' }); } catch { try { current.kill('SIGTERM'); } catch {} }
    });
    failPending('browser_crashed', 'The browser session ended.');
  }

  async function execute(action, context = {}) {
    await guard();
    if (context.planMode) return { ok: false, refused: true, reason: 'plan_mode' };
    const valid = validateAction(action);
    if (!valid.ok) return { ok: false, refused: true, reason: valid.reason, error: valid.error };
    const clean = valid.action;
    if (clean.action === 'close') { await close(); return { ok: true, action: 'close' }; }

    if (clean.action === 'open') {
      const parsed = parseBrowserUrl(clean.url);
      if (!parsed.ok) return unavailable(parsed.reason, 'That address is not allowed.');
      const ready = status();
      if (!ready.available) return unavailable(ready.reason, ready.reason === 'root_host'
        ? 'The browser tool refuses to run in a root extension host. Use an unprivileged user.'
        : ready.reason === 'node_missing'
          ? 'Set tvijo.browserNodePath to a Node 22/24 executable.'
          : 'Install playwright-core ' + PLAYWRIGHT_VERSION + ' for the browser tool.');
      if (!(await confirm({ kind: 'open', url: parsed.url, origin: parsed.origin, host: parsed.host }))) return { ok: false, refused: true, reason: 'user_denied' };
      try { await ensureWorker(); }
      catch (error) { return unavailable(error.reason || 'browser_unavailable', 'The browser worker could not start.'); }
      const result = await request({ type: 'action', action: clean });
      if (result.ok) touch();
      return result;
    }

    if (!child || !child.connected) return { ok: false, refused: true, reason: 'no_session', error: 'Open a page first.' };
    if (clean.action !== 'snapshot') {
      const needsApproval = clean.action === 'screenshot' || !autonomous();
      if (needsApproval && !(await confirm({ kind: clean.action, ref: clean.ref, action: clean }))) return { ok: false, refused: true, reason: 'user_denied' };
    }
    const result = await request({ type: 'action', action: clean });
    if (result.ok) touch();
    return result;
  }

  if (signal) signal.addEventListener('abort', () => { close().catch(() => {}); }, { once: true });

  return { execute, close, status, get closed() { return closed; } };
}

module.exports = { createBrowserTool, cleanEnv, nodeVersion, playwrightPackage, defaultPlaywrightPath, PLAYWRIGHT_VERSION };
