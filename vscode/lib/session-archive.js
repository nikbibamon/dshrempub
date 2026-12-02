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

module.exports = { snapshot, archiveId, transcript };
