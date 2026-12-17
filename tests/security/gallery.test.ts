import {test} from 'node:test'
import assert from 'node:assert/strict'
import {folderId} from '../../lib/drive.ts'
import {limitedBody,BodyLimitError} from '../../lib/security/request.ts'

test('only accept Google Drive folders and discard tracking parameters',()=>{
  const path='/drive/folders/a1234567890_-'
  assert.equal(folderId('https://drive.google.com'+path+'?usp=sharing'),'a1234567890_-')
  assert.equal(folderId('https://drive.google.com/drive/u/0/folders/a1234567890_-'),'a1234567890_-')
  for(const input of ['http://drive.google.com'+path,'https://drive.google.com.example.org'+path,'https://drive.google.com/file/d/a1234567890','javascript:alert(1)','https://drive.google.com'+path+'/more'])assert.equal(folderId(input),null)
})
test('enforce actual UTF-8 byte limits before JSON parsing',async()=>{
  const req=()=>new Request('https://example.org',{method:'POST',body:'éé'})
  assert.equal(await (await limitedBody(req(),4)).text(),'éé')
  await assert.rejects(limitedBody(req(),3),BodyLimitError)
})
