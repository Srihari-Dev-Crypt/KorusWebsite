import Link from 'next/link'
import {ArrowUpRight} from 'lucide-react'
import './ksac.css'

export const metadata={title:'About KSAC',description:'Explore the KIIT Student Activity Centre, its societies, campus events and student resources.'}

const site='https://ksac.kiit.ac.in/'
// Portrait centres in the supplied 1795 × 912 KSAC group image.
const pillars=[
  ['Prof. Achyuta Samanta','Our Founder',241,176],
  ['Prof. (Dr.) Saranjit Singh','Vice-Chancellor',693,176],
  ['Prof. Jnyana Ranjan Mohanty','Pro-Vice Chancellor-cum-Registrar',1144,176],
  ['Prof. (Dr.) Samaresh Mishra','Chairperson, KSSCC',1596,176],
  ['Dr. Hiranmaya Nanda','Associate Dean, KSAC',467,641],
  ['Dr. Ajit Kumar Pasayat','Associate Dean, KSAC',919,641],
  ['Ms. Gipsita Nayak','Deputy Director, KSAC',1370,641],
] as const
const resources=[
  ['Society directory','kiit-societies/'],['Events and campus news','kiit-student-news/'],
  ['Student achievements','achievements/'],['Student blogs','blogs/'],
  ['E-Zone','e-zone/'],['KSAC Kaptures magazine','ksac-kaptures/'],
  ['Notices and results',''],['Contact KSAC','contact/']
]

export default function AboutKSAC(){
  return <article className="ksac">
    <header>
      <div><p className="pub-kicker">KIIT Student Activity Centre</p>
        <h1>About KSAC</h1>
        <p>From a first rehearsal to a festival stage, KSAC brings students from across KIIT together to perform, create and organise events.</p>
        <a href={site+'about-ksac/'}>Visit the official KSAC site <ArrowUpRight/></a>
      </div>
      <a className="ksac-photo" href={site} aria-label="KIIT Student Activity Centre — official website">
        <img src="/images/korus/ksac-main.webp" width={1920} height={1080} fetchPriority="high" alt="KSAC representatives presenting the 2026 Leaders Log on stage" />
      </a>
    </header>
    <section className="ksac-pillars" aria-labelledby="guiding-pillars">
      <div>
        <h2 id="guiding-pillars">Our Guiding Pillars</h2>
        <a href={site}>View on KSAC <ArrowUpRight aria-hidden="true"/></a>
      </div>
      <ul>
        {pillars.map(([name,role,x,y])=><li key={name}>
          <svg className="pillar-photo" aria-hidden="true" viewBox={`${x-141} ${y-141} 282 282`}>
            <image href="/images/korus/ksac-pillars.png" width="1795" height="912"/>
          </svg>
          <div><h3>{name}</h3><span>{role}</span></div>
        </li>)}
      </ul>
    </section>
    <section><h2>Beyond the classroom</h2><div>
      <p>KSAC gives students a place to try new interests and share their culture. Students also learn to lead by planning workshops, coordinating teams and running events.</p>
      <p>Explore theatre with Kalakaar, photography with Kreative Eye or literature with Kronicle. Campus highlights include KIIT Fest, KIIT International Model United Nations, Kritarth and KIIT Master Chef.</p>
    </div></section>
    <section><h2>KORUS at KSAC</h2><div>
      <p>KORUS is KIIT’s official music and dance society. KSAC’s achievements archive features a second prize at SF Idol at IIT Kharagpur and a win for DoU at IMI Bhubaneswar’s Malang dance competition.</p>
      <Link href="/our-crews">Meet the crews <ArrowUpRight/></Link>
      <Link href="/performances">Explore performances <ArrowUpRight/></Link>
    </div></section>
    <section><h2>Student resources</h2><div className="ksac-links">
      {resources.map(([name,path])=><a key={name} href={site+path}>{name}<ArrowUpRight/></a>)}
    </div></section>
    <section><h2>Visit KSAC</h2><div>
      <p>Campus 13, KIIT, Patia<br/>Bhubaneswar, Odisha 751024, India</p>
      <small>Source — <a href={site}>KIIT Student Activity Centre</a></small>
    </div></section>
    <section><h2>Follow KSAC</h2><div className="ksac-links">
      <a href="https://www.facebook.com/ksacofficial/" target="_blank" rel="noopener noreferrer">Facebook <ArrowUpRight/></a>
      <a href="https://www.instagram.com/ksac_kiit/" target="_blank" rel="noopener noreferrer">Instagram <ArrowUpRight/></a>
    </div></section>
  </article>
}
