import {requireAdmin} from '@/lib/auth/admin'
import {folderId} from '@/lib/drive'
import {galleryAlbums,saveAlbum} from '@/lib/gallery'
import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'

async function publish(form:FormData){
  'use server'
  await requireAdmin()
  const name=String(form.get('name')||'').trim()
  const links=form.getAll('folder').map(f=>String(f).trim()).filter(Boolean)
  const ids=links.map(folderId).filter((id):id is string=>!!id)
  if(!name||name.length>120||!ids.length||ids.length>2||links.length!==ids.length||new Set(ids).size!==ids.length)
    redirect('/admin/gallery?status=invalid')
  try { await saveAlbum(name,ids) }
  catch { redirect('/admin/gallery?status=failed') }
  revalidatePath('/gallery')
  redirect('/admin/gallery?status=saved')
}

export default async function GalleryAdmin({searchParams}:{searchParams:Promise<{status?:string}>}){
  await requireAdmin()
  const {status}=await searchParams
  const albums=await galleryAlbums()
  return <section>
    <h1>Gallery</h1>
    <p>Paste one or two Google Drive folder links. Check sharing permissions before publishing. Using an existing event name replaces its links.</p>
    {status&&<p role="status">{status==='saved'?'Saved. Allow a minute for the gallery to update.':status==='invalid'?'Enter an event name and distinct Google Drive folder links.':'Could not save. Please retry.'}</p>}
    <form action={publish} className="ka-form">
      <label>Event name<input required name="name" maxLength={120} list="events"/></label>
      <datalist id="events">{albums.map(a=><option key={a.name} value={a.name}/>)}</datalist>
      {[1,2].map(i=><label key={i}>Drive folder {i}{i===2?' (optional)':''}<input type="url" required={i===1} name="folder" maxLength={2048} placeholder="https://drive.google.com/drive/folders/…"/></label>)}
      <button className="ka-primary">Publish to gallery</button>
    </form>
    <a className="ka-link" href="/gallery">View public gallery</a>
  </section>
}
