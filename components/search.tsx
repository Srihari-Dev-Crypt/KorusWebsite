"use client"
import Link from "next/link"
import {useEffect,useRef,useState} from "react"
import { Search, X, Layers3, SearchX } from "lucide-react"
type Result={id:string;title:string;subtitle:string;href:string;type:string}
export function ArchiveSearch({onBeforeOpen}:{onBeforeOpen?:()=>void}={}){
 const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null)
 const [revision,setRevision]=useState(0)
 useEffect(()=>{const change=()=>setRevision(v=>v+1);window.addEventListener("korus:archive-change",change);return()=>window.removeEventListener("korus:archive-change",change)},[])
 const [q,setQ]=useState(""),[items,setItems]=useState<Result[]>([]),[status,setStatus]=useState("idle")
 function open(){if(!dialog.current?.open){window.dispatchEvent(new Event('korus:modal-opening'));onBeforeOpen?.();dialog.current?.showModal();input.current?.focus()}}
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.key==="Escape" && dialog.current?.open && !e.isComposing){
    e.preventDefault()
    dialog.current.close()
   }
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();open()}
  }
  window.addEventListener("keydown",key)
  return()=>window.removeEventListener("keydown",key)
 },[])
 useEffect(()=>{const term=q.trim();if(term.length<2)return
 const controller=new AbortController();const id=setTimeout(async()=>{try{const res=await fetch("/api/search?q="+encodeURIComponent(term),{signal:controller.signal});if(!res.ok)throw Error();const data=await res.json();setItems(data.results);setStatus(data.available===false?"unavailable":"ready")}catch{if(!controller.signal.aborted)setStatus("unavailable")}},220)
 return()=>{clearTimeout(id);controller.abort()}},[q,revision])
 return <><button aria-label="Search archive" className="search-trigger" onClick={open}><Search size={16}/><span>Search archive...</span><kbd>Ctrl K</kbd></button><dialog aria-label="Search the archive" className="search-dialog" ref={dialog} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}} onClose={()=>{setQ("");setItems([]);setStatus("idle")}}><section><div className="search-input"><Search/><input aria-label="Search the archive" placeholder="Search the archive..." ref={input} value={q} onChange={e=>{setQ(e.target.value);setItems([]);setStatus("searching")}}/><button aria-label="Close search" onClick={()=>dialog.current?.close()}><X size={18}/></button></div><div className="search-results" aria-live="polite">{q.trim().length<2?<p>Enter at least two characters to find performers, events, crews, songs or roles.</p>:status==="searching"?<p>Searching…</p>:status==="unavailable"?<p>The archive database is unavailable.</p>:items.length?items.map(r=><Link prefetch={false} key={r.type+r.id} href={r.href} onClick={()=>dialog.current?.close()}><Layers3 size={18}/><span><b>{r.title}</b><small>{r.subtitle}</small></span></Link>):<p><SearchX size={20}/> No matches for “{q}”.</p>}</div></section></dialog></>
}

