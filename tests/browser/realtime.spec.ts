import {test,expect} from '@playwright/test'
import {execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'

test('two independent viewers see inserts, edits, and missed changes after reconnect',async({browser})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL
 test.skip(process.env.TEST_LOCAL_REALTIME!=='true','Requires a disposable local Supabase stack.')
 if(!url || !['localhost','127.0.0.1'].includes(new URL(url).hostname))throw Error('Realtime fixtures require loopback Supabase.')
 // Use the same disposable DB as test:db. Both viewers remain anonymous.
 const fixture=(sql:string)=>execFileSync('psql',['-X','-v','ON_ERROR_STOP=1',
  'postgresql://postgres:postgres@127.0.0.1:54322/postgres','-c',sql])
 const a=await browser.newContext(),b=await browser.newContext()
 const tag=randomUUID(),title='Integration event '+tag
 const pages=await Promise.all([a.newPage(),b.newPage()])
 const origin=process.env.TEST_APP_URL || 'http://localhost:3000'
 try{
  await Promise.all(pages.map(p=>p.route('**/api/recruitment',r=>r.fulfill({json:{announcement:null}}))))
  await Promise.all(pages.map(p=>p.goto(origin+'/events?q='+encodeURIComponent(tag))))
  for(const page of pages)await expect(page.getByText('Live updates',{exact:false}).first()).toBeVisible({timeout:20000})
  fixture(`insert into public.events(id,name,event_date) values ('${tag}','${title}','2026-01-01')`)
  for(const page of pages)await expect(page.getByRole('main').getByText(title,{exact:true})).toBeVisible({timeout:15000})
  await b.setOffline(true)
  const updated=title+' revised'
  fixture(`update public.events set name='${updated}' where id='${tag}'`)
  await expect(pages[0].getByRole('main').getByText(updated,{exact:true})).toBeVisible()
  await b.setOffline(false)
  await expect(pages[1].getByRole('main').getByText(updated,{exact:true})).toBeVisible({timeout:25000})
 }finally{await Promise.all([a.close(),b.close()])}
})
