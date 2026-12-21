'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createConversations } = require('../lib/conversations');
const { tenantState } = require('../lib/tenant-state');
const archive = require('../lib/session-archive');

const scope = 'a'.repeat(64), legacy = 'b'.repeat(64);
const turn = (role, text) => ({ role, content: 'raw ' + text, display: text });

function fixture() {
  const backing = new Map();
  const workspaceState = {
    get: key => backing.get(key), keys: () => [...backing.keys()],
    async update(key, value) { if (value === undefined) backing.delete(key); else backing.set(key, structuredClone(value)); }
  };
  let seq = 0;
  return createConversations(tenantState({ workspaceState }), { now: () => 1000, newId: () => 'new-' + ++seq });
}

test('0.10.47 a session keeps one archive id whatever its text, a different session another', () => {
  const a = archive.stableId(scope, 's1');
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.equal(a, archive.stableId(scope, 's1'));
  assert.notEqual(a, archive.stableId(scope, 's2'));
  assert.notEqual(a, archive.stableId(legacy, 's1'));
  // The content-addressed id of a manual archive changes with the body; the stable one must not.
  assert.notEqual(archive.archiveId(scope, 's1', { title: 'x', messages: [] }), archive.archiveId(scope, 's1', { title: 'y', messages: [] }));
});

test('0.10.47 the archive title is the first line of the first visible question', () => {
  assert.equal(archive.titleOf([turn('assistant', 'hi'), turn('user', '\n  Выложи кошелёк\nвторая строка')]), 'Выложи кошелёк');
  assert.equal(archive.titleOf([turn('user', 'я'.repeat(120))]).length, 80);
  assert.equal(archive.titleOf([]), 'Tvijo');
});

test('0.10.47 fit keeps a body within the gateway limits, newest messages first', () => {
  const many = { title: 't'.repeat(300), messages: Array.from({ length: 500 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'm' + i })) };
  const fitted = archive.fit(many);
  assert.equal(fitted.messages.length, 400);
  assert.equal(fitted.messages.at(-1).content, 'm499');
  assert.equal(fitted.title.length, 200);
  const long = archive.fit({ title: 'x', messages: [{ role: 'user', content: 'я'.repeat(60000) }] });
  assert.ok(long.messages[0].content.length < 50100 && long.messages[0].content.endsWith('[truncated]'));
  const heavy = archive.fit({ title: 'x', messages: Array.from({ length: 40 }, (_, i) => ({ role: 'user', content: String(i).padEnd(49000, 'я') })) });
  assert.ok(Buffer.byteLength(JSON.stringify(heavy), 'utf8') <= archive.LIMITS.bytes);
  assert.equal(heavy.messages.at(-1).content.slice(0, 2), '39');
});

test('0.10.47 queueArchive replaces the body of a session in place and clears an old refusal', async () => {
  const sessions = fixture();
  const key = archive.stableId(scope, 's1');
  await sessions.queueArchive(scope, key, { title: 'a', messages: [{ role: 'user', content: '1' }] });
  await sessions.queueArchive(scope, key, { title: 'a', messages: [{ role: 'user', content: '1' }, { role: 'assistant', content: '2' }] });
  let index = sessions.read(scope);
  assert.deepEqual(Object.keys(index.outbox), [key]);
  assert.equal(index.outbox[key].messages.length, 2);
  await sessions.recordArchiveResult(scope, key, 'archiveTooLarge', index.outbox[key]);
  assert.equal(sessions.read(scope).archiveIssues[key], 'archiveTooLarge');
  await sessions.queueArchive(scope, key, { title: 'a', messages: [{ role: 'user', content: 'short' }] });
  index = sessions.read(scope);
  assert.equal(index.archiveIssues[key], undefined);
  assert.equal(index.outbox[key].messages[0].content, 'short');
});

test('0.10.47 a newer body queued during an upload is not discarded by that upload', async () => {
  const sessions = fixture();
  const key = archive.stableId(scope, 's1');
  const first = { title: 'a', messages: [{ role: 'user', content: 'old' }] };
  const second = { title: 'a', messages: [{ role: 'user', content: 'old' }, { role: 'assistant', content: 'new' }] };
  await sessions.queueArchive(scope, key, first);
  await sessions.queueArchive(scope, key, second); // arrives while `first` is in flight
  await sessions.recordArchiveResult(scope, key, null, first);
  assert.deepEqual(sessions.read(scope).outbox[key], second, 'the later run stays queued');
  await sessions.recordArchiveResult(scope, key, null, second);
  assert.equal(sessions.read(scope).outbox?.[key], undefined, 'the uploaded body leaves the queue');
  // Callers that pass no body (manual archive) keep the old behaviour.
  await sessions.queueArchive(scope, key, first);
  await sessions.recordArchiveResult(scope, key);
  assert.equal(sessions.read(scope).outbox?.[key], undefined);
});

test('0.10.47 automatic sync is an application-scoped opt-in, off by default, and wired to saved runs', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  const setting = manifest.contributes.configuration.properties['tvijo.sessionArchive.autoSync'];
  assert.equal(setting.type, 'boolean'); assert.equal(setting.default, false); assert.equal(setting.scope, 'application');
  for (const file of ['package.nls.json', 'package.nls.ru.json', 'package.nls.uk.json']) {
    const nls = JSON.parse(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'));
    assert.ok(nls['tvijo.sessionArchive.autoSync.description'], file);
  }
  const host = fs.readFileSync(path.join(__dirname, '..', 'extension.js'), 'utf8');
  assert.match(host, /get\('sessionArchive\.autoSync', false\) !== true\) return;/);
  assert.match(host, /void autoArchive\(sessionRun, history\)\.catch/);
  assert.match(host, /recordArchiveResult\(folder, id, null, sent\)/);
  // The check precedes any network use and any read of the transcript.
  const body = host.slice(host.indexOf('async function autoArchive'));
  assert.ok(body.indexOf("get('sessionArchive.autoSync'") < body.indexOf('requireAuth()'));
  assert.ok(body.indexOf('requireAuth()') < body.indexOf('sessionArchive.snapshot'));
});
