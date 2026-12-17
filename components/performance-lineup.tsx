import Link from 'next/link';
import type {HistoryRow} from '@/lib/archive-types';

export function PerformanceCredits({row}:{row:HistoryRow}) {
 const groups=Map.groupBy(row.participants,p=>p.crew_label || row.crew?.name || 'Performers');
 return <div className="performance-credits">{Array.from(groups,([crew,people])=><div key={crew}><strong>{crew}</strong><ul>{people.map(p=><li key={p.id}><Link prefetch={false} href={'/performers/'+p.id}>{p.name}</Link>{(p.instrument||p.roles.length>0)&&<small> · {[...p.roles,p.instrument].filter(Boolean).join(' · ')}</small>}</li>)}</ul></div>)}</div>;
}

export function PerformanceLineup({rows}:{rows:HistoryRow[]}) {
 const events=Map.groupBy(rows,p=>p.event_id);
 return <div className="performance-events">{Array.from(events,([eventId,performances])=>{
  const groups=new Map<string,{department:string;people:Map<string,string>;sets:HistoryRow[]}>();
  for(const p of performances){
   const credits=Map.groupBy(p.participants,a=>a.crew_label||p.crew?.name||'Independent artists');
   for(const [crew,people] of credits){
    const key=p.department+' / '+crew;
    if(!groups.has(key))groups.set(key,{department:p.department,people:new Map(),sets:[]});
    const group=groups.get(key)!;group.sets.push(p);
    for(const person of people)group.people.set(person.id,person.name);
   }
  }
  return <section className="performance-event" key={eventId}><header><p className="pub-kicker">{performances.length} PERFORMANCES</p><h2><Link prefetch={false} href={'/events/'+eventId}>{performances[0].event_name}</Link></h2></header>
   <div className="performance-groups">{Array.from(groups,([key,group])=><details key={key} className="performance-group"><summary><span><small>{group.department}</small><strong>{key.slice(key.indexOf(' / ')+3)}</strong></span><span>{group.people.size} members · {group.sets.length} {group.sets.length===1?'performance':'performances'}</span></summary>
    <div className="performance-group-body"><h3>Crew members</h3><ul className="performance-member-list">{Array.from(group.people).sort((a,b)=>a[1].localeCompare(b[1])).map(([id,name])=><li key={id}><Link prefetch={false} href={'/performers/'+id}>{name}</Link></li>)}</ul>
     <h3>Performances & songs</h3><ul className="performance-set-list">{group.sets.map(p=><li key={p.id}><Link prefetch={false} href={'/'+p.department+'/'+p.id}>{p.title} ↗</Link>{p.notes&&<p>{p.notes}</p>}</li>)}</ul>
    </div></details>)}</div>
  </section>;
 })}</div>;
}
