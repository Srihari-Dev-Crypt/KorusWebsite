'use client';
import {useEntrance} from './site-entrance';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

/** Progressive enhancement: server-rendered content is always visible and usable. */
export function PublicMotion(){
 const {ready}=useEntrance();
 const path=usePathname();
 useEffect(()=>{
  if(!ready)return;
  const media=matchMedia('(prefers-reduced-motion: no-preference)');
  let stop: (()=>void)|undefined;
  let generation=0;
  async function setup(){
   const current=++generation;
   stop?.();
   stop=undefined;
   if(!media.matches)return;
   const [{gsap},{ScrollTrigger}]=await Promise.all([import('gsap'),import('gsap/ScrollTrigger')]);
   if(current!==generation)return;
   gsap.registerPlugin(ScrollTrigger);
   const active=new Map<Element,ReturnType<typeof gsap.context>>();
   const root=document.querySelector('.public-site main');
   if(!root)return;
   function sync(){
    for(const [el,ctx] of active){
     if(!el.isConnected){ctx.revert();active.delete(el)}
    }
    root?.querySelectorAll('.pub-collective-photo,.pub-event-photo,.ar-hero,.ksac-photo,.member-cover,.photo-index header img').forEach(el=>{
     if(active.has(el))return;
     const framed=el.matches('.pub-collective-photo,.pub-event-photo,.ar-hero,.ksac-photo');
     const property=framed?'--photo-shift':'yPercent';
     const range=framed?6:4;
     active.set(el,gsap.context(()=>{
      gsap.fromTo(el,{[property]:framed?'-6%':-range},{
       [property]:framed?'6%':range,ease:'none',
       scrollTrigger:{trigger:framed?el:el.parentElement!,start:'top bottom',end:'bottom top',scrub:true}
      });
     }));
    });
   }
   const observer=new MutationObserver(sync);
   observer.observe(root,{childList:true,subtree:true});
   sync();
   stop=()=>{observer.disconnect();active.forEach(ctx=>ctx.revert());active.clear()};
  }
  const update=()=>{void setup().catch(()=>{ /* Keep static images if the animation chunk is unavailable. */ })};
  update();
  media.addEventListener('change',update);
  return()=>{generation++;media.removeEventListener('change',update);stop?.()};
 },[ready,path]);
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
