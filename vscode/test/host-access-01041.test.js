'use strict';
// 0.10.41: the agent works on the operator's host the way a terminal agent does when the
// machine settings say so, reads absolute host paths without returning secrets, and shows
// the model's reasoning and step notes. Live failure that motivated it: "what is in herdr?"
// was answered "there is no herdr in the workspace" while /usr/local/bin/herdr existed.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PREFIX, OPT_OUT_PREFIX, createFullAccess } = require('../lib/full-access');
const { createTools, hostReadPath, filterHostMatches } = require('../lib/local-tools');
const vm = require('node:vm');
const { systemPrompt, runAgent } = require('../lib/agent');
const trace = require('../lib/agent-trace');
const core = require('../lib/client');
const { dom } = require('./dom-fixture');

const key = 'a'.repeat(64);
function access({ level = 'ask', privileged = false } = {}) {
  const folder = { name: 'one', uri: { scheme: 'file', authority: '', fsPath: '/work/one' } };
  const values = new Map(), prompts = [];
  const state = { get: k => values.get(k), update: async (k, v) => v === undefined ? values.delete(k) : values.set(k, v) };
  const vscode = { workspace: { isTrusted: true, workspaceFolders: [folder] }, window: { showWarningMessage: async (m, o, label) => { prompts.push(m); return label; } } };
  let current = level;
  const api = createFullAccess({ vscode, state, scope: () => key, isPrivileged: () => privileged, defaultLevel: () => current });
  return { api, folder, values, prompts, vscode, setLevel: next => { current = next; } };
}

test('machine default "ask" keeps the old behaviour: no grant and no prompt', async () => {
  const x = access();
  assert.equal(await x.api.ensureDefault(x.folder), false);
  assert.equal(x.api.status(x.folder).enabled, false);
  assert.equal(x.prompts.length, 0);
});

test('machine default grants Full or Extra without a dialog in a trusted folder', async () => {
  const full = access({ level: 'full' });
  assert.equal(await full.api.ensureDefault(full.folder), true);
  assert.deepEqual([full.api.status(full.folder).enabled, full.api.status(full.folder).extra], [true, false]);
  assert.equal(full.values.get(PREFIX + key).source, 'machine_default');
  const extra = access({ level: 'extra' });
  assert.equal(await extra.api.ensureDefault(extra.folder), true);
  assert.equal(extra.api.status(extra.folder).extra, true);
  assert.equal(extra.prompts.length + full.prompts.length, 0);
  assert.ok(extra.api.capture(extra.folder).extra);
});

test('an untrusted folder never receives the machine default', async () => {
  const x = access({ level: 'extra' }); x.vscode.workspace.isTrusted = false;
  assert.equal(await x.api.ensureDefault(x.folder), false);
  assert.equal(x.values.has(PREFIX + key), false);
});

test('root without its own opt-in falls back from Extra to Full; the opt-in allows Extra', async () => {
  const root = access({ level: 'extra', privileged: true });
  assert.equal(await root.api.ensureDefault(root.folder), true);
  assert.equal(root.api.status(root.folder).extra, false);
  assert.equal(root.values.get(PREFIX + key).level, 'full');
  const allowed = access({ level: 'extra', privileged: false });
  await allowed.api.ensureDefault(allowed.folder);
  assert.equal(allowed.values.get(PREFIX + key).level, 'extra');
});

test('turning access off in the menu is remembered over the machine default until enabled again', async () => {
  const x = access({ level: 'full' });
  await x.api.ensureDefault(x.folder);
  assert.equal(await x.api.disable(x.folder), true);
  assert.ok(x.values.has(OPT_OUT_PREFIX + key));
  assert.equal(await x.api.ensureDefault(x.folder), false);
  assert.equal(x.api.status(x.folder).enabled, false);
  assert.equal(await x.api.enable(x.folder), true);
  assert.equal(x.values.has(OPT_OUT_PREFIX + key), false);
});

test('an explicit menu choice wins over the machine default; withdrawing the default ends automatic grants', async () => {
  const x = access({ level: 'extra' });
  await x.api.ensureDefault(x.folder);
  assert.equal(x.api.status(x.folder).extra, true);
  assert.equal(await x.api.enable(x.folder, { extra: false }), true);
  await x.api.ensureDefault(x.folder);
  assert.equal(x.api.status(x.folder).extra, false, 'Full chosen in the menu stays Full');
  const y = access({ level: 'extra' });
  await y.api.ensureDefault(y.folder);
  y.setLevel('full'); await y.api.ensureDefault(y.folder);
  assert.equal(y.values.get(PREFIX + key).level, 'full');
  y.setLevel('ask'); await y.api.ensureDefault(y.folder);
  assert.equal(y.api.status(y.folder).enabled, false);
  const legacy = access({ level: 'ask' });
  await legacy.api.enable(legacy.folder);
  await legacy.api.ensureDefault(legacy.folder);
  assert.equal(legacy.api.status(legacy.folder).enabled, true, 'a grant the user made is not withdrawn');
});

test('parallel defaults write one grant, and a revoke during the write wins', async () => {
  const x = access({ level: 'extra' });
  const results = await Promise.all([x.api.ensureDefault(x.folder), x.api.ensureDefault(x.folder)]);
  assert.deepEqual(results, [true, true]);
  const grant = x.api.capture(x.folder);
  await x.api.ensureDefault(x.folder);
  assert.equal(x.api.assertCurrent(x.folder, grant), true, 'a settled default is not rewritten');
  // The machine-default write is held open while the user turns access off.
  let release;
  const z = (() => {
    const folder = { name: 'one', uri: { scheme: 'file', authority: '', fsPath: '/work/one' } };
    const values = new Map();
    const store = { get: k => values.get(k), update: async (k, v) => { if (v && v.source === 'machine_default') await new Promise(r => { release = r; }); if (v === undefined) values.delete(k); else values.set(k, v); } };
    const vscode = { workspace: { isTrusted: true, workspaceFolders: [folder] }, window: { showWarningMessage: async () => undefined } };
    return { folder, values, api: createFullAccess({ vscode, state: store, scope: () => key, isPrivileged: () => false, defaultLevel: () => 'full' }) };
  })();
  const pending = z.api.ensureDefault(z.folder);
  while (!release) await new Promise(r => setImmediate(r));
  const disabling = z.api.disable(z.folder);
  release();
  await pending; await disabling;
  assert.equal(z.api.status(z.folder).enabled, false);
  assert.equal(z.values.has(PREFIX + key), false);
  assert.ok(z.values.has(OPT_OUT_PREFIX + key));
});

test('a Full default upgrades to Extra when the machine default becomes extra', async () => {
  const x = access({ level: 'full' });
  await x.api.ensureDefault(x.folder);
  x.setLevel('extra');
  await x.api.ensureDefault(x.folder);
  assert.equal(x.api.status(x.folder).extra, true);
});

function hostFixture() {
  const base = fs.mkdtempSync(path.join(process.env.TVIJO_TEST_ARTIFACTS || os.tmpdir(), 'host-read-'));
  const ws = path.join(base, 'project'), outside = path.join(base, 'opt', 'tool');
  fs.mkdirSync(ws, { recursive: true }); fs.mkdirSync(outside, { recursive: true });
  fs.writeFileSync(path.join(outside, 'herdr'), '#!/bin/sh\necho herdr 0.9.5\n');
  fs.writeFileSync(path.join(outside, 'service.env'), 'TOKEN=secret\n');
  fs.mkdirSync(path.join(base, '.ssh')); fs.writeFileSync(path.join(base, '.ssh', 'config'), 'Host x\n');
  fs.symlinkSync(path.join(base, '.ssh', 'config'), path.join(outside, 'innocent.txt'));
  return { base, ws, outside };
}

test('Extra reads absolute host paths read-only; the project keeps its own rules', async () => {
  const x = hostFixture();
  const tools = createTools({ root: x.ws, hostRead: true, rgPath: '/nonexistent/rg' });
  const listed = await tools.execute({ tool: 'list_dir', path: x.outside });
  assert.ok(listed.entries.includes('herdr'));
  const read = await tools.execute({ tool: 'read_file', path: path.join(x.outside, 'herdr') });
  assert.match(read.content, /herdr 0\.9\.5/);
  // Without ripgrep there is no checked walk of the host, so search refuses instead of reading blindly.
  await assert.rejects(tools.execute({ tool: 'search', query: 'herdr', path: x.outside }), /needs the editor ripgrep/);
  await assert.rejects(tools.execute({ tool: 'write_file', path: path.join(x.outside, 'new.txt'), content: 'x' }), /escapes the workspace/);
});

test('host reads never return secrets, key folders, links into them or kernel pseudo-files', async () => {
  const x = hostFixture();
  const tools = createTools({ root: x.ws, hostRead: true });
  await assert.rejects(tools.execute({ tool: 'read_file', path: path.join(x.outside, 'service.env') }), /Secret-like/);
  await assert.rejects(tools.execute({ tool: 'read_file', path: path.join(x.base, '.ssh', 'config') }), /protected credentials directory/);
  await assert.rejects(tools.execute({ tool: 'read_file', path: path.join(x.outside, 'innocent.txt') }), /protected credentials directory/);
  assert.throws(() => hostReadPath('/proc/1/environ'), /pseudo-files/);
  assert.throws(() => hostReadPath('~/.claude/.credentials.json'), /Secret-like/);
});

test('host search output keeps only files that pass the read policy', async () => {
  const x = hostFixture();
  fs.mkdirSync(path.join(x.base, 'cfg', 'GCloud'), { recursive: true });
  fs.writeFileSync(path.join(x.base, 'cfg', 'GCloud', 'neutral.txt'), 'herdr token\n');
  fs.writeFileSync(path.join(x.base, 'cfg', 'PROD.ENV'), 'herdr=1\n');
  fs.writeFileSync(path.join(x.base, 'cfg', 'notes.txt'), 'herdr notes\n');
  fs.linkSync(path.join(x.base, 'cfg', 'notes.txt'), path.join(x.base, 'cfg', 'alias.txt'));
  fs.writeFileSync(path.join(x.base, 'cfg', 'plain.txt'), 'herdr plain\n');
  const raw = ['GCloud/neutral.txt', 'PROD.ENV', 'notes.txt', 'alias.txt', 'plain.txt'].map(name => path.join(x.base, 'cfg', name) + '\u0000' + '1:herdr').join('\n');
  assert.equal(await filterHostMatches(raw), path.join(x.base, 'cfg', 'plain.txt') + ':1:herdr');
});

test('host search exit code follows visible matches and single files keep their name', { skip: !require('../lib/local-tools').findRipgrep(process.env.TVIJO_TEST_VSCODE_APPROOT || '') && !require('node:child_process').spawnSync('rg', ['--version']).stdout?.length }, async () => {
  const x = hostFixture();
  const rgPath = require('../lib/local-tools').findRipgrep(process.env.TVIJO_TEST_VSCODE_APPROOT || '') || 'rg';
  fs.mkdirSync(path.join(x.base, 'scan'), { recursive: true });
  fs.writeFileSync(path.join(x.base, 'scan', 'store.jks'), 'needle\n');
  const tools = createTools({ root: x.ws, hostRead: true, rgPath });
  const hidden = await tools.execute({ tool: 'search', query: 'needle', path: path.join(x.base, 'scan') });
  assert.equal(hidden.output, ''); assert.equal(hidden.code, 1);
  const one = await tools.execute({ tool: 'search', query: 'herdr 0.9.5', path: path.join(x.outside, 'herdr') });
  assert.equal(one.code, 0); assert.match(one.output, /herdr:2:echo herdr 0\.9\.5/);
});

test('choosing the level the default gave makes it the user\'s own choice', async () => {
  const x = access({ level: 'full' });
  await x.api.ensureDefault(x.folder);
  assert.equal(await x.api.enable(x.folder), true);
  assert.equal(x.values.get(PREFIX + key).source, 'user');
  x.setLevel('ask'); await x.api.ensureDefault(x.folder);
  assert.equal(x.api.status(x.folder).enabled, true);
});

test('host key files and hard links are refused by read_file', async () => {
  const x = hostFixture();
  assert.throws(() => hostReadPath('/etc/ssh/ssh_host_ed25519_key'), /Secret-like|No such file/);
  fs.writeFileSync(path.join(x.outside, 'ssh_host_rsa_key'), 'KEY');
  assert.throws(() => hostReadPath(path.join(x.outside, 'ssh_host_rsa_key')), /Secret-like/);
  fs.writeFileSync(path.join(x.outside, 'real.txt'), 'x'); fs.linkSync(path.join(x.outside, 'real.txt'), path.join(x.outside, 'hard.txt'));
  await assert.rejects(createTools({ root: x.ws, hostRead: true }).execute({ tool: 'read_file', path: path.join(x.outside, 'hard.txt') }), /Hard-linked/);
});

test('without ExtraFullAccess absolute paths stay outside the tools', async () => {
  const x = hostFixture();
  await assert.rejects(createTools({ root: x.ws }).execute({ tool: 'read_file', path: path.join(x.outside, 'herdr') }), /escapes the workspace/);
  await assert.rejects(createTools({ root: x.ws, hostRead: true }).execute({ tool: 'read_file', path: path.join(x.outside, 'herdr') }, { planMode: true }), /escapes the workspace/);
});

test('capabilities report the host and the host read scope only under Extra', async () => {
  const x = hostFixture();
  const extra = await createTools({ root: x.ws, allowShell: true, extraAccess: true, hostRead: true, isPrivileged: () => false }).execute({ tool: 'agent_capabilities' });
  assert.equal(extra.mode, 'extra'); assert.ok(extra.host_read); assert.equal(extra.host.hostname, os.hostname());
  const full = await createTools({ root: x.ws, allowShell: true }).execute({ tool: 'agent_capabilities' });
  assert.equal(full.host_read, false); assert.equal(full.host, undefined);
});

test('the Extra prompt tells the model to look on the host before saying something is missing', () => {
  const extra = systemPrompt({ extraAccess: true });
  assert.match(extra, /HOST SCOPE/);
  assert.match(extra, /Never answer "not found" after checking only the project tree/);
  assert.match(extra, /absolute and ~ paths outside it are read-only host paths/);
  assert.match(systemPrompt({ fullAccess: true }), /check the host with run_command/);
  assert.doesNotMatch(systemPrompt({}), /HOST SCOPE/);
  assert.doesNotMatch(systemPrompt({ extraAccess: true, planMode: true }), /HOST SCOPE/);
});

test('reasoning from the service is shown before the action and never enters the transcript', async () => {
  const events = [], seen = [];
  let turn = 0;
  await runAgent({ goal: 'что сейчас в herdr?', maxSteps: 3, onEvent: e => events.push(e),
    tools: { execute: async () => ({ ok: true, exitCode: 0, stdout: 'default running' }) },
    ask: async ({ messages }) => {
      seen.push(JSON.stringify(messages));
      turn += 1;
      return turn === 1
        ? { content: '{"tool":"run_command","command":"herdr session list","thought":"Смотрю сессии"}', reasoning: 'Нужно проверить хост, а не проект.', cost: { spent_usd: 0 } }
        : { content: '{"tool":"finish","status":"done","answer":"Сессия default работает."}', cost: { spent_usd: 0 } };
    } });
  const types = events.map(e => e.type);
  assert.deepEqual(types, ['step', 'reasoning', 'action', 'result', 'step', 'final']);
  assert.equal(events[1].text, 'Нужно проверить хост, а не проект.');
  assert.ok(Number.isFinite(events[2].modelMs));
  assert.ok(seen.every(text => !text.includes('Нужно проверить хост')));
});

test('trace renders reasoning open while live in expanded mode and closed otherwise', () => {
  const row = trace.reasoningRow({ step: 1, text: 'Проверю хост', modelMs: 23400 });
  assert.deepEqual(row, { kind: 'reasoning', step: 1, text: 'Проверю хост', ms: 23400 });
  assert.equal(trace.reasoningRow({ step: 1, text: '  ' }), null);
  const command = trace.eventRow({ type: 'result', step: 1, action: { tool: 'run_command', command: 'herdr session list' }, result: { ok: true, exitCode: 0, stdout: 'default' } }, 'ru');
  const live = dom();
  trace.renderTrace(live.document, live.root, [row, command], { reasoning: 'Рассуждение' }, { live: true, expanded: true, locale: 'ru' });
  assert.equal(live.root.children[0].open, true);
  assert.equal(live.root.children[0].children[0].textContent, '💭 Рассуждение · 23 с');
  assert.equal(live.root.children[1].open, true);
  const compact = dom();
  trace.renderTrace(compact.document, compact.root, [row, command], { reasoning: 'Рассуждение' }, { live: true, expanded: false, locale: 'ru' });
  assert.notEqual(compact.root.children[0].open, true);
  assert.notEqual(compact.root.children[1].open, true);
  const closedByUser = dom();
  trace.renderTrace(closedByUser.document, closedByUser.root, [row], {}, { live: true, expanded: true, isOpen: () => false });
  assert.notEqual(closedByUser.root.children[0].open, true);
  const bounded = trace.boundTrace([{ ...row, text: 'x'.repeat(5000) }, ...Array.from({ length: 60 }, () => ({ ...command, output: 'y'.repeat(2000) }))], { maxBytes: 4000 });
  assert.ok(Buffer.byteLength(JSON.stringify(bounded)) <= 4000 || bounded.length === 1);
});

test('renderTrace works as webview source text without module helpers', () => {
  const sandbox = { document: dom().document, rows: [trace.reasoningRow({ step: 2, text: 'план', modelMs: 1500 })] };
  sandbox.root = sandbox.document.createElement('div');
  vm.runInNewContext('const renderTrace = ' + trace.renderTrace.toString() + '; renderTrace(document, root, rows, {reasoning:"Рассуждение"}, {live:true, expanded:true, locale:"ru"});', sandbox);
  assert.equal(sandbox.root.children[0].children[0].textContent, '💭 Рассуждение · 1.5 с');
});

test('client carries a separate reasoning field and keeps older responses unchanged', async () => {
  const responses = [
    { choices: [{ message: { content: '{"tool":"finish","status":"done","answer":"ok"}', reasoning: ' думаю ' } }], task: { spent_usd: '0' } },
    { choices: [{ message: { content: 'plain' } }], task: { spent_usd: '0' } }
  ];
  const impl = async (url, init) => {
    const p = new URL(url).pathname.replace('/api/dshrem/v1', '');
    if (init.method === 'POST' && p === '/tasks') return new Response(JSON.stringify({ id: 'task-' + responses.length }), { status: 200 });
    return new Response(JSON.stringify(responses.shift()), { status: 200 });
  };
  const api = core.createClient({ fetchImpl: impl });
  const first = await api.ask({ token: 'synthetic', messages: [{ role: 'user', content: 'Q' }], idempotencyKey: 'one' });
  assert.equal(first.reasoning, 'думаю');
  const second = await api.ask({ token: 'synthetic', messages: [{ role: 'user', content: 'Q' }], idempotencyKey: 'two' });
  assert.equal('reasoning' in second, false);
});

test('webview live log shows reasoning, a Details toggle that saves the choice, and the saved log keeps it', () => {
  const { sidebar } = require('./helpers/sidebar');
  const view = sidebar();
  const send = event => view.emit('window:message', { data: { type: 'agent', scopeKey: 'tenant-a', event } });
  const text = node => [node.textContent || '', ...(node.children || []).map(text)].join(' ');
  view.emit('window:message', { data: { type: 'state', busy: true, messages: [{ role: 'user', content: 'что сейчас в herdr?' }] } });
  send({ type: 'start', goal: 'что сейчас в herdr?', maxSteps: 60, budgetUsd: 2, locale: 'ru' });
  send({ type: 'step', step: 1, maxSteps: 60, spent: 0 });
  const reasoning = { type: 'reasoning', step: 1, text: 'Herdr — программа на хосте, проверю командой.', modelMs: 12000 };
  send({ ...reasoning, view: trace.reasoningRow(reasoning) });
  const action = { tool: 'run_command', command: 'herdr session list', thought: 'Смотрю сессии herdr.' };
  send({ type: 'action', step: 1, action, view: trace.eventRow({ type: 'action', step: 1, action, modelMs: 12000 }, 'ru') });
  let live = view.element('messages').children.at(-1);
  assert.match(text(live), /💭 Рассуждение · 12 с/);
  assert.match(text(live), /Herdr — программа на хосте/);
  assert.match(text(live), /Смотрю сессии herdr\./);
  const findToggle = node => node.className === 'run-details-toggle' ? node : (node.children || []).map(findToggle).find(Boolean);
  const toggle = findToggle(live);
  assert.match(toggle.textContent, /Детали/);
  const reasoningBlock = node => node.className === 'trace-reasoning' ? node : (node.children || []).map(reasoningBlock).find(Boolean);
  assert.equal(reasoningBlock(live).open, true);
  toggle.click();
  assert.deepEqual(view.outgoing.filter(m => m.type === 'setOption').map(m => [m.key, m.value]), [['agentDetails', 'compact']]);
  live = view.element('messages').children.at(-1);
  assert.notEqual(reasoningBlock(live).open, true);
  const saved = trace.boundTrace([trace.reasoningRow(reasoning), trace.eventRow({ type: 'result', step: 1, action, result: { ok: true, exitCode: 0, stdout: 'default running' } }, 'ru')]);
  view.emit('window:message', { data: { type: 'state', busy: false, locale: 'ru', messages: [{ role: 'user', content: 'что сейчас в herdr?' }, { role: 'assistant', content: 'Сессия default работает.', trace: saved }] } });
  const answer = view.element('messages').children.at(-1);
  assert.match(text(answer), /💭 Рассуждение · 12 с/);
});
