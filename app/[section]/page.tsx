import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ChevronRight} from 'lucide-react';
import {getDirectory} from '@/lib/archive';
import {displayDate,isSection,sections,valueOf,type Query} from '@/lib/archive-types';
import {ArchiveEmpty,ArchiveIntro,DirectorySearch,Pager,sectionIcons} from '@/components/archive-ui';
import {Analytics} from '@/components/archive-analytics';
import '@/components/archive.css';
import {DepartmentPerformances} from '@/components/department-performances';

type Props={params:Promise<{section:string}>;searchParams:Promise<Query>};
export async function generateMetadata({params}:Props) {
  const {section}=await params;
  return {title:isSection(section)?sections[section].title:section==='analytics'?'Analytics':'Page not found'};
}
export default async function Directory({params,searchParams}:Props) {
  const [{section},query]=await Promise.all([params,searchParams]);
  if(section==='analytics') return <Analytics query={query}/>;
  if(!isSection(section)) notFound();
  if(section==='music'||section==='dance')return <DepartmentPerformances department={section} q={valueOf(query,'q')}/>;
  const department=valueOf(query,'department')==='dance'?'dance':'music';
  if(section==='songs')query.department=department;
  const {rows,count,available,page}=await getDirectory(section,query);
  const q=valueOf(query,'q'), Icon=sectionIcons[section];
  const returnQuery=new URLSearchParams(Object.entries(query).filter((entry):entry is [string,string]=>typeof entry[1]==='string')).toString();
  return <div className="ar-page"><ArchiveIntro section={section}/>
    {section==='songs'&&<nav className="pub-department-nav" aria-label="Song departments">{(['music','dance'] as const).map(d=><Link key={d} href={'/songs?'+new URLSearchParams({department:d,...(q?{q}:{})})} aria-current={department===d?'page':undefined}>{d==='music'?'Music':'Dance'}</Link>)}</nav>}
    <section className="ar-panel"><div className="ar-panel-head"><div><h2>{section==='songs'?(department==='music'?'Songs used in Music':'Songs used in Dance'):'Published records'}</h2><span className="ar-muted">{available?count.toLocaleString()+' '+(count===1?'record':'records'):'Archive connection unavailable'}</span></div><DirectorySearch section={section} q={q} department={section==='songs'?department:undefined}/></div>
    {rows.length?<ul className={'ar-records '+(['music','dance','events'].includes(section)?'visual-records':'')}>{rows.map(row=><li key={row.id}><Link href={'/'+section+'/'+row.id+(returnQuery?'?return='+encodeURIComponent(returnQuery):'')}><span className="ar-record-icon"><Icon size={20}/></span><div className="ar-record-name"><strong>{row.name}</strong><small>{row.detail||sections[section].singular}</small></div>{row.date&&<time dateTime={row.date}>{displayDate(row.date)}</time>}<ChevronRight size={17}/></Link></li>)}</ul>:
    <ArchiveEmpty icon={Icon} title={q?'No matching records':available?'No records on this page':'Archive awaiting connection'} details={q?'Try a shorter name or clear your search.':available?'Published records will appear here as the society adds them.':'This collection will be available when the archive database is connected.'}/>}
    <Pager page={page} path={'/'+section} total={count} query={query}/></section></div>;
}
