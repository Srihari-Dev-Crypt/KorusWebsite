import '@/components/archive.css';

export default function Layout({children}:{children:React.ReactNode}){
  return <section className="members-page">
  <header className="members-heading"><p className="eyebrow">Meet KORUS</p><h1>THE COLLECTIVE<span>.</span></h1><p>Meet our members, explore their crews and domains, or search for someone you know.</p><img className="member-cover" decoding="async" src="/images/korus/collective.webp" alt="KORUS members gathered together"/></header>
    {children}
  </section>
}
