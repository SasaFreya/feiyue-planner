'use client';
import {PhaseButton} from '../integrations/phase-panel';
import {useEffect,useRef,useState} from 'react';
import {useHub} from '../shared/provider';
import {today,type Plan} from '../shared/model';
import type {Task} from '../../lib/project-model';
const local=(iso?:string)=>iso?new Date(Date.parse(iso)+8*3600000).toISOString().slice(0,16):'';
export function TaskEditor(props:{task?:Task;projectId?:string;onClose:()=>void;date?:string}){return <Editor key={props.task?.id??'new'} {...props}/>;}
function Editor({task,onClose,date=today(),projectId=''}:{task?:Task;projectId?:string;onClose:()=>void;date?:string}){
 const hub=useHub(),latest=useRef(hub);latest.current=hub;
 const id=useRef(task?.id??crypto.randomUUID()),form=useRef<HTMLFormElement>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),dirty=useRef(false);
 const plan=task?hub.state.plans[task.id]:undefined;
 const [timed,setTimed]=useState(!!plan?.start),timedRef=useRef(timed),[error,setError]=useState('');
 const saveRef=useRef<()=>boolean>(()=>true);
 function save(){
  if(timer.current)clearTimeout(timer.current);timer.current=null;
  if(!dirty.current||!form.current)return true;
  const f=new FormData(form.current),title=String(f.get('title')??'').trim();
  if(!title){if(!latest.current.state.workspace.tasks.some(t=>t.id===id.current)){dirty.current=false;setError('');return true;}setError('请写下事项名称，空白内容不会保存');return false;}
  if(!form.current.checkValidity()){setError('请检查日期和预计分钟');return false;}
  const current=latest.current.state.workspace.tasks.find(t=>t.id===id.current);
  let next:Task={...current,id:id.current,title,projectId:String(f.get('project')),date:String(f.get('date')),minutes:Number(f.get('minutes')),done:f.get('done')==='on',completedOn:current?.completedOn};
  let nextPlan:Plan={date:next.date};
  if(timedRef.current){const start=String(f.get('start')??''),end=String(f.get('end')??'');if(!start||!end||end<=start){setError('结束时间须晚于开始时间');return false;}nextPlan={date:start.slice(0,10),start:new Date(start+':00+08:00').toISOString(),end:new Date(end+':00+08:00').toISOString()};next={...next,date:nextPlan.date};}
  if(JSON.stringify(current)!==JSON.stringify(next))latest.current.command({type:'task',task:next});
  if(JSON.stringify(latest.current.state.plans[id.current])!==JSON.stringify(nextPlan))latest.current.command({type:'plan',id:id.current,plan:nextPlan});
  dirty.current=false;setError('');return true;
 }
 saveRef.current=save;
 const closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();if(saveRef.current())closeRef.current();}};const unload=(e:BeforeUnloadEvent)=>{if(dirty.current){saveRef.current();e.preventDefault();e.returnValue='';}};window.addEventListener('keydown',escape);window.addEventListener('beforeunload',unload);return()=>{if(timer.current)clearTimeout(timer.current);window.removeEventListener('keydown',escape);window.removeEventListener('beforeunload',unload);};},[]);
 function change(e:React.FormEvent<HTMLFormElement>){dirty.current=true;if(timer.current)clearTimeout(timer.current);const target=e.target as HTMLInputElement;if(target.name==='date'&&timedRef.current){if(!target.value){timedRef.current=false;setTimed(false);}else{for(const name of ['start','end']){const input=form.current?.elements.namedItem(name) as HTMLInputElement|null;if(input?.value)input.value=target.value+input.value.slice(10);}}}if(target.type==='checkbox'&&!target.name)timer.current=setTimeout(()=>saveRef.current(),0);else if(target.tagName==='SELECT'||target.type==='checkbox'||target.type==='date')save();else timer.current=setTimeout(()=>saveRef.current(),450);}
 function close(){if(save())onClose();}
 let imported:{source?:string;files?:{name:string;path:string}[];evidence?:string}|undefined;
 try{const value=hub.state.entries[`import:${id.current}`]?.text;if(value)imported=JSON.parse(value);}catch{}
 return <div className="editor-backdrop" onClick={close}><section className="task-editor task-editor-live" role="dialog" aria-modal="true" aria-label={task?'编辑事项':'新建事项'} onClick={e=>e.stopPropagation()}><header><div><small>留一点空间，慢慢安排</small><h3>{task?'事项详情':'新建事项'}</h3></div><button onClick={close} aria-label="关闭事项详情">关闭</button></header><p className="editor-save-status" role="status">{error||hub.error||(hub.pending?'正在保存…':'修改自动保存')}</p><form ref={form} onChange={change} onBlur={()=>{if(dirty.current)save();}} onSubmit={e=>{e.preventDefault();save();}}>
 <label className="editor-title-label">事项名称<input name="title" required maxLength={2000} defaultValue={task?.title} placeholder="写下一件想做的事" autoFocus/></label>
 <label className="editor-complete"><input name="done" type="checkbox" defaultChecked={task?.done??false}/>标记完成</label>
 <label>所属项目<select name="project" defaultValue={task?.projectId??projectId}><option value="">未分类</option>{hub.state.workspace.projects.filter(p=>!p.archived||p.id===task?.projectId).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <div className="editor-field-pair"><label>安排日期<input name="date" type="date" defaultValue={task?task.date:date}/><small>留空即待安排</small></label><label>预计用时 · 分钟<input type="number" name="minutes" min={0} max={1440} defaultValue={task?.minutes??30} required/></label></div>
 <label className="inline-label editor-time-toggle"><input type="checkbox" checked={timed} onChange={e=>{timedRef.current=e.target.checked;setTimed(e.target.checked);}}/>安排具体时段</label>
 {timed&&<div className="editor-time-fields"><label>开始 · 北京时间<input type="datetime-local" name="start" required defaultValue={local(plan?.start)||(date||today())+'T09:00'}/></label><label>结束 · 北京时间<input type="datetime-local" name="end" required defaultValue={local(plan?.end)||(date||today())+'T10:00'}/></label></div>}
 {task?.repeatSeriesId&&<p className="subtle">这是重复安排中的一次，仅影响这一天。</p>}
 </form>{imported&&<details className="task-import-source"><summary>来源与附件</summary><p className="subtle">{imported.source}</p>{imported.files?.map(f=><p key={f.path}>{f.name}<small>{f.path}</small></p>)}<pre>{imported.evidence}</pre></details>}
 <footer>{task&&!task.done&&!task.repeatSeriesId&&<PhaseButton sourceId={task.id}/>}{(task||hub.state.workspace.tasks.some(t=>t.id===id.current))&&<button className="danger-text" onClick={()=>{dirty.current=false;if(timer.current)clearTimeout(timer.current);hub.command({type:'remove',id:id.current});onClose();}}>移除事项<span>时间记录会保留</span></button>}</footer></section></div>;
}
