import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {issue,localHub} from '../lib/practice-local.ts'

test('private lead login, rotation, domain check and revocation',()=>{
 const cwd=process.cwd(),temp=mkdtempSync(join(tmpdir(),'korus-auth-'))
 process.chdir(temp)
 try{
 const email='12345@kiit.ac.in'
 assert.throws(()=>issue('54321@kiit.ac.in',0,'12345'))
 assert.throws(()=>issue('test@dept.kiit.ac.in',0,'12345'))
 const first=issue(email,0,'12345')
 const login=(password:string)=>localHub({action:'login',email,password},'')
 assert.throws(()=>login('bad'))
 const session=login(first).session!
 assert.deepEqual(localHub({action:'book'},session).data,{changeRequired:true})
 assert.throws(()=>localHub({action:'change',password:first},session))
 const password=crypto.randomUUID()
 const updated=localHub({action:'change',password},session)
 assert.equal(localHub({},session).data,null)
 assert.throws(()=>login(first))
 const saved=readFileSync('.tmp/practice-private/store.json','utf8')
 for(const v of [password,first,updated.session!])assert(!saved.includes(v))
 const next=login(password)
 assert.ok(next.data&&'slots' in next.data)
 localHub({action:'logout'},next.session!)
 assert.equal(localHub({},next.session!).data,null)
 const reset=issue(email,0,'12345',true)
 assert.throws(()=>login(password))
 assert.deepEqual(login(reset).data,{changeRequired:true})
 }finally{process.chdir(cwd);rmSync(temp,{recursive:true})}
})
