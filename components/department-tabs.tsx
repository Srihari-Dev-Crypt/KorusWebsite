'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';

export function DepartmentTabs({department,kind,q=''}:{department:'music'|'dance';kind:'songs'|'performances';q?:string}){
 const [selected,setSelected]=useState(department);
 useEffect(()=>setSelected(department),[department]);
 return <nav className="pub-department-nav motion-tabs" data-selected={selected} aria-label={kind==='songs'?'Song departments':'Performance departments'}>
  <span className="department-indicator" aria-hidden="true"/>
  {(['music','dance'] as const).map(d=><Link prefetch={false} key={d} href={kind==='songs'?'/songs?'+new URLSearchParams({department:d,...(q?{q}:{})}):'/'+d} aria-current={department===d?'page':undefined} onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)setSelected(d)}}>{d==='music'?'Music':'Dance'}</Link>)}
 </nav>;
}
