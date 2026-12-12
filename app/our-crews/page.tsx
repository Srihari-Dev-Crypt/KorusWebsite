import Link from 'next/link'
import {profiles} from '@/lib/crew-profiles'
import './crews.css'

export const metadata={title:'Crews'}

export default async function Crews(){
  const {rows}=await profiles()
  return <div className="crew-book">
    <header>
      <h1>CREWS</h1>
      <nav aria-label="Crew sections">
        <a href="#music">Music ↓</a>
        <a href="#dance">Dance ↓</a>
        <Link href="/crews">Crew history ↗</Link>
      </nav>
    </header>
    {['Music','Dance'].map(section=>{
      const group=rows.filter(row=>row.department===section)
      if(!group.length)return null
      return <section key={section} id={section.toLowerCase()}>
        <h2>{section}</h2>
        <div className="crew-cards">{group.map(row=>{
          const initials=row.name.match(/\(([^)]+)\)$/)?.[1] ||
            row.name.split(/[\s-]+/).map(word=>word[0]).join('').slice(0,3).toUpperCase()
          return <article key={row.id}>
            <div className="crew-mark" aria-hidden="true">
              {row.logo ? <img src={row.logo} alt=""/> : initials}
            </div>
            <div>
              <h3>{row.name}</h3>
              <p>{row.description || 'Crew introduction coming soon.'}</p>
              <strong>Crew leads</strong>
              <p>{row.leads || 'To be announced'}</p>
            </div>
          </article>
        })}</div>
      </section>
    })}
  </div>
}
