'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { fork } = require('node:child_process');
const { createBrowserTool } = require('../lib/browser-tool');

const FAKE = `
'use strict';
const calls = [];
class Locator {
  constructor(page, selector) { this.page = page; this.selector = selector; }
  first() { return this; }
  async click() { if (this.selector.includes('r9')) throw new Error('element not found'); calls.push(['click', this.selector]); }
  async fill(text) { calls.push(['fill', this.selector, text]); }
  async press(key) { calls.push(['press', this.selector, key]); }
  async selectOption(value) { calls.push(['select', this.selector, value]); }
}
class Page {
  constructor() { this.current = 'http://localhost:3000/'; this.closed = false; }
  async evaluate() { return { url: this.current, title: 'Fixture', nodes: [
    { ref: 'r1', role: 'textbox', name: 'Name' },
    { ref: 'r2', role: 'button', name: 'Save' },
    { ref: 'r3', role: 'combobox', name: 'Country', options: [{ label: 'KZ', value: 'kz' }] }
  ] }; }
  async goto(url) { this.current = url; return { status: () => 200 }; }
  url() { return this.current; }
  isClosed() { return this.closed; }
  locator(selector) { return new Locator(this, selector); }
  on() {}
  async waitForLoadState() {}
  async waitForTimeout() {}
  async screenshot() { return Buffer.from([0x89, 0x50, 0x4e, 0x47]); }
}
class Context {
  async route() {}
  on() {}
  async newPage() { this.page = new Page(); return this.page; }
  async close() {}
}
class Browser { async newContext() { return new Context(); } async close() {} }
module.exports = { chromium: { launch: async () => new Browser() }, calls };
`;

async function fakePackage() {
  const root = await fs.mkdtemp(path.join(process.env.TVIJO_TEST_ARTIFACTS || os.tmpdir(), 'tvijo-browser-fake-'));
  await fs.mkdir(path.join(root, 'node_modules', 'playwright-core'), { recursive: true });
  await fs.writeFile(path.join(root, 'node_modules', 'playwright-core', 'package.json'), JSON.stringify({ name: 'playwright-core', version: '1.66.1', main: 'index.js' }));
  await fs.writeFile(path.join(root, 'node_modules', 'playwright-core', 'index.js'), FAKE);
  return path.join(root, 'node_modules', 'playwright-core');
}

function ipc(child) {
  let id = 0;
  const pending = new Map();
  child.on('message', message => {
    const entry = pending.get(message.id);
    if (entry) { pending.delete(message.id); entry.resolve(message); }
  });
  return (payload, timeout = 5000) => new Promise(resolve => {
    const current = ++id;
    const timer = setTimeout(() => { pending.delete(current); resolve({ ok: false, reason: 'test_timeout' }); }, timeout);
    pending.set(current, { resolve: value => { clearTimeout(timer); resolve(value); } });
    child.send({ id: current, ...payload });
  });
}

test('browser worker keeps one session, resolves refs and reports stale refs', async () => {
  const playwright = await fakePackage();
  const child = fork(path.join(__dirname, '..', 'lib', 'browser-worker.js'), [], {
    execPath: process.execPath, cwd: os.tmpdir(), env: { ...process.env },
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'], serialization: 'json'
  });
  const ask = ipc(child);
  try {
    assert.equal((await ask({ type: 'init', playwrightPath: playwright })).ok, true);
    const opened = await ask({ type: 'action', action: { tool: 'browser', action: 'open', url: 'http://localhost:3000/form' } });
    assert.equal(opened.ok, true);
    assert.equal(opened.action, 'open');
    assert.equal(opened.httpStatus, 200);
    assert.deepEqual(opened.nodes.map(node => node.ref), ['r1', 'r2', 'r3']);
    const clicked = await ask({ type: 'action', action: { tool: 'browser', action: 'click', ref: 'r2' } });
    assert.equal(clicked.ok, true);
    assert.equal(clicked.action, 'click');
    const filled = await ask({ type: 'action', action: { tool: 'browser', action: 'fill', ref: 'r1', text: 'Ada' } });
    assert.equal(filled.ok, true);
    const selected = await ask({ type: 'action', action: { tool: 'browser', action: 'select', ref: 'r3', text: 'KZ' } });
    assert.equal(selected.ok, true);
    const filtered = await ask({ type: 'action', action: { tool: 'browser', action: 'snapshot', find: 'save' } });
    assert.equal(filtered.ok, true);
    assert.deepEqual(filtered.nodes.map(node => node.ref), ['r2']);
    const shot = await ask({ type: 'action', action: { tool: 'browser', action: 'screenshot' } });
    assert.equal(shot.ok, true);
    assert.ok(shot.bytes > 0);
    assert.ok((await fs.stat(shot.path)).isFile());
    const stale = await ask({ type: 'action', action: { tool: 'browser', action: 'click', ref: 'r9' } });
    assert.equal(stale.ok, false);
    assert.equal(stale.reason, 'stale_ref');
    assert.equal((await ask({ type: 'close' })).ok, true);
  } finally {
    child.kill('SIGKILL');
  }
});

test('browser tool approves the origin, reuses the session and closes it', async () => {
  const playwright = await fakePackage();
  let approvals = 0;
  const tool = createBrowserTool({
    nodePath: process.execPath, playwrightPath: playwright, allowRoot: true,
    confirm: async () => { approvals++; return true; }, autonomous: () => true, idleMs: 0
  });
  assert.equal(tool.status().available, true);
  assert.equal((await tool.execute({ tool: 'browser', action: 'open', url: 'http://localhost:3000/form' })).ok, true);
  assert.equal(approvals, 1);
  assert.equal((await tool.execute({ tool: 'browser', action: 'click', ref: 'r2' })).ok, true);
  assert.equal(approvals, 1);
  assert.equal((await tool.execute({ tool: 'browser', action: 'close' })).ok, true);
});

test('browser tool refuses unavailable runtime, plan mode and denied approval', async () => {
  const missing = createBrowserTool({ nodePath: '', allowRoot: true, confirm: async () => true });
  assert.equal(missing.status().reason, 'node_missing');
  assert.equal((await missing.execute({ tool: 'browser', action: 'open', url: 'http://localhost:3000/' })).reason, 'node_missing');
  const playwright = await fakePackage();
  const denied = createBrowserTool({ nodePath: process.execPath, playwrightPath: playwright, allowRoot: true, confirm: async () => false });
  assert.equal((await denied.execute({ tool: 'browser', action: 'open', url: 'http://localhost:3000/' })).reason, 'user_denied');
  const plan = createBrowserTool({ nodePath: process.execPath, playwrightPath: playwright, allowRoot: true, confirm: async () => true });
  assert.equal((await plan.execute({ tool: 'browser', action: 'open', url: 'http://localhost:3000/' }, { planMode: true })).reason, 'plan_mode');
  const invalid = createBrowserTool({ nodePath: process.execPath, playwrightPath: playwright, allowRoot: true, confirm: async () => true });
  assert.equal((await invalid.execute({ tool: 'browser', action: 'click', ref: 'nope' })).reason, 'invalid_ref');
});

test('browser tool refuses a root extension host by default', { skip: process.getuid?.() !== 0 }, () => {
  const tool = createBrowserTool({ nodePath: process.execPath, playwrightPath: '/tmp/none', confirm: async () => true });
  assert.deepEqual(tool.status(), { available: false, reason: 'root_host', node: false, playwright: false });
});

test('root opt-in exposes the browser and adds --no-sandbox only there', async () => {
  const { launchArgs } = require('../lib/browser-worker');
  assert.equal(launchArgs({ getuid: () => 0 }).includes('--no-sandbox'), true);
  assert.equal(launchArgs({ getuid: () => 1000 }).includes('--no-sandbox'), false);
  const playwright = await fakePackage();
  const tool = createBrowserTool({ nodePath: process.execPath, playwrightPath: playwright, allowRoot: true, confirm: async () => true });
  assert.equal(tool.status().available, true);
  assert.equal(tool.status().reason, null);
});

test('browser worker does not inherit an unrelated Playwright browser cache', () => {
  const { cleanEnv } = require('../lib/browser-tool');
  assert.equal(cleanEnv({ PLAYWRIGHT_BROWSERS_PATH: '/agent/cache' }).PLAYWRIGHT_BROWSERS_PATH, undefined);
  assert.equal(cleanEnv({ TVIJO_PLAYWRIGHT_BROWSERS_PATH: '/tvijo/cache' }).PLAYWRIGHT_BROWSERS_PATH, '/tvijo/cache');
});

test('browser worker ignores inherited editor cache variables', () => {
  const { cleanEnv } = require('../lib/browser-tool');
  const env = cleanEnv({ XDG_CACHE_HOME: '/agent/xdg', PLAYWRIGHT_BROWSERS_PATH: '/agent/pw', HOME: '/root' });
  assert.equal(env.XDG_CACHE_HOME, undefined);
  assert.equal(env.PLAYWRIGHT_BROWSERS_PATH, undefined);
  assert.equal(env.HOME, '/root');
});
