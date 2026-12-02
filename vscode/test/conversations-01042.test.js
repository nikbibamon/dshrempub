'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createConversations } = require('../lib/conversations');
const { tenantState } = require('../lib/tenant-state');
const { chatHtml } = require('../lib/chat-view');
const { customizationState } = require('../lib/session-view');
const { sidebar } = require('./helpers/sidebar');

const scope = 'a'.repeat(64), legacy = 'b'.repeat(64), other = 'c'.repeat(64);
const question = display => ({ role: 'user', display, content: 'raw context' });

function fixture() {
  const backing = new Map();
  let fail = () => false;
  const workspaceState = {
    get: key => backing.get(key), keys: () => [...backing.keys()],
    async update(key, value) {
      if (fail(key, value)) throw Error('synthetic write interruption');
      if (value === undefined) backing.delete(key); else backing.set(key, structuredClone(value));
    }
  };
  const storage = tenantState({ workspaceState });
  let now = 1000, seq = 0;
  const create = () => createConversations(storage, { now: () => now, newId: () => 'new-' + ++seq });
  const sessions = create();
  const page = opts => sessions.page(scope, legacy, opts);
  const change = (action, opts) => sessions.change(scope, legacy, action, opts);
  const setRaw = (prefix, id, data) => workspaceState.update('tvijo.tenant.v1.' + prefix + '.archive.' + id, data);
  return { storage, sessions, page, change, create, setRaw, workspaceState, clock: value => { now = value; }, fail: fn => { fail = fn; } };
}

test('migrates scoped records and exposes only visible text in a local literal search', async () => {
  const f = fixture();
  await f.storage.saveHistory(scope, [question('First active question')]);
  await f.setRaw(scope, 'same', [question('Old [.*] question')]);
  await f.setRaw(scope, 'broken', { history: [null] });
  await f.setRaw(legacy, 'same', [question('Legacy visible question')]);
  await f.setRaw(other, 'same', [question('Different tenant phrase')]);
  await f.workspaceState.update('tvijo.conversation', [question('Ownerless legacy phrase')]);
  await f.storage.archiveHistory(scope, 'recent', [
    { role: 'user', display: 'Useful question\n\nAttached: HIDDEN_FILENAME', content: 'HIDDEN_OCR_DATA' },
    { role: 'assistant', taskId: 'HIDDEN_FOOTER', content: 'x'.repeat(800) + ' ExAcT [.*] phrase\n---\nTask HIDDEN_FOOTER · spent 0.1 USD · held 0 USD', trace: ['HIDDEN_TRACE'], display: 'HIDDEN_RECEIPT' }
  ], { at: 11, reason: 'new' });
  await f.sessions.resume(scope);
  const first = f.page();
  assert.deepEqual(f.create().page(scope, legacy), first);
  assert.equal(first.total, 3);
  assert.equal(first.hasLegacy, true);
  assert.equal(first.rows.find(row => row.id === 'recent').archivedAt, 11);
  assert.equal(first.rows.find(row => row.id === 'same').archivedAt, null);
  assert.equal(f.page({ query: 'FIRST ACTIVE' }).rows[0].titleMatch.match, 'First active');
  const result = f.page({ query: '[.*]' });
  assert.equal(result.rows.length, 2);
  assert.equal(result.rows[0].snippet.match, '[.*]');
  assert.match(result.rows[0].snippet.before, /….*ExAcT/);
  assert.equal(f.page({ query: 'hidden' }).total, 0);
  assert.equal(f.page({ query: 'raw context' }).total, 0);
  assert.equal(f.page({ query: 'legacy' }).total, 0);
  assert.equal(f.page({ query: 'tenant' }).total, 0);
  assert.equal(f.page({ query: 'ownerless' }).total, 0);
  const unassigned = f.page({ legacy: true }).rows[0];
  assert.notEqual(unassigned.id, 'same');
  await f.change('switch', { id: unassigned.id, legacy: true });
  assert.equal(f.sessions.read(scope).activeId, unassigned.id);
  assert.equal(f.storage.archives(legacy).length, 0);
  assert.equal(f.page({ query: 'legacy' }).rows[0].id, unassigned.id);
});

test('pins use explicit state and a serialized cap, survive pruning, and lead both sorts', async () => {
  const f = fixture();
  for (let num = 0; num < 51; num++) await f.storage.archiveHistory(scope, 'a-' + num, [question('Question ' + num)], { at: num });
  assert.equal(f.page().total, 51, 'reading does not prune');
  await f.change('pin', { id: 'a-0', pin: true });
  await f.change('pin', { id: 'a-1', pin: true });
  assert.deepEqual(await Promise.all([f.change('pin', { id: 'a-2', pin: true }), f.change('pin', { id: 'a-3', pin: true })]), [undefined, 'pin-limit']);
  await f.change('pin', { id: 'a-1', pin: true });
  await f.change('new');
  assert.equal(f.storage.archives(scope).length, 50);
  assert.equal(f.storage.archive(scope, 'a-3'), undefined);
  assert.deepEqual(f.page().rows.slice(0, 4).map(row => row.id), ['a-0', 'a-1', 'a-2', 'a-50']);
  await f.change('sort', { sort: 'duration' });
  assert.equal(f.create().page(scope, legacy).sort, 'duration');
});

test('search paginates its own matches, and the saved message window remains 40', async () => {
  const f = fixture();
  for (let num = 0; num < 18; num++) await f.storage.archiveHistory(scope, 'a-' + num, [question(num === 17 ? 'other' : 'match')], { at: num });
  const page = f.page({ query: 'match' });
  assert.equal(page.rows.length, 10);
  assert.equal(page.remaining, 7);
  await f.sessions.saveHistory(scope, scope, Array.from({ length: 41 }, (_, i) => question(String(i))));
  const active = f.page({ limit: 20 }).rows.find(row => row.active);
  assert.equal(active.count, 40);
  assert.equal(f.storage.history(scope)[0].display, '1');
});

test('dates follow activity, and measured top-level runs deduplicate and sort ahead of partial ones', async () => {
  const f = fixture();
  await f.setRaw(scope, 'partial', [question('Partial coverage')]);
  await f.change('switch', { id: 'partial' });
  const first = await f.sessions.beginRun(scope, 'A new question', 'old-run', 1000);
  f.clock(10000);
  await f.sessions.finishRun(first, 'partial');
  await f.change('new');
  const second = await f.sessions.beginRun(scope, 'A status-only chat', 'run-2', 60000);
  f.clock(62000);
  await f.sessions.finishRun(second, 'failed');
  assert.equal(f.page().rows[0].outcome, 'failed');
  assert.equal(f.page().rows[0].count, 0);
  const third = await f.sessions.beginRun(scope, 'Night later', 'run-3', 28800000);
  f.clock(28803000);
  await f.sessions.finishRun(third, 'cancelled');
  await f.sessions.finishRun(third, 'completed');
  await f.change('switch', { id: 'partial' });
  await f.change('rename', { id: 'partial', name: 'Updated title' });
  await f.change('sort', { sort: 'duration' });
  const [full, partial] = f.create().page(scope, legacy).rows;
  assert.equal(full.elapsed, 5000);
  assert.equal(full.outcome, 'cancelled');
  assert.equal(full.title, 'A status-only chat');
  assert.equal(partial.elapsed, 9000);
  assert.equal(partial.measured, 'partial');
  assert.equal(partial.outcome, 'partial');
  assert.equal(partial.title, 'Updated title');
  assert.equal(partial.updatedAt, 10000);
});

test('new, fork, switch and delete retain stable identity and the full saved message objects', async () => {
  const f = fixture();
  const history = [question('first question'), { role: 'assistant', content: 'Answer', trace: [{ type: 'final' }], receiptId: 'receipt', taskIds: ['x'], autoCommit: { hash: 'hash' } }];
  await f.sessions.saveHistory(scope, scope, history);
  await f.change('rename', { id: scope, name: 'My title' });
  await f.change('pin', { id: scope, pin: true });
  await f.change('new');
  await f.sessions.saveHistory(scope, 'new-1', [question('Another question')]);
  await f.change('switch', { id: scope });
  await f.change('fork', { keep: 1 });
  assert.equal(f.sessions.read(scope).activeId, 'new-2');
  assert.deepEqual(f.storage.history(scope), history.slice(0, 1));
  await f.change('switch', { id: scope });
  assert.deepEqual(f.storage.history(scope), history);
  assert.equal(f.page().rows[0].title, 'My title');
  assert.equal(f.page().rows[0].pinRank, 1);
  await f.change('delete', { id: scope });
  assert.deepEqual(f.storage.history(scope), []);
  assert.equal(f.page().rows.some(row => row.id === scope), false);
  await f.change('delete', { id: 'new-1' });
  assert.deepEqual(f.page().rows.map(row => row.id), ['new-2']);
});

for (const phase of ['archive', 'load', 'cleanup', 'remove-target']) {
  test('replays a switch interrupted during ' + phase, async () => {
    const f = fixture();
    const before = [question('before')], after = [question('after')];
    await f.storage.saveHistory(scope, before);
    await f.storage.archiveHistory(scope, 'target', after);
    f.fail((key, value) =>
      phase === 'archive' ? key.endsWith('archive.' + scope) :
      phase === 'load' ? key.endsWith('.conversation') :
      phase === 'cleanup' ? value?.transition?.phase === 'cleanup' :
      key.endsWith('archive.target') && value === undefined);
    await assert.rejects(f.change('switch', { id: 'target' }), /interruption/);
    f.fail(() => false);
    const restarted = f.create();
    await restarted.resume(scope);
    assert.deepEqual(f.storage.history(scope), after);
    assert.deepEqual(f.storage.archive(scope, scope).history, before);
    assert.equal(f.storage.archive(scope, 'target'), undefined);
    assert.equal(restarted.read(scope).activeId, 'target');
    assert.equal(restarted.read(scope).transition, undefined);
  });
}

test('Undo removes the stats for the undone auto-commit and keeps prior confirmed stats', async () => {
  const f = fixture();
  let run = await f.sessions.beginRun(scope, 'First', 'first', 1);
  const first = { hash: 'first', stats: { added: 1, removed: 1 } };
  await f.sessions.finishRun(run, 'completed', first);
  run = await f.sessions.beginRun(scope, 'Second', 'second', 2);
  await f.sessions.finishRun(run, 'completed', { hash: 'second' });
  assert.equal(f.page().rows[0].commit.added, undefined);
  await f.sessions.undoCommit(scope, scope, 'second', [{ role: 'assistant', content: 'Earlier', autoCommit: first }]);
  assert.deepEqual(f.page().rows[0].commit, { hash: 'first', added: 1, removed: 1 });
});

const fixtureRows = [
  { id: 'p1', title: '<img onerror=…>', titleMatch: { before: '<img ', match: 'onerror', after: '=…>' }, outcome: 'failed', active: true, count: 3, pinRank: 1, elapsed: 5000, updatedAt: Date.now() - 3600000, measured: 'complete', commit: { added: 4, removed: 2 } },
  { id: 'b', title: 'Search test', outcome: 'running', count: 1, pinRank: null, elapsed: null }
];
const settings = customizationState({
  project: 'Study', rulesStatus: 'included', rules: [
    { file: 'AGENTS.md', id: 'a', includedBytes: 12 },
    { file: 'PROJECT.md', id: 'b', includedBytes: 8 },
    { file: 'OFF.md', id: 'c', disabled: true },
    { file: 'SAFE.md', id: 'd', quarantined: true }
  ], catalogueCount: 2, pack: { label: 'Engineer' }, scanTruncated: true, autoCommit: 'off', autoCommitScope: 'workspace', preset: 'manual'
});
const shown = { rows: fixtureRows, sort: 'date', total: 17, remaining: 7, revision: 3 };
function textOf(node) { return [node.textContent, ...(node.children || []).map(textOf)].join(' '); }
function findText(node, value) {
  if (node.tag === 'button' && node.getAttribute('aria-label') === value) return node;
  return (node.children || []).map(child => findText(child, value)).find(Boolean);
}

for (const [locale, search, status, applied, noMatches] of [
  ['en', 'Search sessions', 'Failed', 'Applied 2', 'No sessions match your search.'],
  ['ru', 'Поиск по сессиям', 'Ошибка', 'Применяются 2', 'По этому запросу сессий нет.'],
  ['uk', 'Пошук у сесіях', 'Помилка', 'Застосовуються 2', 'За цим запитом сесій немає.']
]) {
  test('executes the complete nonce script with sessions, settings and a preserved draft in ' + locale, () => {
    const html = chatHtml({ cspSource: 'vscode-webview:' });
    for (const id of ['sessions', 'session-search', 'session-settings-rows', 'settings-sessions', 'plus-sessions']) assert.match(html, new RegExp('id="' + id + '"'));
    const view = sidebar({}, { locale, workspaceSelected: true, projectLabel: 'Study',
      sessions: shown, sessionSettings: settings, options: { agentPreset: 'full' }, fullAccess: { enabled: true } });
    const emit = data => view.emit('window:message', { data });
    assert.equal(view.element('sessions').hidden, false);
    view.element('question').value = 'unfinished draft';
    emit({ type: 'openSessions' });
    assert.equal(view.document.activeElement, view.element('session-search'));
    assert.equal(view.element('session-search').getAttribute('aria-label'), search);
    view.element('session-search').value = 'test';
    view.emit('session-search:input');
    const latest = view.outgoing.at(-1).requestId;
    emit({ type: 'sessionList', scopeKey: 'tenant-a', requestId: latest, result: shown });
    emit({ type: 'sessionList', scopeKey: 'tenant-a', requestId: latest - 1, result: { rows: [], total: 0 } });
    const row = view.element('session-rows').children[0];
    assert.match(textOf(row), new RegExp(status));
    assert.match(textOf(row), /\+4 −2/);
    assert.doesNotMatch(textOf(row), /Messages saved|Сохранено сообщений|Збережено повідомлень/);
    assert.match(row.children[0].title, /Messages saved: 3|Сохранено сообщений: 3|Збережено повідомлень: 3/);
    assert.equal(row.children[0].getAttribute('aria-label'), row.children[0].title);
    assert.doesNotMatch(textOf(view.element('session-rows').children[1]), /—/);
    assert.equal(row.children[0].getAttribute('aria-current'), 'true');
    assert.equal(row.children[1].getAttribute('aria-pressed'), 'true');
    assert.equal(view.created.find(node => node.tag === 'mark')?.textContent, 'onerror');
    assert.equal(view.created.some(node => node.tag === 'img'), false);
    row.children[1].click();
    assert.equal(view.outgoing.at(-1).pin, false);
    emit({ type: 'sessionChanged', scopeKey: 'tenant-a', status: 'Pin limit' });
    assert.equal(view.element('session-status').textContent, 'Pin limit');
    view.element('session-more').click();
    assert.equal(view.outgoing.at(-1).limit, 20);
    view.element('session-search').value = 'missing';
    view.emit('session-search:input');
    emit({ type: 'sessionList', scopeKey: 'tenant-a', requestId: view.outgoing.at(-1).requestId, result: { rows: [], total: 0 } });
    assert.equal(view.element('session-status').textContent, noMatches);
    view.emit('sessions:keydown', { key: 'Escape', stopPropagation() {} });
    assert.equal(view.document.activeElement, view.element('question'));
    assert.equal(view.element('question').value, 'unfinished draft');
    emit({ type: 'openSessionSettings' });
    const content = view.element('session-settings-rows');
    assert.match(textOf(content), new RegExp(applied));
    assert.doesNotMatch(textOf(content), /MCP|plugin/i);
    if (locale === 'en') {
      findText(content, 'Auto-commit').click();
      assert.equal(view.outgoing.at(-1).type, 'toggleAutoCommit');
      assert.match(textOf(content), /Workspace setting/);
      findText(content, 'Project connections').click();
      assert.equal(view.outgoing.at(-1).action, 'connections');
      findText(content, 'Tvijo resources').click();
      assert.equal(view.outgoing.at(-1).action, 'resources');
    }
    view.emit('session-settings:keydown', { key: 'Escape', stopPropagation() {} });
    view.emit('form:submit', { preventDefault() {} });
    assert.equal(view.outgoing.findLast(message => message.type === 'ask')?.question, 'unfinished draft');
    assert.doesNotMatch(JSON.stringify(view.state()), /onerror|missing|Pin limit/);
  });
}

test('settings count only applied files and keep quarantine distinct from scan coverage', () => {
  assert.equal(settings.rulesCount, 2);
  assert.equal(settings.catalogueCount, 2);
  assert.equal(settings.files.find(row => row.quarantined).file, 'SAFE.md');
  assert.equal(settings.scanTruncated, true);
  const off = customizationState({ project: 'Different', rulesStatus: 'untrusted' });
  assert.equal(off.rulesCount, 0);
  assert.equal(off.catalogueCount, null);
  assert.equal(off.scanTruncated, false);
  assert.deepEqual(off.files, []);
});

test('R2 A7 a host restart reports its unfinished latest run as interrupted', async () => {
  const f = fixture();
  const finished = await f.sessions.beginRun(scope, 'First question', 'finished', 100);
  await f.sessions.finishRun(finished, 'completed');
  await f.sessions.beginRun(scope, 'Second question', 'unfinished', 2000);
  const restarted = f.create();
  await restarted.resume(scope);
  const row = restarted.page(scope, legacy).rows[0];
  assert.equal(row.outcome, 'interrupted');
  assert.equal(row.measured, 'partial');
  assert.equal(row.elapsed, 900);
});

test('R2 A7 Undo after Fork revokes the hash in the original, including after restart', async () => {
  const f = fixture();
  const autoCommit = { hash: 'shared-hash', stats: { added: 16, removed: 4 } };
  const run = await f.sessions.beginRun(scope, 'Question', 'committed', 100);
  const history = [question('Question'), { role: 'assistant', content: 'Answer', autoCommit }];
  await f.sessions.saveHistory(scope, scope, history);
  await f.sessions.finishRun(run, 'completed', autoCommit);
  await f.change('fork', { keep: history.length });
  const fork = f.sessions.read(scope).activeId;
  assert.equal(f.page().rows.find(row => row.id === scope).commit?.added, 16);
  assert.equal(f.page().rows.find(row => row.id === fork).commit?.hash, autoCommit.hash);
  await f.sessions.undoCommit(scope, fork, autoCommit.hash, [history[0], { role: 'assistant', content: 'Answer' }]);
  assert.ok(f.create().page(scope, legacy).rows.every(row => row.commit?.hash !== autoCommit.hash));
});

for (const start of ['recent', 'list']) {
  test('R2 A8 a first submission from ' + start + ' keeps the question and answer visible', () => {
    const hostState = { sessions: shown, workspaceSelected: true, messages: [] };
    const view = sidebar({}, hostState);
    const emit = data => view.emit('window:message', { data });
    if (start === 'list') emit({ type: 'openSessions' });
    assert.equal(view.element('sessions').hidden, false);
    view.element('question').value = 'First question';
    view.emit('form:submit', { preventDefault() {} });
    assert.equal(view.element('sessions').hidden, true);
    assert.equal(view.element('messages').hidden, false);
    assert.match(textOf(view.element('messages')), /First question/);
    emit({ type: 'state', ...hostState, sessionRevision: 4, signedIn: true, busy: true, liveQuestion: 'First question' });
    assert.equal(view.element('sessions').hidden, true);
    assert.equal(view.element('messages').hidden, false);
    assert.match(textOf(view.element('messages')), /First question/);
    emit({ type: 'state', ...hostState, sessionRevision: 5, signedIn: true, messages: [
      { role: 'user', content: 'First question' }, { role: 'assistant', content: 'First answer' }
    ] });
    emit({ type: 'submission', scopeKey: 'tenant-a', ok: true, question: 'First question' });
    assert.equal(view.element('messages').hidden, false);
    assert.match(textOf(view.element('messages')), /First answer/);
  });
}

test('R2 B a Markdown divider and Task 2 heading do not hide the rest of an answer from search', async () => {
  const f = fixture();
  await f.sessions.saveHistory(scope, scope, [
    question('Project plan'),
    { role: 'assistant', content: 'Task 1\nWrite the tests.\n---\nTask 2\nPublish the documentation.' }
  ]);
  assert.equal(f.page({ query: 'publish the documentation' }).total, 1);
});

test('folderless verified history opens by explicit choice and retains its original stored transcript', async () => {
  const f=fixture(), history=[question('Saved before folder sessions existed')];
  await f.storage.saveHistory(legacy,history);
  assert.equal(f.page().total,0);
  const row=f.page({legacy:true}).rows[0];
  await f.change('switch',{id:row.id,legacy:true});
  assert.deepEqual(f.storage.history(scope),history);
  assert.deepEqual(f.storage.history(legacy),history);
  assert.equal(f.page().rows[0].title,'Saved before folder sessions existed');
});

test('explicitly archived sessions survive rolling history retention and are visible only in Archive', async () => {
  const f=fixture();
  await f.storage.saveHistory(scope,[question('Keep my archive')]);
  await f.sessions.resume(scope);
  await f.change('archive',{id:scope,upload:{id:'fixture',body:{title:'Keep my archive',messages:[]}}});
  for(let i=0;i<52;i++){
    await f.sessions.saveHistory(scope,f.sessions.read(scope).activeId,[question('Session '+i)]);
    await f.change('new');
  }
  assert.equal(f.page({query:'Keep my archive'}).total,0);
  assert.equal(f.page({archived:true}).rows[0].id,scope);
  assert.ok(f.sessions.read(scope).outbox.fixture);
});
