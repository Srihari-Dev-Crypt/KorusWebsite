import {requireAdmin} from '@/lib/auth/admin'
import {profiles} from '@/lib/crew-profiles'
import {revalidatePath} from 'next/cache'
import {redirect} from 'next/navigation'
import {z} from 'zod'

async function save(form:FormData){
  'use server'
  const db=await requireAdmin()
  const parsed=z.object({
    id:z.coerce.number().int().min(1).max(13),
    revision:z.coerce.number().int().positive(),
    department:z.enum(['Music','Dance','PR']),
    name:z.string().trim().min(1).max(100),
    description:z.string().trim().max(1200),
    leads:z.string().trim().max(300)
  }).safeParse(Object.fromEntries(form))
  if(!parsed.success)redirect('/admin/crews?status=invalid')
  const {id,revision,...fields}=parsed.data
  if((id>=10)!==(fields.department==='PR'))redirect('/admin/crews?status=invalid')
  const file=form.get('logo')
  let logo=form.has('remove')?'':undefined
  if(file instanceof File && file.size){
    if(file.size>145000)redirect('/admin/crews?status=image')
    const bytes=Buffer.from(await file.arrayBuffer())
    const type=bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':
      bytes.subarray(0,3).toString('hex')==='ffd8ff'?'jpeg':
      bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP'?'webp':null
    if(!type)redirect('/admin/crews?status=image')
    logo='data:image/'+type+';base64,'+bytes.toString('base64')
  }
  const {data,error}=await db.from(id>=10?'pr_domains':'crew_profiles').update({...fields,logo,revision:revision+1})
    .eq('id',id).eq('revision',revision).select('id').maybeSingle()
  if(error || !data)redirect('/admin/crews?status=retry')
  revalidatePath('/our-crews')
  revalidatePath('/admin/crews')
  redirect('/admin/crews?status=saved')
}

export default async function Editor({searchParams}:{searchParams:Promise<{status?:string}>}){
  await requireAdmin()
  const {rows,online,prOnline}=await profiles()
  const {status}=await searchParams
  const notices:Record<string,string>={
    saved:'Crew profile published.',
    invalid:'Check the crew name and field lengths.',
    image:'Select a PNG, JPEG or WebP up to 145 KB.',
    retry:'Could not save. Reload to check for another edit and try again.'
  }
  return <>
    <header className="ka-heading"><h1>Crew profiles and PR domains</h1></header>
    {!online && <p role="alert">Showing placeholders. Saving is unavailable until the crew database is connected.</p>}
    {!prOnline && <p role="alert">PR editing is temporarily unavailable.</p>}
    {status && Object.hasOwn(notices,status) && <p role="status">{notices[status]}</p>}
    {rows.map(row=><details key={row.id} style={{padding:'20px 0',borderBottom:'1px solid var(--line)'}}>
      <summary style={{cursor:'pointer'}}>{row.department} · {row.name}</summary>
      <form action={save}>
        <fieldset disabled={row.id>=10?!prOnline:!online} className="grid gap-4 max-w-xl py-5">
          <input type="hidden" name="id" value={row.id}/>
          <input type="hidden" name="revision" value={row.revision}/>
          <label className="grid gap-2">Name<input name="name" required maxLength={100} defaultValue={row.name}/></label>
          {row.id>=10?<input type="hidden" name="department" value="PR"/>:<label className="grid gap-2">Department<select name="department" defaultValue={row.department}><option>Music</option><option>Dance</option></select></label>}
          <label className="grid gap-2">Description<textarea name="description" rows={5} maxLength={1200} defaultValue={row.description}/></label>
          <label className="grid gap-2">Crew leads<textarea name="leads" maxLength={300} defaultValue={row.leads} placeholder="One name per line"/></label>
          {row.logo && <><img width="90" src={row.logo} alt="Current logo"/>{row.logo.startsWith('data:') && <label><input type="checkbox" name="remove"/> Restore default logo or initials</label>}</>}
          <label className="grid gap-2">Logo (PNG, JPEG or WebP up to 145 KB)<input type="file" name="logo" accept="image/png,image/jpeg,image/webp"/></label>
          <button className="ka-button" type="submit">Save and publish</button>
        </fieldset>
      </form>
    </details>)}
  </>
}
