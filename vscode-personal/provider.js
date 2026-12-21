'use strict';
const endpoints = new Map([
  ['OpenAI', 'https://api.openai.com/v1/chat/completions'],
  ['DeepSeek', 'https://api.deepseek.com/chat/completions']
]);
const validKey = key => typeof key === 'string' && /^[!-~]{12,512}$/.test(key);
const validModel = model => typeof model === 'string' && /^[A-Za-z0-9._:-]{1,100}$/.test(model);

async function ask({ provider, key, model, text, signal }, send = globalThis.fetch) {
  const url = endpoints.get(provider);
  if (!url || !validKey(key) || !validModel(model) || typeof text !== 'string' ||
      !text.trim() || text.length > 20000 || text.includes(key)) throw Error('Invalid request');
  try {
    const response = await send(url, {
      method: 'POST', redirect: 'error', signal,
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: 1024, messages: [{ role: 'user', content: text }] })
    });
    if (!response.ok) throw Error();
    let size = 0;
    const chunks = [];
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 1048576) throw Error();
      chunks.push(chunk);
    }
    const answer = JSON.parse(Buffer.concat(chunks).toString('utf8')).choices[0].message.content;
    if (typeof answer !== 'string' || !answer.trim()) throw Error();
    return answer.split(key).join('[redacted]');
  } catch {
    throw Error('Provider request failed. Check your account, model, connection and balance.');
  }
}
module.exports = { ask, validKey, validModel, providers: [...endpoints.keys()] };
