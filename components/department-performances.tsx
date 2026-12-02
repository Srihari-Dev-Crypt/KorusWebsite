import Link from 'next/link';
import {createClient} from '@/lib/supabase/server';
import {configured} from '@/lib/supabase/config';
import type {HistoryRow} from '@/lib/archive-types';
import {PerformanceLineup} from './performance-lineup';
import {ArchiveEmpty,ArchiveIntro,DirectorySearch} from './archive-ui';

export async function DepartmentPerformances({department,q}:{department:'music'|'dance';q:string}){
 const result=configured?await (await createClient()).from('archive_history').select('*',{count:'exact'}).eq('department',department).order('event_name').order('title').limit(500):null;
 const all=(result?.data||[]) as HistoryRow[];
 const needle=q.toLocaleLowerCase();
 const rows=needle?all.filter(r=>[r.title,r.event_name,r.crew?.name,...r.songs.map(s=>s.name),...r.participants.flatMap(p=>[p.name,p.crew_label])].filter(Boolean).some(s=>s!.toLocaleLowerCase().includes(needle))):all;
 return <div className="ar-page"><ArchiveIntro section={department}/><nav className="pub-department-nav" aria-label="Performance departments"><Link href="/music" aria-current={department==='music'?'page':undefined}>Music</Link><Link href="/dance" aria-current={department==='dance'?'page':undefined}>Dance</Link></nav>
 <div className="ar-panel-head"><span>{rows.length} performances</span><DirectorySearch section={department} q={q}/></div>
 {result?.error||!configured?<ArchiveEmpty title="Archive connection unavailable" details="Please try again shortly."/>:rows.length?<PerformanceLineup rows={rows}/>:<ArchiveEmpty title={q?'No matching performances':'No published performances yet'} details={q?'Search by event, crew, performer or song.':'Published performances will appear here.'}/>}
 {(result?.count||0)>500&&<Link href="/events">Browse the event archive for more performances →</Link>}
 </div>;
}
