'use client';
import {useEffect,useState} from 'react';
import {X} from 'lucide-react';
import type {Entity} from '@/lib/archive-types';

export function EntityFilter({name,label,section,initial}:{name:string;label:string;section:string;initial:Entity|null}) {
  const [selected,setSelected]=useState(initial),[input,setInput]=useState(initial?.name??''),[open,setOpen]=useState(false);
  const [items,setItems]=useState<Entity[]>([]),[state,setState]=useState('');
  useEffect(()=>{
    if(!open) return;
    const abort=new AbortController();
    const timer=setTimeout(async()=>{
      try {
        const response=await fetch('/api/archive-options?'+new URLSearchParams({section,q:input}),{signal:abort.signal,cache:'no-store'});
        if(!response.ok) throw new Error();
        const {results}=await response.json();
        setItems(results);setState(results.length?'':'No matching records');
      }catch {if(!abort.signal.aborted){setItems([]);setState('Archive unavailable');}}
    },200);
    return ()=>{clearTimeout(timer);abort.abort();};
  },[section,input,open]);
  return <div className="ar-entity" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){setOpen(false);setInput(selected?.name??'');}}} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);setInput(selected?.name??'');}}}>
    <label htmlFor={'af-'+name}>{label}</label><div className="ar-entity-control"><input id={'af-'+name} placeholder={'All '+section} autoComplete="off" value={input} onFocus={()=>{setOpen(true);setState('Searching…');}} onChange={e=>{setInput(e.target.value);setSelected(null);setOpen(true);setItems([]);setState('Searching…');}}/>
    {selected&&<button type="button" aria-label={'Clear '+label.toLowerCase()} onClick={()=>{setSelected(null);setInput('');}}><X size={13}/></button>}</div>
    <input type="hidden" name={name} value={selected?.id??''}/>
    {open&&<div className="ar-options">{items.map(i=><button type="button" key={i.id} onClick={()=>{setSelected(i);setInput(i.name);setOpen(false);}}>{i.name}<small>{i.id.slice(0,8)}</small></button>)}{state&&<span>{state}</span>}</div>}
  </div>;
}
