import {useRef} from 'react';
import {useHub} from '../shared/provider';

export function WeekMargin({week}:{week:string}){
  const {state,ready,command}=useHub();
  const key=week+':weekmemo:0';
  const text=state.entries[key]?.text??'';
  const rows=text.split('\n');
  const list=useRef<HTMLUListElement>(null);
  function store(lines:string[],focus?:number,caret=0){
    const value=lines.join('\n');
    if(value.length>2000)return;
    command({type:'entries',patch:{[key]:{text:value,done:false}}});
    if(focus!==undefined)requestAnimationFrame(()=>{
      const el=list.current?.querySelectorAll('textarea')[focus];
      el?.focus();el?.setSelectionRange(caret,caret);
    });
  }
  return <ul ref={list} aria-label="本周备注" className="week-margin" onClick={e=>{
    if(e.target===e.currentTarget)list.current?.querySelectorAll('textarea')[rows.length-1]?.focus();
  }} onBlur={e=>{
    if(!e.currentTarget.contains(e.relatedTarget)&&rows.length>1&&rows.some(x=>!x.trim()))store(rows.filter(x=>x.trim()));
  }}>
    {rows.map((row,i)=><li key={i}><textarea disabled={!ready} rows={1} aria-label={'本周备注第'+(i+1)+'点'}
      value={row} maxLength={2000-text.length+row.length}
      onChange={e=>{
        const el=e.currentTarget;
        const pasted=el.value.split('\n').map(line=>line.replace(/^\s*[•●·]\s*/,''));
        const next=rows.slice();next.splice(i,1,...pasted);
        if(pasted.length>1)store(next,i+pasted.length-1,pasted.at(-1)!.length);
        else store(next);
      }}
      onKeyDown={e=>{
        if(e.nativeEvent.isComposing||e.keyCode===229)return;
        const el=e.currentTarget,a=el.selectionStart,b=el.selectionEnd;
        const next=rows.slice();
        if(e.key==='Enter'){
          e.preventDefault();
          if(!row.trim()&&i===rows.length-1){el.blur();return;}
          next.splice(i,1,row.slice(0,a),row.slice(b));store(next,i+1);
        }else if(e.key==='Backspace'&&i>0&&a===0&&b===0){
          e.preventDefault();next.splice(i-1,2,rows[i-1]+row);store(next,i-1,rows[i-1].length);
        }else if(e.key==='ArrowUp'&&a===0&&i>0){
          e.preventDefault();const prev=list.current?.querySelectorAll('textarea')[i-1];prev?.focus();prev?.setSelectionRange(prev.value.length,prev.value.length);
        }else if(e.key==='ArrowDown'&&b===row.length&&i<rows.length-1){
          e.preventDefault();const after=list.current?.querySelectorAll('textarea')[i+1];after?.focus();after?.setSelectionRange(0,0);
        }
      }}/></li>)}
  </ul>;
}
