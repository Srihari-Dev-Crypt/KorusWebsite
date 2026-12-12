'use client';
import {useEntrance} from './site-entrance';
import {useEffect} from 'react';

/** Progressive enhancement: server-rendered content is always visible and usable. */
export function PublicMotion(){
 const {ready}=useEntrance();
 useEffect(()=>{
  if(!ready)return;
  const root=document.querySelector('.public-site');
  if(!root)return;
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const seen=new WeakSet<Element>();
  const animations=new Set<Animation>();
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(!entry.isIntersecting)continue;
    observer.unobserve(entry.target);
    if(preference.matches)continue;
    const siblings=Array.from(entry.target.parentElement?.children||[]);
    const delay=entry.target.matches('.pub-performance-card')?(siblings.indexOf(entry.target)%3)*65:0;
    const animation=entry.target.animate([{opacity:.3,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}],{duration:420,delay,easing:'cubic-bezier(.22,1,.36,1)'});
    animations.add(animation);animation.onfinish=()=>animations.delete(animation);
   }
  },{threshold:.08});
  const scan=()=>root.querySelectorAll('.pub-section-head,.pub-performance-card,.pub-collective-copy,.performance-event>header').forEach(el=>{
   if(!seen.has(el)){seen.add(el);observer.observe(el)}
  });
  scan();
  // Route content can stream in after the persistent shell mounts.
  const changes=new MutationObserver(scan);changes.observe(root,{childList:true,subtree:true});
  const cancel=()=>{if(preference.matches){animations.forEach(a=>a.cancel());animations.clear()}};
  preference.addEventListener('change',cancel);
  return()=>{observer.disconnect();changes.disconnect();preference.removeEventListener('change',cancel);animations.forEach(a=>a.cancel())};
 },[ready]);
 return null;
}
