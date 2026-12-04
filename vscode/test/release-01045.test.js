'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { askWithRetry, retryNotice } = require('../lib/step-retry');
const { createTools } = require('../lib/local-tools');
const { renderMarkdown, highlightCode } = require('../lib/markdown');
const trace = require('../lib/agent-trace');
const { dom, text } = require('./dom-fixture');

const failure = id => Object.assign(new Error('Service returned no assistant text'), { code: 'model_output_unavailable', taskId: id });
const settled = id => ({ id, status: 'failed', terminal: true, reason: 'model_output_unavailable', settled: true, held_usd: '0', budget: { spent_usd: '0.0007', held_usd: '0' }, usage: { completeness: 'complete' } });

test('0.10.45 the agent run keeps agentSpent in scope for its catch block', () => {
  // The 0.10.44 catch read a let declared inside try: every retryable failure became
  // "agentSpent is not defined" and the conversation was never saved.
  const source = fs.readFileSync(path.join(__dirname, '..', 'extension.js'), 'utf8').split('\n');
  const declared = source.findIndex(line => line === '    let agentSpent = 0;');
  assert.ok(declared > 0, 'agentSpent is declared at function level');
  assert.equal(source[declared + 1], '    try {');
  assert.equal(source.filter(line => /\blet agentSpent\b/.test(line)).length, 1);
  const catchLine = source.findIndex((line, index) => index > declared && line === '    } catch (error) {');
  assert.match(source[catchLine + 2], /^\s+try \{if\(error\.retryAllowed===true&&taskBudget\.remaining\(agentSpent\)/);
});

test('0.10.45 a step with no model output is retried up to four times with a pause between attempts', async () => {
  let calls = 0; const delays = [], logs = [];
  const answer = await askWithRetry({ maxAttempts: 4, retryDelayMs: n => { delays.push(n); return 1; },
    invoke: async () => { calls++; if (calls < 4) throw failure('task-' + calls); return { taskId: 'task-4', content: 'ok', cost: { spent_usd: '0.001' } }; },
    lookup: async id => settled(id), onAttempt: a => logs.push(a) });
  assert.equal(answer.content, 'ok');
  assert.equal(calls, 4); assert.deepEqual(delays, [1, 2, 3]); assert.equal(logs.length, 3);
  assert.equal(logs[2].retry_of, 'task-2');
});

test('0.10.45 after the last attempt the failure stays retryable and says how many attempts were made', async () => {
  let calls = 0;
  await assert.rejects(askWithRetry({ maxAttempts: 4, invoke: async () => { throw failure('task-' + (++calls)); }, lookup: async id => settled(id) }),
    error => { assert.equal(error.retryAllowed, true); assert.equal(error.retryDisposition, 'confirmed_failure'); assert.equal(error.retryAttempts, 4);
      assert.match(retryNotice(error, 'ru'), /4 раза подряд/); return true; });
  assert.equal(calls, 4);
});

test('0.10.45 Stop ends a retry pause at once', async () => {
  const abort = new AbortController(); let calls = 0;
  const started = Date.now();
  await assert.rejects(askWithRetry({ maxAttempts: 4, signal: abort.signal, retryDelayMs: () => 60000,
    invoke: async () => { calls++; if (calls === 1) setTimeout(() => abort.abort(), 20); throw failure('task-' + calls); },
    lookup: async id => settled(id) }), { code: 'agent_stopped' });
  assert.equal(calls, 1);
  assert.ok(Date.now() - started < 5000);
});

test('0.10.45 Extra runs a command from a host folder; Full and secret folders keep the old refusal', async () => {
  const root = await fsp.mkdtemp(path.join(process.env.TVIJO_TEST_ARTIFACTS || os.tmpdir(), 'cwd-01045-'));
  const outside = await fsp.mkdtemp(path.join(process.env.TVIJO_TEST_ARTIFACTS || os.tmpdir(), 'cwd-outside-'));
  const extra = createTools({ root, allowShell: true, extraAccess: true, isPrivileged: () => false, confirmRun: async () => true });
  const receipt = await extra.execute({ tool: 'run_command', command: 'pwd', cwd: outside });
  assert.equal(receipt.ok, true); assert.equal(receipt.stdout.trim(), fs.realpathSync(outside));
  await assert.rejects(extra.execute({ tool: 'run_command', command: 'pwd', cwd: path.join(os.homedir(), '.ssh') }), /credentials directory/);
  await assert.rejects(extra.execute({ tool: 'run_command', command: 'pwd', cwd: path.join(outside, 'missing') }), /No such file/);
  const full = createTools({ root, allowShell: true, confirmRun: async () => true });
  await assert.rejects(full.execute({ tool: 'run_command', command: 'pwd', cwd: outside }), /escapes the workspace/);
});

test('0.10.45 failed tool steps render as warnings, not red errors; old saved rows too', () => {
  const failed = trace.eventRow({ type: 'result', step: 4, action: { tool: 'run_command', command: 'ls /missing' }, result: { ok: false, exitCode: 2, stderr: 'No such file' } }, 'en');
  assert.equal(failed.status, 'warn');
  for (const row of [failed, { ...failed, status: 'bad' }]) {
    const view = dom();
    trace.renderTrace(view.document, view.root, [row], {}, {});
    assert.match(view.root.children[0].className, /\bwarn\b/);
    assert.doesNotMatch(view.root.children[0].className, /\bbad\b/);
    assert.equal(view.root.children[0].children[0].children[0].textContent, '⚠');
  }
  assert.match(trace.TRACE_CSS, /\.trace-row\.warn \.trace-icon/);
});

test('0.10.45 commands in the trace are highlighted and keep their exact text', () => {
  const command = 'cd /srv/app && ls -la "$HOME" 2>/dev/null | head -5';
  const row = trace.eventRow({ type: 'result', step: 1, action: { tool: 'run_command', command }, result: { ok: true, exitCode: 0, stdout: 'x' } }, 'en');
  const view = dom();
  trace.renderTrace(view.document, view.root, [row], {}, { highlight: highlightCode });
  const target = view.root.children[0].children[0].children[2];
  assert.equal(target.tag, 'code');
  assert.equal(text(target), command);
  const classes = target.children.map(child => child.className).filter(Boolean);
  for (const cls of ['tok-cmd', 'tok-path', 'tok-op', 'tok-flag', 'tok-str']) assert.ok(classes.includes(cls), cls);
  // Without the option (older callers) the command stays plain text.
  const plain = dom(); trace.renderTrace(plain.document, plain.root, [row], {}, {});
  assert.equal(plain.root.children[0].children[0].children[2].textContent, command);
});

test('0.10.45 highlightCode round-trips text, is self-contained, and leaves unknown languages alone', () => {
  const samples = [['bash', 'for d in /root /srv; do [ -d "$d" ] && echo "$d"; done # end'], ['js', 'const x = await api.ask({"a": 1}); // n\nif (x) return `t${x}`;'],
    ['python', 'def f(x):\n    """doc"""\n    return x + 1  # c'], ['json', '{"a": [1, true, null]}'], ['sh', 'echo "unterminated']];
  for (const [lang, source] of samples) {
    const tokens = highlightCode(lang, source);
    assert.equal(tokens.map(([, value]) => value).join(''), source, lang);
    assert.ok(tokens.some(([cls]) => cls), lang);
  }
  assert.equal(highlightCode('brainfuck', '+++'), null);
  assert.equal(highlightCode('js', 'x'.repeat(20001)), null);
  const copy = new Function('return ' + highlightCode.toString())();
  assert.deepEqual(copy('bash', 'ls -la'), highlightCode('bash', 'ls -la'));
});

test('0.10.45 fenced code in answers is highlighted when the renderer is given highlightCode', () => {
  const view = dom();
  renderMarkdown(view.document, view.root, '```bash\ngit status --short\n```', { highlight: highlightCode });
  const code = view.root.children[0].children[1].children[0];
  assert.equal(code.tag, 'code');
  assert.equal(text(code), 'git status --short');
  assert.ok(code.children.some(child => child.className === 'tok-cmd'));
  const plain = dom(); renderMarkdown(plain.document, plain.root, '```bash\ngit status\n```');
  assert.equal(plain.root.children[0].children[1].children[0].textContent, 'git status');
});

test('0.10.45 the webview receives highlightCode and passes it to both renderers', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'lib', 'chat-view.js'), 'utf8');
  assert.match(source, /const highlightCode = \$\{highlightCode\.toString\(\)\};/);
  assert.equal((source.match(/highlight:highlightCode/g) || []).length, 3);
});

test('0.10.46 Stop does not leave an unresolved-request notice waiting for the 30 s poll', () => {
  const host = fs.readFileSync(path.join(__dirname, '..', 'extension.js'), 'utf8');
  assert.match(host, /function settlePendingSoon\(\)[\s\S]{0,400}\[2000, 7000, 20000\]/);
  assert.match(host, /if \(local\.pending\(auth\.scope\)\) settlePendingSoon\(\)/);
  const view = fs.readFileSync(path.join(__dirname, '..', 'lib', 'chat-view.js'), 'utf8');
  assert.match(view, /'visible' \+ \(waiting \? ' waiting' : ''\)/
  );assert.match(view, /showNotice\(t\('pendingNotice'\), 'cancel', true\)/);
  const theme = fs.readFileSync(path.join(__dirname, '..', 'lib', 'product-theme.js'), 'utf8');
  assert.match(theme, /#notice\.waiting\{border-color:var\(--warn/);
  assert.doesNotMatch(theme, /Check it on the server before another question/);
});
