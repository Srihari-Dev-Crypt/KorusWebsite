import {test} from 'node:test';
import assert from 'node:assert/strict';
import {requestRejection,limitedFormData,BodyLimitError} from '../../lib/security/request.ts';
const origin='https://korus.example';
test('mutations require the exact same origin, including Server Actions with missing Origin',()=>{
 for(const header of [undefined,'https://evil.example','null'])assert.equal(requestRejection(new Request(origin+'/admin',{method:'POST',headers:header?{origin:header}:{}})),403);
 assert.equal(requestRejection(new Request(origin+'/admin',{method:'POST',headers:{origin}})),null);
 assert.equal(requestRejection(new Request(origin+'/admin',{method:'POST',headers:{origin,'sec-fetch-site':'cross-site'}})),403);
});
test('reject source paths, encoded dotfiles and oversized URLs/bodies',()=>{
 for(const path of ['/.env','/%2eenv.local','/.git/config','/supabase/config.toml','/package-lock.json'])assert.equal(requestRejection(new Request(origin+path)),404);
 assert.equal(requestRejection(new Request(origin+'/?q='+'a'.repeat(4100))),414);
 assert.equal(requestRejection(new Request(origin+'/admin',{method:'POST',headers:{origin,'content-length':'6000000'}})),413);
 assert.equal(requestRejection(new Request(origin+'/.well-known/security.txt')),null);
});
test('multipart limits actual bytes without trusting content-length',async()=>{
 const form=new FormData();form.set('image',new Blob(['a'.repeat(1000)]),'test.txt');
 const encoded=new Request(origin,{method:'POST',body:form});
 const bytes=await encoded.arrayBuffer();
 const request=()=>new Request(origin,{method:'POST',headers:encoded.headers,body:bytes});
 await assert.rejects(()=>limitedFormData(request(),500),BodyLimitError);
 const parsed=await limitedFormData(request(),3000);
 assert.equal((parsed.get('image') as File).size,1000);
 await assert.rejects(()=>limitedFormData(new Request(origin,{method:'POST',body:'not multipart'}),1000),TypeError);
});
