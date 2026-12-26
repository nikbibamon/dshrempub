'use strict';

const { createHash } = require('node:crypto');
const { redact } = require('./export-conversation');
const { visibleText } = require('./conversations');

// The archive contains the transcript that the person can see. Raw prompts may
// contain private workspace context, attachment bytes, and tool protocol data.
function snapshot(row, fallbackTitle, secrets = []) {
  const title = redact(row.title || fallbackTitle, secrets);
  const messages = [];
  for (const item of row.history) {
    const content = visibleText(item);
    if (content) messages.push({ role: item.role, content: redact(content, secrets) });
  }
  return { title, messages };
}

function archiveId(scope, id, body) {
  return createHash('sha256').update(JSON.stringify([scope, id, body])).digest('hex');
}

function transcript(body) {
  return [body.title, ...body.messages.map(m => (m.role === 'user' ? 'You' : 'Tvijo') + '\n' + m.content)].join('\n\n');
}

// Automatic sync keeps one server record per session, so its id must not depend on the body:
// a content-addressed id would add a new record after every run and fill the quota.
function stableId(scope, id) {
  return createHash('sha256').update(JSON.stringify(['session', scope, id])).digest('hex');
}

function titleOf(history, fallback = 'Tvijo') {
  for (const item of history) {
    if (item.role !== 'user') continue;
    const line = String(visibleText(item) || '').split('\n').map(text => text.trim()).find(Boolean);
    if (line) return line.length > 80 ? line.slice(0, 79) + '…' : line;
  }
  return fallback;
}

// The gateway refuses a message over 60 000 characters, more than 400 messages and a body over
// 1 MiB. Trim to fit, newest first: a refused upload would be retried forever without the session.
const LIMITS = { message: 50000, messages: 400, bytes: 900 * 1024 };
function fit(body) {
  const cut = text => text.length > LIMITS.message ? text.slice(0, LIMITS.message) + '\n…[truncated]' : text;
  let messages = body.messages.map(item => ({ role: item.role, content: cut(item.content) })).slice(-LIMITS.messages);
  const size = list => Buffer.byteLength(JSON.stringify({ title: body.title, messages: list }), 'utf8');
  while (messages.length > 1 && size(messages) > LIMITS.bytes) messages = messages.slice(1);
  return { title: body.title.slice(0, 200), messages };
}

function sharedThreadArchive(scope, selection, history, secrets = []) {
  if (!scope || !selection?.projectId || !selection?.threadId) throw new Error('shared_thread_required');
  const title = selection.threadTitle || titleOf(history) || 'Tvijo';
  const normalized = (Array.isArray(history) ? history : []).map(item => (
    item?.role === 'user' && typeof item.question !== 'string' && typeof item.content === 'string'
      ? { ...item, question: item.content }
      : item
  ));
  const body = fit(snapshot({ title, history: normalized }, 'Tvijo', secrets));
  const id = stableId(scope, 'shared:' + selection.projectId + ':' + selection.threadId);
  return { id, body };
}

module.exports = { snapshot, archiveId, transcript, stableId, titleOf, fit, LIMITS, sharedThreadArchive };
