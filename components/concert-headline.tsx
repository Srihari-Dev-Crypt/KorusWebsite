'use client';
import {useEntrance} from './site-entrance';
import {useEffect,useRef} from 'react';

let entrancePlayed=false;
export function ConcertHeadline(){
 const heading=useRef<HTMLHeadingElement>(null);
 const {ready}=useEntrance();
 useEffect(()=>{
  if(!ready)return;
  const el=heading.current;if(!el)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=matchMedia('(hover: hover) and (pointer: fine)');
  const animations:Animation[]=[];
  if(!entrancePlayed&&!reduced.matches){
   el.querySelectorAll('.concert-beat').forEach((beat,i)=>animations.push(beat.animate([{opacity:.25,transform:'translateY(14px)'},{opacity:1,transform:'translateY(0)'}],{duration:450,delay:i*100,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'})));
  }
  entrancePlayed=true;
  let frame=0,x=0,y=0;
  const reset=()=>{cancelAnimationFrame(frame);frame=0;el.style.removeProperty('--echo-x');el.style.removeProperty('--echo-y')};
  const move=(event:PointerEvent)=>{
   if(reduced.matches||!pointer.matches)return;
   const box=el.getBoundingClientRect();
   x=Math.max(-5,Math.min(5,((event.clientX-box.left)/box.width-.5)*10));
   y=Math.max(-4,Math.min(4,((event.clientY-box.top)/box.height-.5)*8));
   if(!frame)frame=requestAnimationFrame(()=>{el.style.setProperty('--echo-x',x+'px');el.style.setProperty('--echo-y',y+'px');frame=0});
  };
  const preference=()=>{reset();if(reduced.matches)animations.forEach(a=>a.cancel())};
  el.addEventListener('pointermove',move);el.addEventListener('pointerleave',reset);
  reduced.addEventListener('change',preference);pointer.addEventListener('change',reset);
  return()=>{reset();animations.forEach(a=>a.cancel());el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',reset);reduced.removeEventListener('change',preference);pointer.removeEventListener('change',reset)};
 },[ready]);
 return <h1 ref={heading} className="concert-headline" aria-label="We make our own noise."><span className="concert-beat concert-first" aria-hidden="true">WE MAKE</span><br/><span className="concert-beat concert-own" aria-hidden="true">OUR OWN</span>{' '}<em className="concert-beat concert-noise" aria-hidden="true"><span className="concert-echo">NOISE.</span><span className="concert-solid">NOISE.</span></em></h1>;
}
