import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {stateRequest} from './state-request';
test('requests time out while waiting for headers and allow a later retry',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=(_url,init)=>new Promise((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}));
  await assert.rejects(stateRequest({},20),/响应超时/);
  globalThis.fetch=async()=>new Response(JSON.stringify({version:3}));
  assert.equal((await stateRequest()).state.version,3);
 }finally{globalThis.fetch=original;}
});
test('timeout covers a response whose JSON body never completes',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async(_url,init)=>({json:()=>new Promise((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))}) as Response;
  await assert.rejects(stateRequest({},20),/响应超时/);
 }finally{globalThis.fetch=original;}
});
test('conflict response and operation id are preserved for safe retry',async()=>{
 const original=globalThis.fetch;let body='';
 try{
  globalThis.fetch=async(_url,init)=>{body=String(init?.body);return new Response(JSON.stringify({version:4}),{status:409});};
  const result=await stateRequest({method:'POST',body:JSON.stringify({id:'same-operation'})});
  assert.equal(result.response.status,409);assert.equal(result.state.version,4);assert.equal(JSON.parse(body).id,'same-operation');
 }finally{globalThis.fetch=original;}
});
