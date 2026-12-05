'use client';
import {useEffect,useRef} from 'react';

/** Decorative motion only: the link keeps a stable accessible name and width. */
export function RandomLetterSwap({label}:{label:string}){
 const root=useRef<HTMLSpanElement>(null);
 useEffect(()=>{
  const node=root.current,link=node?.closest('a');
  if(!node||!link)return;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let animations:Animation[]=[];
  const stop=()=>{animations.forEach(a=>a.cancel());animations=[]};
  const play=(event:Event)=>{
   if(media.matches||(event.type==='pointerenter'&&!matchMedia('(hover: hover)').matches))return;
   stop();
   animations=Array.from(node.querySelectorAll('.letter-track')).map((letter,i)=>letter.animate(
    [{transform:'translateY(0)'},{transform:'translateY(-50%)'}],
    {duration:420,delay:((i*7)%label.length)*18,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'}));
  };
  link.addEventListener('pointerenter',play);link.addEventListener('focus',play);media.addEventListener('change',stop);
  return()=>{stop();link.removeEventListener('pointerenter',play);link.removeEventListener('focus',play);media.removeEventListener('change',stop)};
 },[label]);
 return <span ref={root} className="letter-swap"><span className="sr-only">{label}</span><span aria-hidden="true">{Array.from(label).map((letter,i)=><span className="letter-window" key={i}><span className="letter-track"><span>{letter===' '?'\u00a0':letter}</span><span>{letter===' '?'\u00a0':letter}</span></span></span>)}</span></span>;
}
