'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const mc = require('../lib/mission-control');

const NOW = Date.parse('2026-12-23T09:00:00Z');

function rawState(overrides = {}) {
  return {
    schema_version: 'global-state/v1',
    generated_at: '2026-12-23T09:00:00+00:00',
    host: 'host-a',
    stop: { stopped: false, sources: [] },
    tasks: [{
      task_id: 'task-1', work_id: 'tvijo-r3', project: 'ai-os',
      goal: 'Build <mission> control', owner: 'herdr-w70:p1', agent: 'omp',
      model: 'ds41f', state: 'running', verification: 'not_run',
      verified_success: false, depends_on: ['task-0'],
      latest_checkpoint: { phase: 'implemented' },
      evidence_count: 2, verified_evidence_count: 1, session_id: 'herdr:w70:p1',
      stale: false, stop_active: false
    }],
    sessions: [{
      session_id: 'herdr:w70:p1', source: 'herdr', agent: 'omp', model: 'ds41f',
      state: 'running', title: 'MISSN: Build global mission control',
      cwd: '/repo', task_ids: ['task-1']
    }],
    conflicts: [{ kind: 'duplicate_task', severity: 'high', resource: 'work:tvijo-r3',
      items: ['task-1', 'task-2'], detail: 'two tasks share work', resolution: 'keep one' }],
    blockers: [{ kind: 'session_stale', severity: 'high', task_id: 'task-1',
      detail: 'heartbeat is stale', next_action: 'recover' }],
    decisions_required: [{ owner: 'operator', task_id: 'task-1',
      question: 'session_stale', next_action: 'recover' }],
    next_actions: [{ priority: 2, action: 'recover_session', target: 'task-1', reason: 'heartbeat_stale' }],
    task_graph: { nodes: [{ id: 'task-1', status: 'blocked' }], ready: [] },
    rules: ['STOP has priority'],
    limitations: ['Model is UNKNOWN unless recorded.'],
    worktrees: [{ path: '/private' }],
    deliveries: [{ task_id: 'secret' }],
    ...overrides
  };
}

test('continuityBase allows https and localhost http, refuses credentials/query', () => {
  assert.equal(mc.continuityBase('http://127.0.0.1:18083'), 'http://127.0.0.1:18083/api/v1/continuity');
  assert.equal(mc.continuityBase('https://aios.example/'), 'https://aios.example/api/v1/continuity');
  assert.equal(mc.continuityBase('https://aios.example/api/v1/continuity'), 'https://aios.example/api/v1/continuity');
  assert.throws(() => mc.continuityBase('http://aios.example'), /https/);
  assert.throws(() => mc.continuityBase('https://user:pass@aios.example'), /credentials/);
  assert.throws(() => mc.continuityBase('https://aios.example?x=1'), /query/);
});

test('normalize bounds fields, computes freshness and drops internal inventory', () => {
  const view = mc.normalize(rawState(), NOW);
  assert.equal(view.schemaVersion, 'global-state/v1');
  assert.equal(view.ageSeconds, 0);
  assert.equal(view.stale, false);
  assert.equal(view.tasks[0].goal, 'Build <mission> control');
  assert.equal(view.tasks[0].schedule, 'blocked');
  assert.equal(view.tasks[0].checkpoint, 'implemented');
  assert.equal(view.sessions[0].title, 'MISSN: Build global mission control');
  assert.equal(view.conflicts[0].kind, 'duplicate_task');
  assert.equal(view.blockers[0].kind, 'session_stale');
  assert.equal(view.decisions[0].owner, 'operator');
  assert.equal(view.nextActions[0].action, 'recover_session');
  assert.equal(view.worktrees, undefined);
  assert.equal(view.deliveries, undefined);
  assert.equal(mc.normalize(rawState({ generated_at: '2026-12-23T08:50:00+00:00' }), NOW).stale, true);
  assert.equal(mc.normalize(rawState({ generated_at: 'bad' }), NOW).ageSeconds, null);
});

test('renderHtml escapes untrusted text and keeps STOP before the work', () => {
  const view = mc.normalize(rawState({ stop: { stopped: true, sources: [{ reason: '<b>STOP</b>' }] } }), NOW);
  const html = mc.renderHtml(view, { lang: 'en', nonce: 'abc123' });
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /style-src 'nonce-abc123'/);
  assert.match(html, /STOP active/);
  assert.match(html, /&lt;b&gt;STOP&lt;\/b&gt;/);
  assert.doesNotMatch(html, /<b>STOP<\/b>/);
  assert.match(html, /Build &lt;mission&gt; control/);
  assert.ok(html.indexOf('STOP active') < html.indexOf('<h2>Tasks</h2>'));
  assert.doesNotMatch(html, /\/private|secret/);
  assert.match(html, /recover_session/);
});

test('fetchGlobal sends the service header, validates schema and maps failures', async () => {
  const seen = [];
  const fetchImpl = async (url, options) => {
    seen.push({ url, options });
    return {
      ok: true, status: 200,
      headers: { get: () => null },
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(JSON.stringify(rawState())));
          controller.close();
        }
      })
    };
  };
  const view = await mc.fetchGlobal({ base: 'http://127.0.0.1:18083', token: 't'.repeat(32), fetchImpl, now: () => NOW });
  assert.equal(view.tasks.length, 1);
  assert.equal(seen[0].url, 'http://127.0.0.1:18083/api/v1/continuity/global');
  assert.equal(seen[0].options.headers['x-continuity-token'], 't'.repeat(32));
  assert.equal(seen[0].options.redirect, 'error');

  await assert.rejects(
    () => mc.fetchGlobal({ base: 'http://127.0.0.1:18083', token: 't'.repeat(32),
      fetchImpl: async () => ({ ok: false, status: 401 }) }),
    error => error.code === 'auth_denied');
  await assert.rejects(
    () => mc.fetchGlobal({ base: 'http://127.0.0.1:18083', token: 't'.repeat(32),
      fetchImpl: async () => ({ ok: false, status: 503 }) }),
    error => error.code === 'global_unavailable');
  await assert.rejects(
    () => mc.fetchGlobal({ base: 'http://127.0.0.1:18083', token: 't'.repeat(32),
      fetchImpl: async () => ({
        ok: true, status: 200, headers: { get: () => null },
        body: new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"schema_version":"v9"}')); c.close(); } })
      }) }),
    error => error.code === 'contract_mismatch');
  await assert.rejects(
    () => mc.fetchGlobal({ base: 'http://127.0.0.1:18083', token: '' }),
    error => error.code === 'auth_denied');
});

test('the extension registers the command and reads the URL from the environment', () => {
  const pkg = require('../package.json');
  assert.ok(pkg.contributes.commands.some(command => command.command === 'tvijo.missionControl'));
  assert.equal(mc.DEFAULT_CONTINUITY_URL, 'http://127.0.0.1:18083');
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'extension.js'), 'utf8');
  assert.match(source, /command\('tvijo\.missionControl'/);
  assert.match(source, /AIOS_CONTINUITY_URL/);
});
