import {profiles} from '@/lib/crew-profiles'
import './team.css'

export const metadata = {title: 'The Team · KORUS'}
export const dynamic = 'force-dynamic'

type Person = {name:string, photo?:string, zoom?:number, focus?:string}
const presidents: Person[] = [
  {name:'Brhadyuti Bhattacharjee', photo:'brhadyuti', zoom:2.35, focus:'53% 76%'},
  {name:'Sanusmita Mohapatra', photo:'sanusmita', zoom:1.85, focus:'69% 34%'},
  {name:'Shaurya Amit Srivastava', photo:'shaurya', zoom:1.18},
  {name:'Siddhant Kumar Jha', photo:'siddhant', zoom:1.35, focus:'36% 15%'},
  {name:'Krishi Jaiswal', photo:'krishi', zoom:2.35, focus:'61% 82%'},
]
const deputies: Person[] = [
  {name:'Ashirbad Mohanty', photo:'ashirbad', zoom:1.32, focus:'62% 25%'},
  {name:'Astriti Chowdhary', photo:'astriti', zoom:2.25, focus:'47% 39%'},
  {name:'Dipanjan Chakraborty', photo:'dipanjan', zoom:1.65, focus:'58% 67%'},
  {name:'Prabin Kumar Bal', photo:'prabin'},
  {name:'Sai Swarup Mishra', photo:'sai-swarup-mishra', zoom:2.05, focus:'47% 22%'},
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
    <section>
      <h2><span>01</span>Faculty In-Charge</h2>
      <ul className="team-faculty">
        <Portrait name="Dr. Santosh Ku. Nayak" role="FIC" photo="/images/team/santosh-ku-nayak.webp"/>
        <Portrait name="Dr. Barsha Baishali Parida" role="FIC" photo="/images/team/barsha-baishali-parida.webp"/>
      </ul>
    </section>
    {([['President',presidents],['Vice President',deputies]] as const).map(([role,people],i)=>
      <section key={role}>
        <h2><span>0{i+2}</span>{role}s</h2>
        <ul>{people.map(person=><Portrait key={person.name} {...person} role={role}
          photo={person.photo && '/images/team/'+person.photo+'.webp'}/>)}</ul>
      </section>)}
    <section>
      <h2><span>04</span>Crew Leads</h2>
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
    <section aria-labelledby="developer">
      <h2 id="developer"><span>05</span>Developer</h2>
      <div className="developer-note">
        <figure>
          <img src="/images/team/srihari-venkataramanan.jpg" alt="Srihari Venkataramanan performing on stage" loading="lazy"/>
          <figcaption><strong>Srihari Venkataramanan</strong></figcaption>
        </figure>
        <div>
          <h3>A note from the developer</h3>
          <p>I thought the hardest part of building this website would be getting everything to work. It turns out it was knowing what to write here, at the end of a page full of people I’m going to miss.</p>
          <p>Have you ever heard the first few seconds of a song and suddenly remembered exactly where you were and who you were with? That’s what happens to me when I look through these photos. I can almost hear the crowd again.</p>
          <p>Maybe you were in that crowd, cheering for a friend. Maybe you’re here because you’re wondering what it would feel like to step onto that stage yourself. Either way, I’m glad you found us.</p>
          <p>Thank you to everyone who shared a memory or helped me tell our story, and to you for taking the time to explore it. I hope you leave here with a smile, a song stuck in your head, or the courage to turn up for that first audition.</p>
          <p>With all my heart,<br/><b>Srihari</b></p>
        </div>
      </div>
    </section>
  </div>
}
