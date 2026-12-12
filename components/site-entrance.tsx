'use client';
import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import './site-entrance.css';

const EntranceContext=createContext({ready:true,recruitmentReady:true});
export const useEntrance=()=>useContext(EntranceContext);
const photos=['guitar','dance','classical','stage','collective'];
// Repeated frames are temporary until the curated collection arrives.
const frames=[...photos,...photos,'collective','guitar','classical','stage','dance'];
const frameTimes=[0,240,460,660,840,1000,1140,1260,1360,1450,1530,1600,1660,1710,1760];
const sessionKey='korus-entrance-v5';
let visited=false;

export function SiteEntrance({children}:{children:ReactNode}){
 const path=usePathname();
 const [phase,setPhase]=useState<'checking'|'playing'|'fading'|'opening'|'done'>('checking');
 const [recruitmentReady,setRecruitmentReady]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const finish=useRef<()=>void>(()=>{});
 const initialPath=useRef(path);
 const cover=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  let cancelled=false,deadline:ReturnType<typeof setTimeout>|undefined,end:ReturnType<typeof setTimeout>|undefined;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let seen=visited;try{seen=seen||sessionStorage.getItem(sessionKey)==='1'}catch{}
  const complete=()=>{if(cancelled)return;visited=true;try{sessionStorage.setItem(sessionKey,'1')}catch{}clearTimeout(deadline);clearTimeout(end);setPhase('done')};
  finish.current=complete;
  // A fresh document arriving on a deep link must not trigger an intro later.
  const released = () => !cover.current || getComputedStyle(cover.current).visibility === 'hidden';
  if(initialPath.current!=='/'||seen||reduced.matches||released()){complete();return}
  deadline=setTimeout(complete,700);
  Promise.all(photos.map(name=>new Promise<void>((resolve,reject)=>{
   const img=new Image();img.onload=()=>img.decode().then(resolve,reject);img.onerror=reject;img.src=`/images/entrance/${name}.webp`;
  }))).then(()=>{
   if(cancelled)return;
   if(released()){complete();return}
   clearTimeout(deadline);
   // The readiness deadline may already have released the page.
   setPhase(previous=>previous==='checking'?'playing':previous);
   // Recovery deadline only; normal completion follows animation events.
   end=setTimeout(complete,8000);
  }).catch(complete);
  reduced.addEventListener('change',complete);
  return()=>{cancelled=true;clearTimeout(deadline);clearTimeout(end);reduced.removeEventListener('change',complete)};
 },[]);
 useEffect(()=>{if(path!==initialPath.current)finish.current()},[path]);
 const active=phase==='playing'||phase==='fading'||phase==='opening';
 useLayoutEffect(()=>{
  if(!active)return;
  const el=dialog.current;if(!el)return;
  const previous=document.documentElement.style.overflow;
  const focus=document.activeElement instanceof HTMLElement?document.activeElement:null;
  document.documentElement.style.overflow='hidden';
  try{el.showModal()}catch{finish.current()}
  return()=>{el.close();document.documentElement.style.overflow=previous;if(focus?.isConnected)focus.focus({preventScroll:true})};
 },[active]);
 useEffect(()=>{
  if(phase!=='done')return;
  const timer=setTimeout(()=>setRecruitmentReady(true),initialPath.current==='/'?1000:0);
  return()=>clearTimeout(timer);
 },[phase]);
 return <EntranceContext.Provider value={{ready:phase==='done',recruitmentReady}}>
  {path==='/'&&phase==='checking'&&<>
   {/* Server-rendered cover: never expose the homepage while JS/images initialize. */}
   <div ref={cover} className="entrance-first-frame" aria-hidden="true" style={{position:'fixed',inset:0,background:'#080808',zIndex:2147483647}}/>
   <noscript><style>{'.entrance-first-frame{display:none!important}'}</style></noscript>
  </>}
  {children}
  {active&&<dialog ref={dialog} className="site-entrance" data-phase={phase} aria-label="KORUS introduction" onCancel={e=>{e.preventDefault();finish.current()}}>
   <div className="entrance-curtain entrance-curtain-top" aria-hidden="true"/><div className="entrance-curtain entrance-curtain-bottom" aria-hidden="true" onAnimationEnd={()=>finish.current()}/>
   <div className="entrance-collage" aria-hidden="true" onAnimationEnd={e=>{if(e.target===e.currentTarget&&e.animationName==='collage-fade')setPhase('opening')}}>
    <div className="entrance-caption">KORUS / SOUND & MOVEMENT</div>
    <div className="entrance-stack">{frames.map((name,i)=><img key={`${name}-${i}`} src={`/images/entrance/${name}.webp`} alt="" width="900" height="600" onAnimationEnd={()=>{if(i===frames.length-1)setPhase(p=>p==='playing'?'fading':p)}} style={{'--delay':frameTimes[i]+'ms','--angle':[-5,4,-3,5,-1][i%5]+'deg','--offset':[-3,3,-2,2,0][i%5]+'%'} as CSSProperties}/>)}</div>
    <div className="entrance-edition">SOUND. MOVEMENT. KORUS.</div>
   </div>
   <button className="entrance-skip" autoFocus onClick={()=>finish.current()}>Skip intro <span aria-hidden="true">↗</span></button>
  </dialog>}
 </EntranceContext.Provider>;
}
