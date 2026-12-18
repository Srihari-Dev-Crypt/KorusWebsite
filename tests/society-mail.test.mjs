import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'

test('Worker and Apps Script agree on signed mail, redirects, replay and quota',async()=>{
  const props={}, messages=[]
  let quota=100
  const script={
    console:{log(){}},
    PropertiesService:{getScriptProperties:()=>({
      getProperties:()=>({...props}), getProperty:k=>props[k],
      setProperty:(k,v)=>{props[k]=v},deleteProperty:k=>{delete props[k]}
    })},
    Utilities:{
      getUuid:randomUUID,Charset:{UTF_8:'UTF-8'},
      computeHmacSha256Signature:(s,k)=>createHmac('sha256',k).update(s).digest(),
      base64Encode:b=>b.toString('base64')
    },
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
    MailApp:{sendEmail:m=>messages.push(m),getRemainingDailyQuota:()=>quota},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({setMimeType:()=>s})}
  }
  runInNewContext(readFileSync('scripts/korus-mail.gs','utf8'),script)
  script.setupKorusMail()
  const key=props.KORUS_MAIL_SECRET
  script.setupKorusMail()
  assert.equal(props.KORUS_MAIL_SECRET,key)
  const env={KORUS_MAIL_SECRET:key,KORUS_MAIL_URL:'https://script.google.com/macros/s/example/exec'}
  let output,body
  const post=s=>script.doPost({postData:{contents:s}})
  const fetch=async(url,options)=>{
    if(options.method==='POST'){
      body=options.body
      output=post(body)
      return Response.redirect('https://script.googleusercontent.com/result',302)
    }
    return new Response(output)
  }
  const source=stripTypeScriptTypes(readFileSync('lib/society-mail.ts','utf8'))
    .replace("import 'server-only'",'').replaceAll('export ','')
  const send=runInNewContext(source+'\nsendSocietyMail',{
    process:{env},crypto,TextEncoder,btoa,AbortSignal,URL,fetch,console
  })
  const id='complaint-'+randomUUID(), subject='KORUS | Member complaint'
  assert.equal(await send(id,subject,'Test 🎵 · हिंदी'),true)
  assert.equal(messages[0].to,'korus.ksac@gmail.com')
  assert.equal(messages[0].body,'Test 🎵 · हिंदी')
  assert.equal(JSON.parse(post(body.replace('Test','Fake'))).ok,false)
  assert.equal(await send(id,subject,'Test 🎵 · हिंदी'),true)
  assert.equal(messages.length,1)
  quota=10
  assert.equal(await send('complaint-'+randomUUID(),subject,'test'),false)
  assert.equal(await send('booking-'+randomUUID(),'KORUS | Practice booking awaiting approval','test'),true)
  env.KORUS_MAIL_SECRET='wrong'
  assert.equal(await send('booking-'+randomUUID(),'KORUS | Practice booking confirmed','test'),false)
  assert.equal(messages.length,2)
})
