import type {State,Plan} from './model';
export type Phase={id:string;title:string;projectId:string;start:string;end:string;times:string[];minutes:number;source?:string};
export type RunningPhase=Phase&{through:string};
export function offsetDay(date:string,n:number){
  return new Date(Date.parse(date+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
}
function validDate(date:string){
  return /^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&offsetDay(date,0)===date;
}
export function validatePhase(p:Phase){
  if(!/^[\w-]{1,48}$/.test(p.id)||!p.title.trim()||p.title.length>2000||!validDate(p.start)||(p.end&&(!validDate(p.end)||p.end<p.start)))throw Error('请检查名称和起止日期');
  if(!Number.isInteger(p.minutes)||p.minutes<1||p.minutes>1440)throw Error('请填写每次时长');
  if(!Array.isArray(p.times)||p.times.length<1||p.times.length>2||p.times.some(t=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))throw Error('请填写有效的时间');
  const mins=p.times.map(t=>Number(t.slice(0,2))*60+Number(t.slice(3)));
  if(mins[1]-mins[0]<p.minutes||mins.at(-1)!+p.minutes>1440)throw Error('请按先后设置时段，避免重叠或跨天');
}
export function horizon(p:Phase,day:string){
  const until=offsetDay(p.start>day?p.start:day,27);
  return p.end&&p.end<until?p.end:until;
}
function plan(date:string,time:string,minutes:number):Plan{
  const ms=Date.parse(date+'T'+time+':00+08:00');
  return {date,start:new Date(ms).toISOString(),end:new Date(ms+minutes*60000).toISOString()};
}
export function extend(s:State,p:RunningPhase,day:string){
  const until=horizon(p,day);
  if(p.through>=until)return;
  const from=p.through?offsetDay(p.through,1):p.start;
  for(let d=from<day?day:from;d<=until;d=offsetDay(d,1)){
    p.times.forEach((time,i)=>{
      const id='phase:'+p.id+':'+d+':'+i;
      const source=d===p.start&&!i&&p.source?s.workspace.tasks.find(t=>t.id===p.source):undefined;
      if(source){
        if(source.done||source.repeatSeriesId||source.date!==d||source.title!==p.title)throw Error('原事项已变化，请重新选择');
        source.repeatSeriesId=p.id;source.minutes=p.minutes;s.plans[source.id]=plan(d,time,p.minutes);return;
      }
      if(s.workspace.tasks.some(t=>t.id===id))return;
      s.workspace.tasks.push({id,title:p.title,date:d,minutes:p.minutes,projectId:p.projectId,repeatSeriesId:p.id,done:false});
      s.plans[id]=plan(d,time,p.minutes);
    });
  }
  p.through=until;
}
export function untouched(s:State,p:Phase,at:number){
  return s.workspace.tasks.filter(t=>{
    if(t.repeatSeriesId!==p.id||t.done||t.title!==p.title||t.projectId!==p.projectId||t.minutes!==p.minutes||t.id===p.source)return false;
    const [,id,date,index]=t.id.split(':');
    if(id!==p.id||date!==t.date||!p.times[Number(index)])return false;
    const original=plan(date,p.times[Number(index)],p.minutes),current=s.plans[t.id];
    return current?.start===original.start&&current.end===original.end&&Date.parse(current.start!)>at&&!s.sessions.some(x=>x.taskId===t.id);
  });
}
