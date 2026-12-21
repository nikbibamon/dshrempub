'use strict';

// Bounded, dependency-free policy for the optional browser tool. The worker
// enforces the same rules again: a model action is data, never an authority.

const net = require('node:net');
const { redact } = require('./export-conversation');

const ACTIONS = Object.freeze(['open', 'snapshot', 'click', 'fill', 'press', 'select', 'screenshot', 'close']);
const KEYS = Object.freeze(['Enter', 'Tab', 'Escape', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace']);
const REF = /^r[1-9][0-9]{0,5}$/;
const MAX_URL = 2048;
const MAX_TEXT = 2000;
const MAX_FIND = 100;
const MAX_OFFSET = 1999;
const MAX_NODES = 80;
const MAX_NODE_CHARS = 8192;
const METADATA_HOSTS = new Set(['169.254.169.254', 'metadata.google.internal', 'metadata', '100.100.100.200', 'fd00:ec2::254']);

function ipv4(value) {
  const parts = String(value).split('.');
  if (parts.length !== 4 || parts.some(part => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return null;
  return parts.map(Number);
}

function isLoopback(host) {
  const value = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (value === 'localhost' || value.endsWith('.localhost')) return true;
  if (value === '::1' || value === '0:0:0:0:0:0:0:1') return true;
  const v4 = ipv4(value);
  return !!v4 && v4[0] === 127;
}

function isPrivate(host) {
  const value = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (METADATA_HOSTS.has(value)) return true;
  if (value.endsWith('.local') || value.endsWith('.internal') || value.endsWith('.home.arpa')) return true;
  const v4 = ipv4(value);
  if (v4) {
    const [a, b] = v4;
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    return false;
  }
  if (net.isIP(value) === 6) {
    if (value === '::' || value === '::1') return value === '::';
    if (/^f[cd][0-9a-f]{2}:/i.test(value) || /^fe[89ab][0-9a-f]:/i.test(value)) return true;
    if (/^::ffff:/i.test(value)) return isPrivate(value.slice(7));
  }
  return false;
}

function parseBrowserUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > MAX_URL || /[\u0000\r\n]/.test(raw)) return { ok: false, reason: 'invalid_url' };
  let url;
  try { url = new URL(raw); } catch { return { ok: false, reason: 'invalid_url' }; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false, reason: 'scheme_denied' };
  if (url.username || url.password) return { ok: false, reason: 'credentials_in_url' };
  const host = url.hostname.toLowerCase();
  if (!host || METADATA_HOSTS.has(host.replace(/^\[|\]$/g, ''))) return { ok: false, reason: 'address_denied' };
  const loopback = isLoopback(host);
  if (!loopback && isPrivate(host)) return { ok: false, reason: 'private_address_denied' };
  const port = url.port ? Number(url.port) : (url.protocol === 'https:' ? 443 : 80);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return { ok: false, reason: 'port_denied' };
  if (loopback) {
    if (port < 1024) return { ok: false, reason: 'port_denied' };
  } else if (url.protocol !== 'https:') {
    return { ok: false, reason: 'public_http_denied' };
  }
  return { ok: true, url: url.href, origin: url.origin, host, loopback };
}

function sameOrigin(raw, origin) {
  try { return new URL(raw).origin === origin; } catch { return false; }
}

function allowedResource(raw, origin) {
  if (typeof raw !== 'string') return false;
  if (raw === 'about:blank' || raw.startsWith('data:') || raw.startsWith('blob:')) return true;
  return sameOrigin(raw, origin);
}

function invalid(reason, error) {
  return { ok: false, reason, error: error || reason.replace(/_/g, ' ') };
}

function validateAction(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return invalid('invalid_action', 'A browser action object is required.');
  if (input.tool !== 'browser' || typeof input.action !== 'string' || !ACTIONS.includes(input.action)) return invalid('invalid_action', 'Unknown browser action.');
  const action = input.action;
  const allowed = new Set(['tool', 'action', 'thought']);
  if (action === 'open') ['url'].forEach(key => allowed.add(key));
  if (action === 'snapshot') ['find', 'offset'].forEach(key => allowed.add(key));
  if (action === 'click') allowed.add('ref');
  if (action === 'fill' || action === 'select') ['ref', 'text'].forEach(key => allowed.add(key));
  if (action === 'press') ['ref', 'key'].forEach(key => allowed.add(key));
  const unknown = Object.keys(input).filter(key => !allowed.has(key));
  if (unknown.length) return invalid('invalid_action', 'Unknown parameter: ' + unknown[0]);
  if (action === 'open') {
    if (typeof input.url !== 'string' || !input.url || input.url.length > MAX_URL) return invalid('invalid_url', 'A URL up to 2048 characters is required.');
  }
  if (action === 'snapshot') {
    if (input.find !== undefined && (typeof input.find !== 'string' || !input.find.trim() || input.find.length > MAX_FIND)) return invalid('invalid_action', 'find must be 1-100 characters.');
    if (input.offset !== undefined && (!Number.isInteger(input.offset) || input.offset < 0 || input.offset > MAX_OFFSET)) return invalid('invalid_action', 'offset must be 0-1999.');
  }
  if (['click', 'fill', 'press', 'select'].includes(action) && (typeof input.ref !== 'string' || !REF.test(input.ref))) return invalid('invalid_ref', 'Use a ref from the latest snapshot.');
  if ((action === 'fill' || action === 'select') && (typeof input.text !== 'string' || input.text.length > MAX_TEXT)) return invalid('invalid_action', 'text must be a string up to 2000 characters.');
  if (action === 'press' && !KEYS.includes(input.key)) return invalid('invalid_key', 'Unsupported key.');
  return { ok: true, action: { tool: 'browser', action, ...(input.url !== undefined ? { url: input.url } : {}), ...(input.find !== undefined ? { find: input.find } : {}), ...(input.offset !== undefined ? { offset: input.offset } : {}), ...(input.ref !== undefined ? { ref: input.ref } : {}), ...(input.text !== undefined ? { text: input.text } : {}), ...(input.key !== undefined ? { key: input.key } : {}) } };
}

function nodeLine(node) {
  const parts = [node.ref ? '[' + node.ref + ']' : '', node.role || 'node'];
  if (node.name) parts.push(JSON.stringify(String(node.name).slice(0, 160)));
  if (node.text) parts.push('“' + String(node.text).slice(0, 160) + '”');
  if (node.checked !== undefined) parts.push(node.checked ? 'checked' : 'unchecked');
  if (node.disabled) parts.push('disabled');
  if (node.secret) parts.push('secret');
  return parts.filter(Boolean).join(' ');
}

function boundNodes(nodes, { find = '', offset = 0, limit = MAX_NODES, maxChars = MAX_NODE_CHARS } = {}) {
  const needle = String(find || '').toLowerCase();
  const filtered = (Array.isArray(nodes) ? nodes : []).filter(node => node && typeof node === 'object' && (!needle || [node.role, node.name, node.text].some(value => typeof value === 'string' && value.toLowerCase().includes(needle))));
  const start = Math.min(Math.max(0, Number(offset) || 0), Math.max(0, filtered.length));
  const picked = [];
  let used = 0, next = start;
  while (next < filtered.length && picked.length < limit) {
    const line = nodeLine(filtered[next]);
    if (used + Buffer.byteLength(line, 'utf8') + 1 > maxChars && picked.length) break;
    picked.push(filtered[next]);
    used += Buffer.byteLength(line, 'utf8') + 1;
    next++;
  }
  return { nodes: picked, nextOffset: next < filtered.length ? next : undefined, total: filtered.length };
}

function renderNodes(nodes) {
  return (Array.isArray(nodes) ? nodes : []).map(nodeLine).join('\n');
}

function browserText(value, secrets = []) {
  return redact(String(value || ''), secrets);
}

module.exports = {
  ACTIONS, KEYS, REF, MAX_URL, MAX_TEXT, MAX_FIND, MAX_OFFSET, MAX_NODES, MAX_NODE_CHARS,
  isLoopback, isPrivate, parseBrowserUrl, sameOrigin, allowedResource, validateAction,
  boundNodes, renderNodes, nodeLine, browserText
};
