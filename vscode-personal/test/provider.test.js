const {test} = require('node:test');
const assert = require('node:assert/strict');
const {ask} = require('../provider');
const input = {provider:'OpenAI',key:'unit-test-secret',model:'test',text:'hello'};
test('no managed fallback for missing keys, user endpoints or rejected requests',async()=>{
  let count=0;
  const fail=async()=>{count++;return new Response(input.key,{status:401});};
  for (const change of [{key:''},{provider:'https://example.com'},{text:input.key},{model:'bad model'}])
    await assert.rejects(ask({...input,...change},fail));
  assert.equal(count,0);
  await assert.rejects(ask(input,fail),e=>!e.message.includes(input.key));
  assert.equal(count,1);
});
test('only explicit prompt sent to selected provider, redirects refused',async()=>{
  for (const provider of ['OpenAI','DeepSeek']) {
    let request;
    const result=await ask({...input,provider},async(url,opts)=>{
      request={url,opts};
      return Response.json({choices:[{message:{content:'ok '+input.key}}]});
    });
    assert.equal(new URL(request.url).hostname,provider==='OpenAI'?'api.openai.com':'api.deepseek.com');
    assert.equal(request.opts.redirect,'error');
    assert.deepEqual(JSON.parse(request.opts.body).messages,[{role:'user',content:'hello'}]);
    assert.equal(result,'ok [redacted]');
  }
});
