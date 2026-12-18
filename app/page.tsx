import {DiscShowcase} from '@/components/disc-showcase';
import {profiles} from '@/lib/crew-profiles';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {getDirectory} from '@/lib/archive';
import {displayDate} from '@/lib/archive-types';
export const dynamic='force-dynamic';
export const metadata={title:'KORUS · Music, dance & the collective'};
export default async function Home(){
 const [events,book]=await Promise.all([getDirectory('events',{}),profiles()]);
 return <div className="pub-home">
 <DiscShowcase crews={book.rows}/>
 <section className="pub-collective"><div className="pub-collective-photo"><img src="/images/korus/community.webp" alt="KORUS members sharing an energetic dance moment" loading="lazy"/><span>MORE THAN THE PERFORMANCE.</span></div><div className="pub-collective-copy"><p className="pub-kicker">01 / THE COLLECTIVE</p><h2>Different talents.<br/><em>One KORUS.</em></h2><p>The artists on stage. The crews moving as one. The people making it all happen. Meet the collective behind the moments.</p><nav aria-label="Meet our panels">{[['Music','music','Sound & expression'],['Dance','dance','Rhythm & movement'],['Public Relations','pr','People & possibility']].map(([name,key,note])=><Link prefetch={false} href={'/members?department='+key} key={key}><span><strong>{name}</strong><small>{note}</small></span><ArrowUpRight/></Link>)}</nav></div></section>
 <section className="pub-section" id="latest-events"><div className="pub-section-head"><div><p className="pub-kicker">02 / THE GATHERINGS</p><h2>Every stage.<br/><em>A story.</em></h2></div><Link prefetch={false} className="pub-text-link" href="/events">All events <ArrowUpRight size={18}/></Link></div><div className="pub-events"><Link prefetch={false} href="/events" className="pub-event-photo"><img src="/images/korus/stage.webp" loading="lazy" alt="A KORUS dance performance at a society ceremony"/><span>EXPLORE THE EVENT ARCHIVE <ArrowUpRight/></span></Link><div>{events.rows.length?events.rows.slice(0,4).map((e,i)=><Link prefetch={false} className="pub-event-row" key={e.id} href={'/events/'+e.id}><span>{String(i+1).padStart(2,'0')}</span><div><small>{displayDate(e.date)}</small><h3>{e.name}</h3><p>{e.detail}</p></div><ArrowUpRight/></Link>):<div className="pub-empty"><h3>{events.available?'Our next stories are on their way.':'Events are temporarily unavailable.'}</h3><p>{events.available?'Published events will be collected here.':'Please try again shortly.'}</p></div>}</div></div></section>
 </div>
}
