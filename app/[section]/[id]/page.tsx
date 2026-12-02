import Link from 'next/link';
import {notFound} from 'next/navigation';
import {cache} from 'react';
import {ChevronLeft, Clock3, CalendarDays} from 'lucide-react';
import {getProfile} from '@/lib/archive';
import {displayDate,isSection,pageOf,sections,uuidPattern,type Entity,type Query,type Section} from '@/lib/archive-types';
import {ArchiveEmpty,Pager,sectionIcons} from '@/components/archive-ui';
import '@/components/archive.css';

type Props={params:Promise<{section:string;id:string}>;searchParams:Promise<Query>};
const cachedProfile=cache(getProfile);
export async function generateMetadata({params,searchParams}:Props) {
  const [{section,id},query]=await Promise.all([params,searchParams]);
  if(!isSection(section)||!uuidPattern.test(id)) return {title:'Record not found'};
  const {profile}=await cachedProfile(section,id,pageOf(query));
  return {title:profile?.name||sections[section].singular};
}
function Relations({title,records,section}:{title:string;records:Entity[];section:Section}) {
  if(!records.length) return null;
  return <section className="ar-panel ar-detail-block"><h2>{title}</h2><div className="ar-tags">{records.map(r=><Link key={r.id} href={'/'+section+'/'+r.id}>{r.name}</Link>)}</div></section>;
}

export default async function Detail({params,searchParams}:Props) {
  const [{section,id},query]=await Promise.all([params,searchParams]);
  if(!isSection(section)||!uuidPattern.test(id)) notFound();
  const page=pageOf(query), result=await cachedProfile(section,id,page), {profile,history,available}=result;
  if(!available) return <div className="ar-page"><ArchiveEmpty title="Archive connection unavailable" details="This record can be retrieved when the archive database is connected."/></div>;
  if(!profile) notFound();
  const Icon=sectionIcons[section], total=profile.music+profile.dance;
  const showStats=section!=='music'&&section!=='dance';
  const currentDay=new Date().toISOString().slice(0,10);
  const members=profile.members.filter(m=>m.joined_on<=currentDay&&(!m.left_on||m.left_on>=currentDay));
  const former=profile.members.filter(m=>m.left_on&&m.left_on<currentDay);
  const upcoming=profile.members.filter(m=>m.joined_on>currentDay);
  return <article className="ar-page">
    <Link href={'/'+section+(typeof query.return==='string'?'?'+new URLSearchParams(query.return).toString():'')} className="ar-back"><ChevronLeft size={16}/>{sections[section].title}</Link>
    <header className="ar-profile"><div className="ar-profile-avatar">{'photoUrl' in result&&result.photoUrl?<img src={result.photoUrl} alt=""/>:<Icon size={30}/>}</div>
      <div><span className="ar-kicker">{sections[section].singular}</span><h1>{profile.name}</h1>{profile.description&&<p>{profile.description}</p>}
      <small className="ar-id">Record ID · {profile.id}</small></div></header>
    {(profile.info.some(i=>i.value)||profile.roles.length>0||profile.departments.length>0)&&<dl className="ar-info ar-panel">
      {profile.departments.length>0&&<div><dt>Departments</dt><dd>{profile.departments.join(' · ')}</dd></div>}
      {profile.roles.length>0&&<div><dt>Music roles</dt><dd>{profile.roles.join(' · ')}</dd></div>}
      {profile.info.filter(i=>i.value).map(i=><div key={i.label}><dt>{i.label}</dt><dd>{i.value}</dd></div>)}</dl>}
    {showStats&&<dl className="ar-metrics">{[['Performances',total],['Music',profile.music],['Dance',profile.dance],[section==='events'?'Performers':'Unique events',section==='events'?profile.performers:profile.events]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
    {section==='crews'&&<section className="ar-panel ar-detail-block"><h2>Crew membership</h2>
      {[['Current members',members],['Former members',former],['Upcoming members',upcoming]].map(([title,group])=>{
        const list=group as typeof members;
        if(!list.length && title!=='Current members') return null;
        return <div className="ar-member-group" key={String(title)}><h3>{String(title)}</h3>{list.length?<ul>{list.map(m=><li key={m.id+m.joined_on}><Link href={'/performers/'+m.id}>{m.name}</Link><small>{displayDate(m.joined_on)} – {m.left_on?displayDate(m.left_on):'present'}</small></li>)}</ul>:<p>No current members recorded.</p>}</div>;
      })}</section>}
    <section className="ar-panel"><div className="ar-panel-head"><div><h2>{showStats?'Performance history':'Performance credits'}</h2>{showStats&&profile.first&&<span className="ar-muted"><Clock3 size={13}/> {displayDate(profile.first)} – {displayDate(profile.latest)}</span>}</div></div>
    {history.length?<ol className="ar-history">{history.map(h=><li key={h.id}><div className="ar-history-title"><span className={'ar-badge '+h.department}>{h.department}</span>
      <h3><Link href={'/'+h.department+'/'+h.id}>{h.title}</Link></h3></div>
      <p className="ar-event-line"><CalendarDays size={15}/><Link href={'/events/'+h.event_id}>{h.event_name}</Link><span>·</span>{displayDate(h.date)}</p>
      {h.crew&&<div className="ar-credit"><strong>Crew</strong><Link href={'/crews/'+h.crew.id}>{h.crew.name}</Link></div>}
      {h.songs.length>0&&<div className="ar-credit"><strong>Songs</strong><div className="ar-inline">{h.songs.map(s=><Link href={'/songs/'+s.id} key={s.id}>{s.name}</Link>)}</div></div>}
      {h.participants.length>0&&<div className="ar-credit"><strong>Performers</strong><div className="ar-inline">{h.participants.map(a=><span key={a.id}><Link href={'/performers/'+a.id}>{a.name}</Link>{(a.roles.length>0||a.instrument)&&<small> ({[...a.roles,a.instrument].filter(Boolean).join(' · ')})</small>}</span>)}</div></div>}
      </li>)}</ol>:<ArchiveEmpty title="No performances on this page" details="Published appearances linked to this record appear here."/>}
    <Pager path={'/'+section+'/'+id} page={page} total={total}/></section>
    {section!=='crews'&&<Relations title="Associated crews" records={profile.crews} section="crews"/>}
    {section==='crews'&&<><Relations title="Events" records={profile.appearances} section="events"/><Relations title="Songs used" records={profile.songs} section="songs"/></>}
    {section==='events'&&<Relations title="Participating artists" records={profile.artists} section="performers"/>}
  </article>;
}
