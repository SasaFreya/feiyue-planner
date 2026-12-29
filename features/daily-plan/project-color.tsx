'use client';
import {useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Pipette,Plus} from 'lucide-react';

function hex(raw:string){
  const s=raw.trim().replace(/^#/,'');
  if(!/^([a-f\d]{3}|[a-f\d]{6})$/i.test(s))return '';
  return '#'+(s.length===3?[...s].map(x=>x+x).join(''):s).toLowerCase();
}

export function ProjectColor({name,color,selected,onApply}:{name:string;color:string;selected:boolean;onApply:(value:string)=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [draft,setDraft]=useState(color);
  const [error,setError]=useState('');
  const value=hex(draft);
  const Eye=typeof window==="undefined"?undefined:(window as Window & {EyeDropper?:new()=>{open:()=>Promise<{sRGBHex:string}>}}).EyeDropper;
  async function sample(){
    if(!Eye)return;
    try{setError('');setDraft((await new Eye().open()).sRGBHex);}
    catch(e){if((e as Error).name!=='AbortError')setError('屏幕取色不可用，请点击色块选色');}
  }
  return <>
    <button type="button" className="custom-color-dot" title="自定义颜色" aria-label={name+' 自定义颜色'} aria-pressed={selected}
      style={{backgroundColor:selected?color:'var(--card)'}}
      onClick={()=>{setDraft(color);setError('');dialog.current?.showModal();}}>
      {!selected&&<Plus size={13} strokeWidth={2}/>}
    </button>
    {typeof document!=="undefined"&&createPortal(<dialog ref={dialog} className="project-color-dialog" aria-label="自定义项目颜色">
      <form onSubmit={e=>{e.preventDefault();e.stopPropagation();if(value){onApply(value);dialog.current?.close();}}}>
        <h3>自定义颜色</h3>
        <div className="color-inputs">
          <input aria-label="选择颜色" title="点击选色" type="color" value={value||color} onChange={e=>setDraft(e.target.value)}/>
          <input aria-label="十六进制色号" autoComplete="off" spellCheck={false} placeholder="#A28BD4" value={draft} onChange={e=>setDraft(e.target.value)} onFocus={e=>e.target.select()}/>
          {Eye&&<button type="button" onClick={sample}><Pipette size={15}/>取色</button>}
        </div>
        <small>{!value?'请输入 3 位或 6 位十六进制色号':error||'点击色块选色，或直接填写色号'}</small>
        <footer><button type="button" onClick={()=>dialog.current?.close()}>取消</button><button disabled={!value}>应用</button></footer>
      </form>
    </dialog>,document.body)}
  </>;
}
