import Link from 'next/link'
import {ArrowUpRight} from 'lucide-react'
import './ksac.css'

export const metadata={title:'About KSAC',description:'Explore the KIIT Student Activity Centre, its societies, campus events and student resources.'}

const site='https://ksac.kiit.ac.in/'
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
