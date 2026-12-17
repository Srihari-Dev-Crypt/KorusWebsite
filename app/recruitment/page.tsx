import { ArrowUpRight } from 'lucide-react'
import './drive.css'

export const metadata = { title: 'Recruitment Drive 2026–27' }

export default function RecruitmentDrive() {
  return <article className="korus-drive">
    <header>
      <p className="pub-kicker">Welcome to the KORUS</p>
      <h1>Recruitment Drive <span>2026–27</span></h1>
    </header>
    <div className="drive-copy">
      <p>The wait is finally over. KORUS, the official Music and Dance Society of KIIT University, is officially opening its doors for the 2026–27 academic session—and we are looking for the next wave of artists, dreamers, and performers to join our ranks.</p>
      <p>For us, KORUS has always been about much more than just putting on a show. It is a space where creativity takes center stage, where raw ideas are refined through collaboration, and where late-night rehearsals turn into lifelong friendships and unforgettable memories. Every beat, every note, and every step we take is driven by a shared love for the performing arts and a commitment to pushing our creative boundaries.</p>
      <p>This year, we are on the lookout for fresh talent and unique perspectives across all facets of music and dance. Whether you are a seasoned vocalist who commands the mic, a passionate dancer who feels most at home on the floor, an instrumentalist looking for the right ensemble, or simply someone eager to explore your creative side in a supportive environment, there is a place for you here. You don&apos;t need to be perfect to belong—you just need the passion to learn, the courage to show up, and the energy to create.</p>
      <p>If you have been waiting for the right sign to take that first step, consider this it. Come bring your talent, your voice, your rhythm, and your own little spark to the stage. We cannot wait to meet you, see what you bring to the table, and welcome you into the KORUS family.</p>
      <div className="drive-register">
        <p>Ready to begin your journey with us? Click the button below to fill out the registration form and secure your spot for the auditions.</p>
        <a href="https://forms.gle/Qie2u8QQ4NRThEEm9">Register Now <ArrowUpRight aria-hidden="true" size={21}/></a>
      </div>
    </div>
  </article>
}
