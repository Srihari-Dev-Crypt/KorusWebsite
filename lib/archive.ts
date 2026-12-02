import {cache} from 'react';
import {configured} from '@/lib/supabase/config';
import {createClient} from '@/lib/supabase/server';
import {pageOf, pageSize, uuidPattern, valueOf, type ArchiveRow, type Entity, type HistoryRow, type Query, type SearchResult, type Section, type Stats} from './archive-types';

const emptyStats: Stats = {performers:0, events:0, performances:0, music:0, dance:0, crews:0, songs:0, months:[], active_performers:[], active_crews:[], top_songs:[], role_distribution:[], event_participation:[]};
const db = cache(createClient);
const operators = {'performer':'performers','event':'events','crew':'crews','song':'songs','music':'music','dance':'dance'} as const;
export async function searchArchive(q: string, limit=12): Promise<SearchResult[]> {
  if (!configured || !q.trim()) return [];
  const client = await db();
  const {data,error} = await client.rpc('archive_search',{q:q.trim().slice(0,100),result_limit:limit});
  if (error) throw new Error('Search is temporarily unavailable.');
  return (data ?? []).flatMap((r:{id:string;kind:keyof typeof operators;label:string;detail:string}) => operators[r.kind] && uuidPattern.test(r.id) ? [{id:r.id, title:r.label, subtitle:r.detail || r.kind, href:'/'+operators[r.kind]+'/'+r.id, type:r.kind}] : []);
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value+'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().startsWith(value) ? value : null;
}
export function analyticsFilters(query: Query) {
  const year = valueOf(query,'year'), month = valueOf(query,'month');
  const yearFilter = /^\d{4}$/.test(year) && Number(year)>=1000 && Number(year)<=9998 ? Number(year) : null;
  const selectedMonth = /^(0?[1-9]|1[0-2])$/.test(month) ? Number(month) : null;
  const selectedYear=yearFilter || (selectedMonth?new Date().getUTCFullYear():null);
  const start = selectedYear ? new Date(Date.UTC(selectedYear,(selectedMonth || 1)-1,1)).toISOString().slice(0,10) : null;
  const end = selectedYear ? new Date(Date.UTC(selectedYear,selectedMonth || 12,0)).toISOString().slice(0,10) : null;
  const department = valueOf(query,'department');
  const id = (key:string) => uuidPattern.test(valueOf(query,key)) ? valueOf(query,key) : null;
  return {date_from:validDate(valueOf(query,'from'))||start,date_to:validDate(valueOf(query,'to'))||end,department_filter:department==='music'||department==='dance'?department:null,event_filter:id('event'),performer_filter:id('performer'),crew_filter:id('crew')};
}

export async function getStats(query:Query = {}) {
  if (!configured) return {...emptyStats,configured,available:false};
  const {data,error} = await (await db()).rpc('archive_stats', analyticsFilters(query));
  return {...emptyStats,...(data as Stats|null),configured,available:!error && !!data};
}

export const getOverview = cache(async () => {
  const [stats,recent] = await Promise.all([getStats(),configured ? (await db()).from('archive_history').select('id,title,department,event_name,date').order('date',{ascending:false,nullsFirst:false}).order('id').limit(6) : Promise.resolve({data:[],error:null})]);
  return {...stats,available:stats.available && !recent.error,recent:(recent.data ?? []).map(r=>({id:String(r.id),title:String(r.title),department:r.department as 'music'|'dance',eventName:String(r.event_name),date:r.date ? String(r.date) : null}))};
});

export async function getDirectory(section:Section, query:Query) {
  const page = pageOf(query), offset=(page-1)*pageSize;
  if (!configured) return {rows:[] as ArchiveRow[],count:0,available:false,page};
  const filter=valueOf(query,'q');
  const table=section==='songs'?'archive_song_departments':'archive_directory';
  const department=valueOf(query,'department')==='dance'?'dance':'music';
  let request=(await db()).from(table).select('id,section,name,date,detail',{count:'exact'}).eq('section',section);
  if(section==='songs')request=request.eq('department',department);
  if (filter) request=request.ilike('name','%'+filter.replace(/[\\%_]/g,'\\$&')+'%');
  const {data,count,error}=await request.order('date',{ascending:false,nullsFirst:false}).order('name').order('id').range(offset,offset+pageSize-1);
  if(error?.code==='PGRST103' && page>1) {
    let recount=(await db()).from(table).select('id',{count:'exact',head:true}).eq('section',section);
    if(section==='songs')recount=recount.eq('department',department);
    if(filter) recount=recount.ilike('name','%'+filter.replace(/[\\%_]/g,'\\$&')+'%');
    const result=await recount;
    return {rows:[] as ArchiveRow[],count:result.count??0,available:!result.error,page};
  }
  return {rows:(data??[]) as ArchiveRow[],count:count??0,available:!error,page};
}

export type Profile = {
  id:string; name:string; description:string|null; info:{label:string; value:string|null}[];
  music:number; dance:number; events:number; performers:number; first:string|null; latest:string|null;
  roles:string[]; crews:Entity[]; songs:Entity[]; artists:Entity[]; appearances:Entity[];
  members:(Entity&{joined_on:string;left_on:string|null})[]; departments:string[]; photo_path:string|null;
};
export async function getProfile(section:Section, id:string, page:number) {
  const blank={profile:null as Profile|null, history:[] as HistoryRow[], available:configured};
  if (!configured || !uuidPattern.test(id)) return blank;
  const {data,error}=await (await db()).rpc('archive_profile',{item_section:section,item_id:id,page_number:page});
  const profile = data?.profile as Profile | null;
  let photoUrl:string|null=null;
  if (profile?.photo_path && !error) {
    const result=await (await db()).storage.from('performer-photos').createSignedUrl(profile.photo_path,600);
    photoUrl=result.data?.signedUrl??null;
  }
  return {profile,history:(data?.history??[]) as HistoryRow[],available:!error,photoUrl};
}
