import {profiles} from '@/lib/crew-profiles'
import {CrewLeads} from '@/components/crew-leads'
import {CrewInstagram} from '@/components/crew-instagram'
import {DomainFilter} from './domain-filter'


export const metadata={title:'Crews'}

export default async function Crews(){
  const {rows}=await profiles()
  return <>
    {['Music','Dance','PR'].map(section=>{
      const group=rows.filter(row=>row.department===section)
      if(!group.length)return null
      return <section key={section} id={section.toLowerCase()}>
        <h2>{section==='PR'?'Public Relations':section}</h2>
        <DomainFilter domains={section==='PR'?group.map(row=>row.id===10?'RnD':row.name):[]}>{group.map(row=>{
          const initials=row.name.match(/\(([^)]+)\)$/)?.[1] ||
            row.name.split(/[\s-]+/).map(word=>word[0]).join('').slice(0,3).toUpperCase()
          return <article key={row.id}>
            <div className="crew-mark" aria-hidden="true">
              {row.logo ? <img loading="lazy" decoding="async" src={row.logo} alt=""/> : initials}
            </div>
            <div>
              <h3>{row.name}</h3>
              <p>{row.description || (section==='PR'?'Domain description coming soon.':'Crew introduction coming soon.')}</p>
              <CrewInstagram id={row.id}/>
              <strong>Crew leads</strong>
              <CrewLeads crew={row}/>
            </div>
          </article>
        })}</DomainFilter>
      </section>
    })}
  </>
}
