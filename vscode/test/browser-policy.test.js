'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseBrowserUrl, validateAction, boundNodes, renderNodes } = require('../lib/browser-policy');

test('browser policy allows loopback dev ports and public HTTPS only', () => {
  assert.deepEqual(parseBrowserUrl('http://localhost:3000/form'), { ok: true, url: 'http://localhost:3000/form', origin: 'http://localhost:3000', host: 'localhost', loopback: true });
  assert.equal(parseBrowserUrl('https://example.com/app').ok, true);
  assert.equal(parseBrowserUrl('https://example.com:8443/app').ok, true);
  assert.equal(parseBrowserUrl('http://example.com/app').reason, 'public_http_denied');
  assert.equal(parseBrowserUrl('http://localhost/app').reason, 'port_denied');
  assert.equal(parseBrowserUrl('http://127.0.0.1:8080/').ok, true);
});

test('browser policy refuses schemes, credentials, metadata and private addresses', () => {
  for (const value of ['file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,x', 'chrome://settings', 'http://user:pass@localhost:3000/']) {
    assert.equal(parseBrowserUrl(value).ok, false, value);
  }
  assert.equal(parseBrowserUrl('http://169.254.169.254/latest/meta-data').reason, 'address_denied');
  assert.equal(parseBrowserUrl('http://10.0.0.5:3000/').reason, 'private_address_denied');
  assert.equal(parseBrowserUrl('http://192.168.1.5:3000/').reason, 'private_address_denied');
  assert.equal(parseBrowserUrl('http://[::1]:3000/').ok, true);
});

test('browser action schema rejects unknown keys, refs, keys and oversized text', () => {
  assert.deepEqual(validateAction({ tool: 'browser', action: 'open', url: 'http://localhost:3000', thought: 'x' }).action, { tool: 'browser', action: 'open', url: 'http://localhost:3000' });
  assert.equal(validateAction({ tool: 'browser', action: 'open', url: 'http://localhost:3000', selector: '#x' }).reason, 'invalid_action');
  assert.equal(validateAction({ tool: 'browser', action: 'click', ref: 'x1' }).reason, 'invalid_ref');
  assert.equal(validateAction({ tool: 'browser', action: 'click', ref: 'r1', extra: true }).reason, 'invalid_action');
  assert.equal(validateAction({ tool: 'browser', action: 'press', ref: 'r1', key: 'F5' }).reason, 'invalid_key');
  assert.equal(validateAction({ tool: 'browser', action: 'fill', ref: 'r1', text: 'x'.repeat(2001) }).reason, 'invalid_action');
  assert.equal(validateAction({ tool: 'browser', action: 'snapshot', offset: 2000 }).reason, 'invalid_action');
});

test('browser nodes are filtered, offset and bounded without losing UTF-8', () => {
  const nodes = Array.from({ length: 12 }, (_, i) => ({ ref: 'r' + (i + 1), role: i % 2 ? 'button' : 'textbox', name: i % 2 ? 'Save ' + i : 'Поле ' + i }));
  const filtered = boundNodes(nodes, { find: 'save', offset: 0, limit: 3, maxChars: 3000 });
  assert.equal(filtered.nodes.length, 3);
  assert.equal(filtered.total, 6);
  assert.equal(filtered.nextOffset, 3);
  assert.match(renderNodes(filtered.nodes), /\[r2\] button "Save 1"/);
  const all = boundNodes(nodes, { limit: 80, maxChars: 60 });
  assert.ok(all.nodes.length < nodes.length);
  assert.ok(Buffer.byteLength(renderNodes(all.nodes), 'utf8') <= 60);
});
