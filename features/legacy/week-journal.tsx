import {useRef,useState} from 'react';
import {useHub} from '@/features/shared/provider';

function sections(text:string) {
  return [...text.matchAll(/^# ([^\n]+)\n?([\s\S]*?)(?=^# [^\n]+|(?![\s\S]))/gm)]
    .map(m=>({name:m[1].trim(),body:m[2].trim()}));
}

export function WeekJournal({week,dates,save}:{week:string;dates:string[];save:(value:string)=>void}){
  const {ready,state:{entries,workspace}}=useHub();
  const value=entries[week+':weeknote:0']?.text??'';
  const area=useRef<HTMLTextAreaElement>(null);
  const preview=useRef<HTMLDialogElement>(null);
  const [topic,setTopic]=useState('');
  const [draft,setDraft]=useState('');
  const [message,setMessage]=useState('');
  const notes=Object.keys(entries).filter(k=>k.endsWith(':weeknote:0')&&k.slice(0,10)<=week)
    .sort().reverse().flatMap(k=>sections(entries[k].text).map(s=>({...s,date:k.slice(0,10)})));
  const priorities=Object.keys(entries).filter(k=>k.startsWith(week+':inbox:')&&entries[k].text.trim())
    .sort((a,b)=>Number(a.split(':')[2])-Number(b.split(':')[2]));
  const topics=[...new Set([...workspace.projects.filter(p=>!p.archived).map(p=>p.name),...notes.map(n=>n.name),
    ...priorities.map(k=>entries[k].text)].map(s=>s.trim()).filter(Boolean))];
  const matching=notes.filter(n=>n.name===topic&&n.body);
  const past=matching.find(n=>n.date<week);
  function insert(line:string){
    const next=value+(value&&!value.endsWith('\n')?'\n':'')+line;
    if(next.length>10000){setMessage('已到本周字数上限，请先整理文字。');return;}
    save(next);setMessage('');
    requestAnimationFrame(()=>{const el=area.current;if(el){el.focus();el.setSelectionRange(next.length,next.length);el.scrollTop=el.scrollHeight;}});
  }
  function openPreview(){
    const daily=dates.map(date=>{
      const rows=Object.keys(entries).filter(k=>k.startsWith(date+':')&&/:(todo|time|note):/.test(k)&&entries[k].text.trim())
        .sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(k=>{
          const [,type,id]=k.split(':');
          return (type==='time'?id+':00 ':type==='note'?'随记 · ':entries[k].done?'[x] ':'[ ] ')+entries[k].text;
        });
      return rows.length?[date,...rows].join('\n'):'';
    }).filter(Boolean);
    const weekly=priorities.map(k=>(entries[k].done?'[x] ':'[ ] ')+entries[k].text);
    setDraft(topic?['# '+topic,...matching.slice().reverse().map(n=>n.date+' 当周\n'+n.body)].join('\n\n'):
      [week+' 至 '+dates[6],entries[week+':weekmemo:0']?.text?'本周备注\n'+entries[week+':weekmemo:0'].text.split('\n').filter(x=>x.trim()).map(x=>'• '+x).join('\n'):'',weekly.length?'本周重点\n'+weekly.join('\n'):'',...daily,value?'进展与感想\n'+value:''].filter(Boolean).join('\n\n'));
    setMessage('');preview.current?.showModal();
  }
  return <div className="week-journal">
    <header className="free-heading"><h3>进展与感想</h3><p>随手写，或用 # 空格分项目</p></header>
    <div className="journal-actions">
      <select aria-label="选择续写项目" value={topic} onChange={e=>{setTopic(e.target.value);setMessage('');}}>
        <option value="">本周全部</option>{topics.map(t=><option key={t} value={t}>{t}</option>)}
      </select>
      <button disabled={!ready} onClick={()=>insert(topic?'# '+topic+'\n':'# ')}>{topic?'续写':'+ 项目'}</button>
    </div>
    <button className="journal-branch" disabled={!ready} onClick={()=>insert("  ↳ ")}>↳ 添加分支</button>
    {past&&<details className="journal-past" key={topic}><summary>上次写到 · {past.date} 当周</summary><p>{past.body}</p></details>}
    <div className="free-notes"><textarea ref={area} id="week-free-notes" aria-label="本周进展与感想" disabled={!ready} maxLength={10000}
      placeholder={'写下今天推进了什么，\n还有哪些想法没想完…\n\n# 阅读计划\n  读到第三章\n  ↳ 下次试试画出来'} value={value} onChange={e=>save(e.target.value)}/></div>
    <button className="journal-export" disabled={!ready||!!topic&&!matching.length} onClick={openPreview}>{topic?'整理这个项目':'整理本周'}给 AI</button>
    {message&&!preview.current?.open&&<p role="status">{message}</p>}
    <dialog ref={preview} aria-label="整理给 AI" onClose={()=>setMessage('')}>
      <h3>{topic||'本周记录'}</h3><p>{topic?'汇总截至本周的同名项目段落':'包含本周重点、七天纸本记录和右栏原文'}。可删改后复制，不影响原文。</p>
      <textarea aria-label="待复制内容" value={draft} onChange={e=>setDraft(e.target.value)}/>
      <footer><span role="status">{message||'仅在本机整理'}</span><button onClick={()=>preview.current?.close()}>关闭</button>
      <button disabled={!draft.trim()} onClick={async()=>{try{await navigator.clipboard.writeText(draft);setMessage('已复制');}catch{preview.current?.querySelector('textarea')?.select();setMessage('请手动复制');}}}>复制</button></footer>
    </dialog>
  </div>;
}
