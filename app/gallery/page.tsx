import {ArrowUpRight, Camera} from 'lucide-react'
import {galleryAlbums} from '@/lib/gallery'
export const dynamic='force-dynamic'
import './gallery.css'

export const metadata={title:'Gallery',description:'Event photography by KORUS Public Relations.'}

export default async function Gallery(){
  const albums=await galleryAlbums()
  return <section className="photo-index">
    <header>
      <div><p className="pub-kicker"><Camera size={18}/> KORUS PR / Photography</p>
      <h1>Gallery</h1></div>
      <img src="/images/korus/induction.webp" alt="KORUS dancers on stage at the Induction Ceremony" />
    </header>
    <p className="photo-caption">{albums.length} events · Each folder opens in Google Drive</p>
    {albums.map(({name,ids},index)=><article key={name}>
      <h2><small>{String(index+1).padStart(2,'0')}</small>{name}</h2>
      <div>{ids.map((id,i)=><a key={id} href={'https://drive.google.com/drive/folders/'+id}
        target="_blank" rel="noopener noreferrer" aria-label={name+' — Drive folder '+(i+1)+' (opens in a new tab)'}>
        Folder {i+1}<ArrowUpRight size={18} aria-hidden="true"/>
      </a>)}</div>
    </article>)}
  </section>
}
