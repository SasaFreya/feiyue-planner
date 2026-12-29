import type {State} from './model';
export async function stateRequest(init:RequestInit={},timeoutMs=10000){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),timeoutMs);
 try{
  const response=await fetch('/api/state',{...init,signal:controller.signal});
  const state=await response.json() as State & {error?:string};
  return {response,state};
 }catch(error){
  if(controller.signal.aborted)throw Error('本机服务响应超时，请重试');
  throw error;
 }finally{clearTimeout(timer);}
}
