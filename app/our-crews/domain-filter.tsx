'use client'

import {Children, useState, type ReactNode} from 'react'
import {PrBadge} from '@/components/pr-badge'

export function DomainFilter({domains,children}:{domains:string[],children:ReactNode}){
  const [selected,setSelected]=useState(0)
  return <>
    {domains.length>0 && <div role="group" aria-label="Public Relations domains" className="mb-6 flex flex-wrap gap-2">
      {['All',...domains].map((label,i)=>
        <button key={i} type="button" aria-pressed={selected===i} onClick={()=>setSelected(i)}
          className="cursor-pointer rounded-full border border-white/25 px-4 py-2 text-sm hover:border-white aria-pressed:bg-[var(--accent)] aria-pressed:text-black">
          {i>0 && <PrBadge name={label}/>} {label}
        </button>)}
    </div>}
    <div className="crew-cards">{selected?Children.toArray(children)[selected-1]:children}</div>
  </>
}
