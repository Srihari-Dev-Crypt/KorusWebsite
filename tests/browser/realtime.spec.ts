import {test,expect} from '@playwright/test'
import {createClient} from '@supabase/supabase-js'
import {randomUUID} from 'node:crypto'

test('two independent viewers see inserts, edits, and missed changes after reconnect',async({browser})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.TEST_LOCAL_SERVICE_KEY
 test.skip(!url || !key,'Requires a disposable local Supabase stack.')
 if(!['localhost','127.0.0.1'].includes(new URL(url!).hostname))throw Error('Realtime fixtures require loopback Supabase.')
 const db=createClient(url!,key!,{auth:{persistSession:false,autoRefreshToken:false}})
 const a=await browser.newContext(),b=await browser.newContext()
 const tag=randomUUID(),title='Integration event '+tag
 const pages=await Promise.all([a.newPage(),b.newPage()])
 const origin=process.env.TEST_APP_URL || 'http://localhost:3000'
 try{
  await Promise.all(pages.map(p=>p.goto(origin+'/events?q='+encodeURIComponent(tag))))
  for(const page of pages)await expect(page.getByText('Live updates',{exact:false}).first()).toBeVisible({timeout:20000})
  const {data,error}=await db.from('events').insert({name:title,event_date:'2026-01-01'}).select('id').single()
  if(error)throw error
  for(const page of pages)await expect(page.getByRole('main').getByText(title,{exact:true})).toBeVisible({timeout:15000})
  await b.setOffline(true)
  const updated=title+' revised'
  const edit=await db.from('events').update({name:updated}).eq('id',data.id)
  if(edit.error)throw edit.error
  await expect(pages[0].getByRole('main').getByText(updated,{exact:true})).toBeVisible()
  await b.setOffline(false)
  await expect(pages[1].getByRole('main').getByText(updated,{exact:true})).toBeVisible({timeout:25000})
 }finally{await Promise.all([a.close(),b.close()])}
})
