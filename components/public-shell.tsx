'use client';
import Link,{useLinkStatus} from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Menu,X,Search} from 'lucide-react';
import {ArchiveSearch} from './search';
import {ArchiveSync} from './archive-sync';
import {RandomLetterSwap} from './ui/random-letter-swap';
import {PublicMotion} from './public-motion';
import {SiteEntrance} from './site-entrance';
import {Recruitment} from './recruitment';
function NavigationPending(){
 const {pending}=useLinkStatus();
 return pending?<span className="navigation-pending" role="status">Loading…</span>:null;
}
const links=[['Home','/'],['Performances','/performances'],['Events','/events'],['Members','/members'],['Crews','/our-crews'],['Gallery','/gallery'],['About KSAC','/about-ksac'],['Book a Slot','/practice']];
export function PublicShell({children}:{children:React.ReactNode}){
 const path=usePathname(),dialog=useRef<HTMLDialogElement>(null),header=useRef<HTMLElement>(null);
 const [compact,setCompact]=useState(false),[menuOpen,setMenuOpen]=useState(false);
 const [recruiting,setRecruiting]=useState(false);
 useEffect(()=>{const change=(e:Event)=>setRecruiting(!!(e as CustomEvent).detail);window.addEventListener('korus:recruitment-state',change);return()=>window.removeEventListener('korus:recruitment-state',change)},[]);
 function openRecruitment(){closeMenu();requestAnimationFrame(()=>window.dispatchEvent(new Event('korus:recruitment-open')))}
 function closeMenu(){dialog.current?.close();setMenuOpen(false)}
 useEffect(()=>{dialog.current?.close();setMenuOpen(false)},[path]);
 useEffect(()=>{
  const update=()=>setCompact(previous=>previous?window.scrollY>24:window.scrollY>80);
  update();window.addEventListener('scroll',update,{passive:true});
  const desktop=matchMedia('(min-width: 1151px)');
  const resize=()=>{if(desktop.matches){dialog.current?.close();setMenuOpen(false)}};
  desktop.addEventListener('change',resize);
  return()=>{window.removeEventListener('scroll',update);desktop.removeEventListener('change',resize)};
 },[]);
 useEffect(()=>{if(!menuOpen)return;const before=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';return()=>{document.documentElement.style.overflow=before}},[menuOpen]);
 const active=(url:string)=>url==='/'?path==='/':url==='/performances'?['/performances','/music','/dance'].some(p=>path===p||path.startsWith(p+'/')):path===url||path.startsWith(url+'/');
 const nav=()=>links.map(([title,url],i)=><Link key={url} href={url==='/practice'?'/practice/login':url} aria-current={active(url)?'page':undefined} onClick={closeMenu}><small aria-hidden="true">0{i+1}</small><RandomLetterSwap label={title}/><NavigationPending/><ArrowUpRight className="nav-arrow" aria-hidden="true"/></Link>);
 return <SiteEntrance><div className="public-site"><PublicMotion/><Recruitment/><a className="skip" href="#main">Skip to content</a>
 <div className="pub-header-space"><header ref={header} className="pub-header" data-compact={compact}>
 <Link prefetch={false} href="/" className="pub-brand" aria-label="KORUS home"><img src="/images/korus-logo.png" width="42" height="42" alt=""/><strong>KORUS<span>MUSIC & DANCE SOCIETY</span></strong></Link>
 <nav className="pub-nav" aria-label="Main navigation">{nav()}</nav>
 <div className="pub-actions">{recruiting&&<button className="recruitment-entry desktop-recruitment" onClick={openRecruitment}>Recruitment <span aria-hidden="true">↗</span></button>}<ArchiveSearch onBeforeOpen={closeMenu}/><Link prefetch={false} className="pub-signin" href="/login">Sign in <ArrowUpRight size={15}/></Link><button className="pub-menu" aria-label="Open menu" aria-expanded={menuOpen} aria-controls="concert-menu" onClick={()=>{window.dispatchEvent(new Event("korus:modal-opening"));dialog.current?.showModal();setMenuOpen(true)}}>Menu <Menu size={20}/></button></div>
 </header></div>
 <dialog id="concert-menu" className="pub-menu-dialog" ref={dialog} aria-label="Navigation menu" onClose={()=>setMenuOpen(false)}>
 <div className="concert-menu-inner"><div className="concert-menu-top"><span className="pub-kicker">KORUS / EXPLORE</span><button autoFocus aria-label="Close menu" onClick={closeMenu}>Close <X size={22}/></button></div>
 <nav aria-label="Mobile navigation">{nav()}</nav>{recruiting&&<button className="recruitment-entry" onClick={openRecruitment}>Recruitment · Apply now <ArrowUpRight size={18}/></button>}
 <div className="concert-menu-bottom"><button onClick={()=>{closeMenu();header.current?.querySelector<HTMLButtonElement>('.search-trigger')?.click()}}><Search size={18}/> Search archive</button><Link prefetch={false} href="/login" onClick={closeMenu}>Sign in <ArrowUpRight size={18}/></Link></div><p className="concert-menu-caption">SOUND, MOVEMENT & EVERYTHING BETWEEN.</p></div>
 </dialog><main className="pub-main" id="main">{children}</main><footer className="pub-footer"><div className="pub-footer-top"><div><p className="pub-kicker">THE MUSIC & DANCE SOCIETY · KIIT</p><Link prefetch={false} href="/" className="pub-wordmark">KORUS</Link><p>Every artist. Every stage. Every moment.</p></div><nav aria-label="Footer navigation"><Link prefetch={false} href="/performances">Performances</Link><Link prefetch={false} href="/members">Members & crews</Link><Link prefetch={false} href="/events">Events</Link><Link prefetch={false} href="/performers">Performer archive</Link><Link prefetch={false} href="/gallery">Gallery</Link><Link href="/about-ksac">About KSAC</Link><Link prefetch={false} href="/songs">Song archive</Link><Link prefetch={false} href="/crews">Crew history</Link><Link prefetch={false} href="/analytics">Archive insights</Link><Link prefetch={false} href="/admin">Administrator access</Link><Link prefetch={false} href="/complaints">Raise a Complaint</Link></nav></div><div className="pub-footer-bottom"><span>KORUS · SOUND, MOVEMENT & EVERYTHING BETWEEN.</span><ArchiveSync/></div><p className="pub-credit">Made with ❤️ by KORUS PR.</p></footer></div></SiteEntrance>
}

