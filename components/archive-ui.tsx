import Link from 'next/link';
import {AudioLines, CalendarDays, ChevronLeft, ChevronRight, Disc3, Layers3, MicVocal, Search, Sparkles, UsersRound, type LucideIcon} from 'lucide-react';
import {pageSize, sections, type Query, type Section} from '@/lib/archive-types';

export const sectionIcons:Record<Section,LucideIcon>={music:MicVocal,dance:Sparkles,events:CalendarDays,performers:UsersRound,crews:Layers3,songs:Disc3};
export function ArchiveIntro({section}:{section:Section}) {
  const item=sections[section], Icon=sectionIcons[section];
  return <header className={'ar-hero ar-hero-'+item.image+' ar-section-'+section}>
    <div className="ar-hero-text"><span className="ar-kicker"><Icon size={16}/> Performance archive</span><h1>{item.title}</h1><p>{item.description}</p></div>
  </header>;
}
export function ArchiveEmpty({title,details,icon:Icon=AudioLines}:{title:string;details:string;icon?:LucideIcon}) {
  return <div className="ar-empty"><span className="ar-icon"><Icon size={26}/></span><h3>{title}</h3><p>{details}</p></div>;
}
export function Pager({path,page,total,query={}}:{path:string;page:number;total:number;query?:Query}) {
  const pages=Math.max(1,Math.ceil(total/pageSize));
  if(pages===1 && page===1) return null;
  const url=(p:number)=>{
    const params=new URLSearchParams();
    for(const [key,value] of Object.entries(query)) if(typeof value==='string' && key!=='page' && value) params.set(key,value);
    if(p>1) params.set('page',String(p));
    return path+(params.size?'?'+params:'');
  };
  return <nav className="ar-pager" aria-label="Results pagination">
    {page>1?<Link prefetch={false} href={url(Math.min(pages,page-1))}><ChevronLeft size={16}/>Previous</Link>:<span/>}
    <span>Page {page} of {pages}</span>
    {page<pages?<Link prefetch={false} href={url(page+1)}>Next<ChevronRight size={16}/></Link>:<span/>}
  </nav>;
}
export function DirectorySearch({section,q,department}:{section:Section;q:string;department?:'music'|'dance'}) {
  return <form action={'/'+section} className="ar-search">{department&&<input type="hidden" name="department" value={department}/>}<Search aria-hidden="true" size={16}/><input aria-label={'Search '+sections[section].title.toLowerCase()} type="search" name="q" defaultValue={q} placeholder="Search by name…" maxLength={120}/><button>Search</button>{q&&<Link prefetch={false} href={'/'+section+(department?'?department='+department:'')}>Clear</Link>}</form>;
}
