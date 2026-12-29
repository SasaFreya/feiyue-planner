import {appendFile,mkdir,rename,stat} from 'node:fs/promises';
import {join} from 'node:path';
import type {BrowserWindow} from 'electron';
let writes=Promise.resolve();
export function monitorWindow(win:BrowserWindow,name:string,dir:string){
 const record=(event:string,detail:Record<string,unknown>={})=>{
  const line=JSON.stringify({at:new Date().toISOString(),window:name,event,...detail})+'\n';
  writes=writes.then(async()=>{
   const folder=join(dir,'logs'),file=join(folder,'window-health.jsonl');
   await mkdir(folder,{recursive:true,mode:0o700});
   const size=await stat(file).then(s=>s.size,()=>0);
   if(size>1024*1024)await rename(file,file+'.previous');
   await appendFile(file,line,{mode:0o600});
  }).catch(()=>{});
 };
 win.on('unresponsive',()=>record('unresponsive'));
 win.on('responsive',()=>record('responsive'));
 win.webContents.on('render-process-gone',(_event,details)=>record('render-process-gone',{reason:details.reason,exitCode:details.exitCode}));
}
