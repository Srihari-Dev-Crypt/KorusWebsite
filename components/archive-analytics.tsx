import Link from 'next/link';
import {ChartNoAxesCombined, SlidersHorizontal} from 'lucide-react';
import {analyticsFilters,getStats} from '@/lib/archive';
import {valueOf,type Entity,type Query} from '@/lib/archive-types';
import {configured} from '@/lib/supabase/config';
import {createClient} from '@/lib/supabase/server';
import {ArchiveCharts} from './archive-charts';
import {EntityFilter} from './archive-entity-filter';

export async function Analytics({query}:{query:Query}) {
  const filters=analyticsFilters(query);
  const invalid=Boolean(filters.date_from && filters.date_to && filters.date_from>filters.date_to);
  const stats=await getStats(query);
  const fields=[{name:'event',label:'Event',section:'events',id:filters.event_filter},{name:'performer',label:'Performer',section:'performers',id:filters.performer_filter},{name:'crew',label:'Crew',section:'crews',id:filters.crew_filter}];
  const selected=(await Promise.all(fields.map(async field=>{
    if(!configured||!field.id) return null;
    return (await (await createClient()).from('archive_directory').select('id,name').eq('section',field.section).eq('id',field.id).maybeSingle()).data as Entity|null;
  })));
  const active=Object.values(filters).some(Boolean);
  return <div className="ar-page"><header className="ar-hero ar-hero-events"><div className="ar-hero-text"><span className="ar-kicker"><ChartNoAxesCombined size={16}/> Archive insights</span><h1>Analytics</h1><p>Track activity across the society’s artists, events, and performances.</p></div></header>
    <details className="ar-panel ar-filters" open={active||undefined}><summary><SlidersHorizontal size={17}/> Filter analytics{active&&<span>Filters applied</span>}</summary>
    <form action="/analytics"><div className="ar-filter-grid"><label>Year<input name="year" type="number" min={1000} max={9998} placeholder="All years" defaultValue={valueOf(query,'year')}/></label>
    <label>Month<select name="month" defaultValue={valueOf(query,'month')}><option value="">All months</option>{Array.from({length:12},(_,i)=><option value={i+1} key={i}>{new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2020,i,1)))}</option>)}</select></label>
    <label>From<input type="date" name="from" defaultValue={valueOf(query,'from')}/></label><label>To<input type="date" name="to" defaultValue={valueOf(query,'to')}/></label>
    <label>Department<select name="department" defaultValue={filters.department_filter??''}><option value="">All departments</option><option value="music">Music</option><option value="dance">Dance</option></select></label>
    {fields.map((field,i)=><EntityFilter key={field.name+(selected[i]?.id??'')} {...field} initial={selected[i]}/>)}</div>
    <div className="ar-filter-footer"><small>Date ranges override year and month. Selecting a month alone uses the current year.</small><Link prefetch={false} href="/analytics">Reset</Link><button>Apply filters</button></div></form></details>
    {invalid?<p className="ar-notice" role="alert">The end date must be on or after the start date.</p>:<>
    {!stats.available&&<p className="ar-notice">Analytics will be available when the archive database is connected.</p>}
    <dl className="ar-metrics">{[['Performances',stats.performances],['Performers',stats.performers],['Events',stats.events],['Dance crews',stats.crews]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{stats.available?value:'—'}</dd></div>)}</dl>
    {stats.available?<ArchiveCharts stats={stats}/>:<div className="ar-panel ar-empty"><span className="ar-icon"><ChartNoAxesCombined/></span><h3>Awaiting archive data</h3><p>Performance trends and leaderboards are calculated from published records.</p></div>}</>}
  </div>;
}
