'use client'
import { useEffect,useState } from 'react'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {AudioLines,LayoutGrid,ChartNoAxesColumnIncreasing,MicVocal,Drama,UsersRound,CalendarDays,Disc3,Users,Sun,Moon,Menu,X,PanelLeftClose,PanelLeftOpen,LockKeyhole,ChevronRight,House} from 'lucide-react'
import {ArchiveSearch} from './search'
import {ArchiveSync} from './archive-sync'
import {PublicShell} from './public-shell'
const groups=[{label:'Workspace',items:[['Overview','/',LayoutGrid],['Analytics','/analytics',ChartNoAxesColumnIncreasing]]},{label:'Archive',items:[['Music performances','/music',MicVocal],['Dance performances','/dance',Drama],['Members','/members',UsersRound],['Performers','/performers',UsersRound],['Events','/events',CalendarDays],['Dance crews','/crews',Users],['Song archive','/songs',Disc3]]}] as const
export function Shell({children}:{children:React.ReactNode}){
 const path=usePathname(); return path.startsWith('/admin')?<LegacyShell>{children}</LegacyShell>:<PublicShell>{children}</PublicShell>
}
function LegacyShell({children}:{children:React.ReactNode}){
 const path=usePathname(),[mobile,setMobile]=useState(false),[compact,setCompact]=useState(false),[light,setLight]=useState(false)
 useEffect(()=>{let l=false;try{l=localStorage.getItem('korus-editorial-theme')==='light'}catch{}setLight(l);document.documentElement.dataset.theme=l?'light':'dark'},[])
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setMobile(false)};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[])
 function theme(){const l=!light;setLight(l);document.documentElement.dataset.theme=l?'light':'dark';try{localStorage.setItem('korus-editorial-theme',l?'light':'dark')}catch{}}
 const current=groups.flatMap(g=>[...g.items]).find(([,url])=>url==='/'?path==='/':path.startsWith(url))?.[0]|| (path.startsWith('/admin')?'Administration':path.startsWith('/login')?'Sign in':'Archive')
 return <div className={'shell '+(compact?'compact ':'')+(mobile?'mobile-open':'')}><a className="skip" href="#main">Skip to content</a>{mobile&&<button aria-label="Close navigation" className="scrim" onClick={()=>setMobile(false)}/>}<aside className="sidebar"><Link className="brand" href="/" onClick={()=>setMobile(false)}><span className="brandmark"><img src="/images/korus-logo.png" alt="KORUS" width={39} height={41} style={{borderRadius:8,objectFit:"cover"}}/></span><span className="brand-words"><strong>KORUS</strong><small>Performance archive</small></span></Link><button aria-label="Close navigation" className="mobile-close iconbtn" onClick={()=>setMobile(false)}><X/></button><nav>{groups.map(g=><div className="nav-group" key={g.label}><div className="nav-label">{g.label}</div>{g.items.map(([name,url,Icon])=>{const active=url==='/'?path===url:path.startsWith(url);return <Link key={url} title={name} aria-current={active?'page':undefined} className={'nav-item '+(active?'active':'')} href={url} onClick={()=>setMobile(false)}><Icon size={18}/><span>{name}</span></Link>})}</div>)}</nav><div className="sidebar-lower"><Link title="Administrator access" className="nav-item" href="/admin" onClick={()=>setMobile(false)}><LockKeyhole size={17}/><span>Admin access</span></Link><div className="sync-area"><ArchiveSync/></div></div></aside><div className="main-shell"><header className="topbar"><div className="crumb"><button className="iconbtn desktop-toggle" title="Toggle sidebar" aria-label="Toggle sidebar" onClick={()=>setCompact(!compact)}>{compact?<PanelLeftOpen/>:<PanelLeftClose/>}</button><button className="iconbtn mobile-toggle" aria-label="Open navigation" onClick={()=>setMobile(true)}><Menu/></button><span className="crumb-sep"/><Link href="/" aria-label="Archive home"><House size={15}/></Link><ChevronRight size={12}/><span>{current}</span></div><div className="top-actions"><ArchiveSearch/><button onClick={theme} title="Switch theme" aria-label="Switch theme" className="iconbtn theme">{light?<Moon size={18}/>:<Sun size={18}/>}</button></div></header><main id="main" className="main-content">{children}</main><footer className="site-footer"><span>KORUS</span> The Performance Archive</footer></div></div>
}




