import Link from 'next/link';
import {createClient} from '@/lib/supabase/server';
import {configured} from '@/lib/supabase/config';
import '@/components/archive.css';

export const metadata={title:'Members'};
type Member={id:string;name:string;crew:string;role:string;roll_number:string|null};
type Directory={rows:Member[];total:number;crews:{name:string;count:number}[];can_view_rolls:boolean};

export default async function Members({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const params=await searchParams;
 const value=(key:string)=>typeof params[key]==='string'?params[key] as string:'';
 const department=['music','dance','pr'].includes(value('department'))?value('department'):'music';
 const crew=value('crew').slice(0,180), search=value('q').slice(0,100);
 const page=Math.min(100000,Math.max(1,Number.parseInt(value('page'))||1));
 const result=configured?await (await createClient()).rpc('browse_members',{selected_department:department,selected_crew:crew,search_term:search,page_number:page}):{data:null,error:null};
 const data=result.data as Directory|null;
 const rows=data?.rows||[], total=data?.total||0;
 const href=(changes:Record<string,string>)=>'/members?'+new URLSearchParams({department,crew,q:search,...changes});
 return <section className="members-page">
  <header className="members-heading"><p className="eyebrow">Meet KORUS</p><h1>THE COLLECTIVE<span>.</span></h1><p>Meet our members, explore their crews and domains, or search for someone you know.</p><img className="member-cover" src="/images/korus/collective.webp" alt="KORUS members gathered together"/></header>
  <nav className="member-tabs" aria-label="Member panels">{['music','dance','pr'].map(d=><Link key={d} href={'/members?department='+d} aria-current={department===d?'page':undefined}>{d==='pr'?'Public relations':d}</Link>)}</nav>
  {!!data?.crews.length&&<nav className="crew-filters" aria-label={department==='pr'?'Filter by domain':'Filter by crew'}><Link href={href({crew:'',page:'1',q:''})} aria-current={!crew?'page':undefined}>{department==='pr'?'All domains':'All crews'}</Link>{data.crews.map(c=><Link key={c.name} href={href({crew:c.name,page:'1',q:''})} aria-current={crew===c.name?'page':undefined}>{c.name}<span>{c.count}</span></Link>)}</nav>}
  <form className="member-search" action="/members"><input name="department" type="hidden" value={department}/><input name="crew" type="hidden" value={crew}/><input aria-label="Search members by name" name="q" defaultValue={search} key={search} placeholder="Search by name"/><button>Search</button>{search&&<Link href={href({q:'',page:'1'})}>Clear search</Link>}</form>
  <div className="member-results"><h2>{crew||(department==='pr'?'Public relations':department==='music'?'Music members':'Dance members')}</h2><span>{total} {total===1?'member':'members'}{search?' matching your search':''}</span></div>
  {!data?.can_view_rolls&&<p className="member-privacy">Names and {department==='pr'?'roles':'crews'} are open to everyone. <Link href="/login">Sign in</Link> to view roll numbers.</p>}
  <div className="member-table"><table><caption className="sr-only">{crew||department} member directory</caption><thead><tr><th scope="col">Name</th><th scope="col">{department==='pr'?'Role':'Crew'}</th>{data?.can_view_rolls&&<th scope="col">Roll number</th>}</tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.name}</td><td>{(department==='pr'?r.role:r.crew).split(', ').filter(Boolean).map(c=><Link className="member-crew-link" href={href({crew:c,page:'1',q:''})} key={c}>{c}</Link>)}</td>{data?.can_view_rolls&&<td>{r.roll_number||'Not provided'}</td>}</tr>)}</tbody></table>
  {!rows.length&&<p className="member-empty">{result.error?'Members could not be loaded. Please try again.':search||crew?'No members match these filters. Try another filter or clear your search.':'This panel’s roster has not been added yet.'}</p>}</div>
  {total>50&&<nav className="member-pagination" aria-label="Members pages">{page>1?<Link href={href({page:String(page-1)})}>← Previous</Link>:<span/>}<span>Page {page} of {Math.ceil(total/50)}</span>{total>page*50?<Link href={href({page:String(page+1)})}>Next →</Link>:<span/>}</nav>}
 </section>
}
