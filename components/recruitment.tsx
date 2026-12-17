'use client';
import {useEntrance} from './site-entrance';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {RecruitmentPass} from './recruitment-pass';
type Announcement={headline:string;body:string;announcement_version:number};
const dismissed=new Set<number>();
const key=(v:number)=>`korus-recruitment-2026-open-dismissed-${v}`;
export function Recruitment(){
 const {recruitmentReady}=useEntrance();
 const path=usePathname(),dialog=useRef<HTMLDialogElement>(null),current=useRef<Announcement|null>(null);
 const [announcement,setAnnouncement]=useState<Announcement|null>(null);
 const eligible=!/^\/(login|auth|admin|unauthorized|practice|recruitment)(\/|$)/.test(path);
 const restore=useRef<HTMLElement|null>(null);
 const unlock=useRef<(()=>void)|null>(null);
 function close(){
  if(!dialog.current?.open)return;
  if(current.current){dismissed.add(current.current.announcement_version);try{localStorage.setItem(key(current.current.announcement_version),'1')}catch{}}
  dialog.current.close();unlock.current?.();unlock.current=null;
  if(restore.current?.isConnected)restore.current.focus();
 }
 function open(){
  if(!current.current||!dialog.current||dialog.current.open||document.querySelector('dialog[open]'))return;
  restore.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const previous=document.documentElement.style.overflow;
  document.documentElement.style.overflow='hidden';unlock.current=()=>{document.documentElement.style.overflow=previous};
  dialog.current.showModal();
 }
 useEffect(()=>{
  if(!eligible||!recruitmentReady)return;
  let alive=true,lastVersion:number|undefined,request=0;const controller=new AbortController();
  async function refresh(){const sequence=++request;try{
   const res=await fetch('/api/recruitment',{cache:'no-store',signal:controller.signal});if(!res.ok)return;
   const {announcement:data}=await res.json();if(!alive||sequence!==request)return;
   current.current=data;setAnnouncement(data);
   window.dispatchEvent(new CustomEvent('korus:recruitment-state',{detail:!!data}));
   if(!data){dialog.current?.close();unlock.current?.();unlock.current=null;return}
   if(lastVersion!==data.announcement_version){lastVersion=data.announcement_version;let seen=dismissed.has(data.announcement_version);try{seen=seen||localStorage.getItem(key(data.announcement_version))==='1'}catch{}
    if(!seen)requestAnimationFrame(()=>{if(alive)open()});}
  }catch{/* Announcement failures must never block browsing. */}}
  const visible=()=>{if(document.visibilityState==='visible')void refresh()};
  const manual=()=>open();const storage=(e:StorageEvent)=>{if(current.current&&e.key===key(current.current.announcement_version)&&e.newValue)close()};
  void refresh();const timer=setInterval(()=>{if(document.visibilityState==='visible')void refresh()},30000);
  window.addEventListener('korus:archive-change',refresh);window.addEventListener('korus:recruitment-open',manual);window.addEventListener('korus:modal-opening',close);window.addEventListener('storage',storage);document.addEventListener('visibilitychange',visible);
  return()=>{alive=false;controller.abort();clearInterval(timer);dialog.current?.close();unlock.current?.();unlock.current=null;window.dispatchEvent(new CustomEvent('korus:recruitment-state',{detail:false}));window.removeEventListener('korus:archive-change',refresh);window.removeEventListener('korus:recruitment-open',manual);window.removeEventListener('korus:modal-opening',close);window.removeEventListener('storage',storage);document.removeEventListener('visibilitychange',visible)};
 },[eligible,recruitmentReady]);
 if(!eligible)return null;
 return <dialog ref={dialog} className="recruitment-dialog" aria-labelledby="recruitment-heading" onCancel={e=>{e.preventDefault();close()}}>{announcement&&<RecruitmentPass headline={announcement.headline} body={announcement.body} onClose={close}/>}</dialog>;
}

