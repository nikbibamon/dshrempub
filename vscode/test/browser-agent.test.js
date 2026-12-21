'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { systemPrompt, toolHelpFor, eventAction } = require('../lib/agent');
const { createTools } = require('../lib/local-tools');

test('browser help and prompt appear only when the capability is available', () => {
  assert.doesNotMatch(toolHelpFor(false, false), /"tool":"browser"/);
  assert.match(toolHelpFor(false, true), /"tool":"browser"/);
  assert.doesNotMatch(toolHelpFor(true, true), /"tool":"browser"/);
  const off = systemPrompt({ capabilities: { browser: { available: false, reason: 'node_missing' } } });
  assert.doesNotMatch(off, /Use browser for authorized web UI checks/);
  const on = systemPrompt({ capabilities: { browser: { available: true } } });
  assert.match(on, /Use browser for authorized web UI checks/);
  assert.match(on, /Screenshots are user previews/);
  assert.doesNotMatch(systemPrompt({ planMode: true, capabilities: { browser: { available: true } } }), /Use browser for authorized/);
});

test('browser actions are redacted for the visible transcript but not for the model', () => {
  const action = { tool: 'browser', action: 'fill', ref: 'r1', text: 'secret value', url: 'https://example.com/?token=abc' };
  const shown = eventAction(action);
  assert.equal(shown.text, '[hidden]');
  assert.match(shown.url, /redacted/);
  assert.equal(action.text, 'secret value');
});

test('tool dispatcher routes browser, reports capability and refuses Plan before the tool', async () => {
  const root = await fs.mkdtemp(path.join(process.env.TVIJO_TEST_ARTIFACTS || os.tmpdir(), 'tvijo-browser-agent-'));
  let calls = 0;
  const browser = {
    status: () => ({ available: true, reason: null }),
    execute: async () => { calls++; return { ok: true, nodes: [] }; },
    close: async () => {}
  };
  const tools = createTools({ root, browser });
  assert.deepEqual((await tools.execute({ tool: 'agent_capabilities' })).browser, { available: true, reason: null });
  assert.equal((await tools.execute({ tool: 'browser', action: 'snapshot' })).ok, true);
  assert.equal(calls, 1);
  assert.equal((await tools.execute({ tool: 'browser', action: 'open', url: 'http://localhost:3000/' }, { planMode: true })).reason, 'plan_mode');
  assert.equal(calls, 1);
  const absent = createTools({ root });
  assert.equal((await absent.execute({ tool: 'browser', action: 'open', url: 'http://localhost:3000/' })).reason, 'browser_unavailable');
});
