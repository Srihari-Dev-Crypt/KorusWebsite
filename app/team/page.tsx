import {profiles} from '@/lib/crew-profiles'
import './team.css'

export const metadata = {title: 'The Team · KORUS'}
export const dynamic = 'force-dynamic'

type Person = {name:string, photo?:string, zoom?:number, focus?:string}
const presidents: Person[] = [
  {name:'Brhadyuti Bhattacharjee', photo:'brhadyuti', zoom:2.35, focus:'53% 76%'},
  {name:'Shaurya Amit Srivastava', photo:'shaurya', zoom:1.18},
  {name:'Siddhant Kumar Jha', photo:'siddhant', zoom:1.35, focus:'36% 15%'},
  {name:'Sanusmita Mohapatra'},
  {name:'Krishi Jaiswal'},
]
const deputies: Person[] = [
  {name:'Ashirbad Mohanty', photo:'ashirbad', zoom:1.32, focus:'62% 25%'},
  {name:'Astriti Chowdhary', photo:'astriti', zoom:2.25, focus:'47% 39%'},
  {name:'Dipanjan Chakraborty', photo:'dipanjan', zoom:1.65, focus:'58% 67%'},
  {name:'Prabin Kumar Bal', photo:'prabin'},
  {name:'Sai Swarup Mishra'},
]

function Portrait({name,photo,zoom=1,focus,role}:Person & {role:string}) {
  return <li>
    <div className="team-photo" aria-hidden="true">
      {photo ? <img src={photo} alt="" loading="lazy" style={{transform:'scale('+zoom+')',transformOrigin:focus}}/>
        : <span>{name.split(/\s+/).map(word=>word[0]).join('')}</span>}
    </div>
    <strong>{name}</strong>
    <small>{role}</small>
  </li>
}

export default async function Team(){
  const {rows}=await profiles()
  return <div className="team-page">
    <header>
      <p className="pub-kicker">KORUS / 2026–27</p>
      <h1>The Team<span>.</span></h1>
    </header>
    {([['President',presidents],['Vice President',deputies]] as const).map(([role,people],i)=>
      <section key={role}>
        <h2><span>0{i+1}</span>{role}s</h2>
        <ul>{people.map(person=><Portrait key={person.name} {...person} role={role}
          photo={person.photo && '/images/team/'+person.photo+'.webp'}/>)}</ul>
      </section>)}
    <section>
      <h2><span>03</span>Crew Leads</h2>
      {['Dance','Music','PR'].map(department=><div key={department}>
        <h3>{department==='PR'?'Public Relations':department+' Crews'}</h3>
        <ul>{rows.filter(row=>row.department===department).flatMap(row=>
          row.leads.split(/\r?\n/).map(n=>n.trim()).filter(Boolean).map(name=>{
            const photo=row.portraits?.find(p=>p.name===name.toLowerCase())?.src
            const bibek=photo?.endsWith('/bibek-bhadra.jpg')
            return <Portrait key={row.id+'-'+name} name={name} role={row.name+' · Crew Lead'}
              photo={photo} zoom={bibek?1.85:1} focus={bibek?'50% 33%':undefined}/>
          })
        )}</ul>
      </div>)}
    </section>
  </div>
}
