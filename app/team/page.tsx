import {profiles} from '@/lib/crew-profiles'
import {ArrowUpRight, Phone} from 'lucide-react'
import {ContactPhoto, type Contact} from './contact-photo'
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

function Portrait({name,photo,zoom=1,focus,role,contact}:Person & {role:string,contact?:Contact}) {
  const image=photo ? <img src={photo} alt="" loading="lazy" style={{transform:'scale('+zoom+')',transformOrigin:focus}}/>
    : <span>{name.split(/\s+/).map(word=>word[0]).join('')}</span>
  return <li>
    {contact ? <ContactPhoto name={name} role={role} contact={contact}>{image}</ContactPhoto>
      : <div className="team-photo" aria-hidden="true">{image}</div>}
    <strong>{name}</strong>
    <small>{role}</small>
  </li>
}

export default async function Team(){
  const {rows}=await profiles()
  const contacts = new Map(Object.entries<Contact>(JSON.parse(process.env.KORUS_TEAM_CONTACTS || '{}'))
    .map(([name,value])=>[name.toLowerCase(),value] as const))
  const developerName='Srihari Venkataramanan'
  const developer=contacts.get(developerName.toLowerCase())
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
        <ul>{people.map(person=><Portrait key={person.name} {...person} role={role} contact={contacts.get(person.name.toLowerCase())}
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
            return <Portrait key={row.id+'-'+name} name={name} role={row.name+' · Crew Lead'} contact={contacts.get(name.toLowerCase())}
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
          <figcaption>
            <strong>{developerName}</strong>
            {developer && <div className="developer-contact">
              <a href={`https://www.instagram.com/${developer.ig}/`} target="_blank" rel="noopener noreferrer"
                aria-label={`Instagram @${developer.ig}`}>
                @{developer.ig} <ArrowUpRight size={17} aria-hidden="true"/>
              </a>
              <a href={`tel:${developer.phone}`}>
                <Phone size={15} aria-hidden="true"/> +91 {developer.phone.slice(3,8)} {developer.phone.slice(8)}
              </a>
            </div>}
          </figcaption>
        </figure>
        <div>
          <h3>A note from the developer</h3>
          <p>I thought the hardest part of building this website would be getting everything to work. It turns out it was knowing what to write here, at the end of a page full of people I’m going to miss.</p>
          <p>I’ve scrolled through this page more times than I can count. At first, I was checking the spelling of everyone’s names and making sure the photos looked right. Somewhere along the way, I started taking my time.</p>
          <p>I think what I’ll miss most is how easy it was to see everyone. We’d finish rehearsal, say goodbye and walk out knowing we’d probably do it all again tomorrow. I never gave that last part much thought until now.</p>
          <p>To everyone who made those ordinary days mean so much to me, thank you. I’m glad I got to build this little corner of the internet for us. I like knowing that years from now, when I want to see us all together again, I’ll know exactly where to look.</p>
          <p>And if this is your first time here, I’m glad you stopped by. I hope you enjoy getting to know us. Maybe one day you’ll come back looking for a familiar face, and yours will be up there too.</p>
          <p>With all my heart,<br/><b>Srihari</b></p>
        </div>
      </div>
    </section>
  </div>
}
