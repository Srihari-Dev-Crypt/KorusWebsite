import Link from 'next/link'
import './crews.css'

export default function Layout({children}:{children:React.ReactNode}){
  return <div className="crew-book">
    <header>
      <h1>CREWS</h1>
      <nav aria-label="Crew sections">
        <a href="#music">Music ↓</a>
        <a href="#dance">Dance ↓</a>
        <a href="#pr">Public Relations ↓</a>
        <Link prefetch={false} href="/crews">Crew history ↗</Link>
      </nav>
    </header>
    {children}
  </div>
}
