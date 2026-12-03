'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useRef} from 'react';
import {ArrowUpRight,Menu,X} from 'lucide-react';
import {ArchiveSearch} from './search';
import {ArchiveSync} from './archive-sync';
import {PublicMotion} from './public-motion';
const links=[['Home','/'],['Performances','/performances'],['Events','/events'],['Members','/members']];
export function PublicShell({children}:{children:React.ReactNode}){
 const path=usePathname(),dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{dialog.current?.close()},[path]);
 const active=(url:string)=>url==='/'?path==='/':url==='/performances'?['/performances','/music','/dance'].some(p=>path.startsWith(p)):path.startsWith(url);
 const nav=()=>links.map(([title,url])=><Link key={url} href={url} aria-current={active(url)?'page':undefined} onClick={()=>dialog.current?.close()}>{title}</Link>);
 return <div className="public-site"><PublicMotion/><a className="skip" href="#main">Skip to content</a><header className="pub-header"><Link href="/" className="pub-brand" aria-label="KORUS home"><img src="/images/korus-logo.png" width="42" height="42" alt=""/><strong>KORUS<span>MUSIC & DANCE SOCIETY</span></strong></Link><nav className="pub-nav" aria-label="Main navigation">{nav()}</nav><div className="pub-actions"><ArchiveSearch/><Link className="pub-signin" href="/login">Sign in <ArrowUpRight size={15}/></Link><button className="pub-menu" aria-label="Open menu" onClick={()=>dialog.current?.showModal()}><Menu size={22}/></button></div></header><dialog className="pub-menu-dialog" ref={dialog} aria-label="Navigation menu" onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}><div><button aria-label="Close menu" onClick={()=>dialog.current?.close()}><X/></button><p className="pub-kicker">KORUS / EXPLORE</p><nav>{nav()}<Link href="/login" onClick={()=>dialog.current?.close()}>Sign in</Link></nav></div></dialog><main className="pub-main" id="main">{children}</main><footer className="pub-footer"><div className="pub-footer-top"><div><p className="pub-kicker">THE MUSIC & DANCE SOCIETY · KIIT</p><Link href="/" className="pub-wordmark">KORUS</Link><p>Every artist. Every stage. Every moment.</p></div><nav aria-label="Footer navigation"><Link href="/performances">Performances</Link><Link href="/members">Members & crews</Link><Link href="/events">Events</Link><Link href="/performers">Performer archive</Link><Link href="/songs">Song archive</Link><Link href="/crews">Crew history</Link><Link href="/analytics">Archive insights</Link><Link href="/admin">Administrator access</Link></nav></div><div className="pub-footer-bottom"><span>KORUS · SOUND, MOVEMENT & EVERYTHING BETWEEN.</span><ArchiveSync/></div><p className="pub-credit">Made with ❤️ by KORUS PR.</p></footer></div>
}

