'use client';
import {useEffect,useRef,useState} from 'react';
import {useHub} from '../shared/provider';
import {today} from '../shared/model';
import {horizon,offsetDay,untouched,validatePhase,type Phase} from '../shared/phases';

export function PhaseSync(){
  const {state,command,ready,pending,error}=useHub();
  const [day,setDay]=useState(today);
  useEffect(()=>{const id=setInterval(()=>setDay(today()),60000);return ()=>clearInterval(id);},[]);
  useEffect(()=>{
    if(ready&&!pending&&!error&&state.phases?.some(p=>p.through<horizon(p,day)))command({type:'phaseExtend'});
  },[state,ready,pending,error,day,command]);
  return null;
}

export function PhaseButton({sourceId,initialDate}:{sourceId?:string;initialDate?:string}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [open,setOpen]=useState(false);
  return <><button type="button" className="phase-open" onClick={()=>{setOpen(true);dialog.current?.showModal();}}>{sourceId?'设为每日安排':'阶段安排'}</button>
    <dialog ref={dialog} className="phase-dialog" aria-label="阶段安排" onClose={()=>setOpen(false)}>
    {open&&<PhaseForm initialDate={initialDate} sourceId={sourceId} close={()=>dialog.current?.close()}/>}</dialog></>;
}

function PhaseForm({sourceId,initialDate,close}:{sourceId?:string;initialDate?:string;close:()=>void}){
  const {state,ready,command,error,pending}=useHub();
  const current=today();
  const source=state.workspace.tasks.find(t=>t.id===sourceId);
  const start=source?.date&&source.date>=current?source.date:initialDate&&initialDate>=current?initialDate:current;
  const time=source&&state.plans[source.id]?.start;
  const [form,set]=useState<Phase>(()=>({id:crypto.randomUUID(),title:source?.title??'',projectId:source?.projectId??'',start,end:offsetDay(start,6),times:[time?new Date(Date.parse(time)+28800000).toISOString().slice(11,16):'09:00'],minutes:source?.minutes||30}));
  const [stop,setStop]=useState('');
  const [created,setCreated]=useState('');
  const active=(state.phases??[]).filter(p=>!p.end||p.end>=current);
  const original=source&&source.date===form.start&&!source.done&&!source.repeatSeriesId;
  const phase={...form,source:original?source.id:undefined};
  let issue='';
  try{validatePhase(phase);}catch(e){issue=(e as Error).message;}
  return <><header><h2>阶段安排</h2><button type="button" onClick={close}>关闭</button></header>
    {active.map(p=><article key={p.id}><strong>{p.title}</strong><small>{p.start} 至 {p.end||'手动停止'} · 每天 {p.times.join('、')} · 每次 {p.minutes} 分钟</small>
      {stop===p.id?<><p>将撤下 {untouched(state,p,Date.now()).length} 条未开始的安排。已完成、已计时、单独改过时间的事项和原事项保留。</p>
      <button onClick={()=>setStop('')}>取消</button><button disabled={!!pending} onClick={()=>{command({type:'phaseStop',id:p.id});setStop('');setCreated('');set({...form,id:crypto.randomUUID()});}}>确认停止</button></>:<button onClick={()=>setStop(p.id)}>停止后续安排</button>}</article>)}
    {error&&<p role="alert">{error}</p>}
    {created?<p role="status">{pending?'正在保存…':error?'请检查保存状态':'已加入日历'} <button onClick={close}>完成</button></p>:
    source?.repeatSeriesId?null:<form className="integration-form" onSubmit={e=>{e.preventDefault();if(!issue&&ready&&!pending){command({type:'phaseAdd',phase});setCreated(phase.id);}}}>
    <label>每天做什么<input autoFocus required readOnly={!!source} maxLength={2000} placeholder="例如，投递简历" value={form.title} onChange={e=>set({...form,title:e.target.value})}/></label>
    <label>所属项目<select disabled={!!source} value={form.projectId} onChange={e=>set({...form,projectId:e.target.value})}><option value="">未分类</option>{state.workspace.projects.filter(p=>!p.archived||p.id===form.projectId).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <div className="phase-row"><label>从哪天开始<input type="date" required min={current} value={form.start} onChange={e=>{const start=e.target.value;set({...form,start,end:start&&form.end&&form.end<start?offsetDay(start,6):form.end});}}/></label>
    <label>结束方式<select value={form.end?'date':'manual'} onChange={e=>set({...form,end:e.target.value==='manual'?'':offsetDay(form.start||current,6)})}><option value="date">指定日期</option><option value="manual">手动停止</option></select></label></div>
    {form.end&&<label>最后一天（含当天）<input type="date" required min={form.start} value={form.end} onChange={e=>{if(e.target.value)set({...form,end:e.target.value});}}/></label>}
    <div className="phase-row"><label>每天几次<select value={form.times.length} onChange={e=>set({...form,times:e.target.value==='2'?[form.times[0],'21:00']:[form.times[0]]})}><option value="1">一次</option><option value="2">两次</option></select></label>
    <label>每次分钟<input type="number" min={1} max={1440} required value={form.minutes||''} onChange={e=>set({...form,minutes:Number(e.target.value)})}/></label></div>
    <div className="phase-row">{form.times.map((time,i)=><label key={i}>第{i+1}次（北京时间）<input required type="time" value={time} onChange={e=>set({...form,times:form.times.map((t,j)=>i===j?e.target.value:t)})}/></label>)}</div>
    {source&&<small>{original?'原事项作为首日第一次，按上面的时间安排。':'保留原事项，另建每天的安排。'}</small>}
    <p className="subtle">提前排好最多 28 天，使用规划本时自动往后续排，到期即止。每天可单独调整和勾选。</p>
    {issue&&form.title&&<small role="alert">{issue}</small>}
    <button className="primary-button" disabled={!ready||!!issue||!!pending}>加入日历</button></form>}
  </>;
}
