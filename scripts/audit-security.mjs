import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
const env=Object.fromEntries(readFileSync('.env.local','utf8').split(/\r?\n/).filter(l=>/^[A-Z_]+=/.test(l)).map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1).replace(/^"|"$/g,'')]}));
const base=process.env.TEST_URL||'https://korus-performance-archive.korus-performance-archive.workers.dev';
const api=env.NEXT_PUBLIC_SUPABASE_URL;
const key=env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const results=[];
async function check(name,fn){try{await fn();results.push({name,passed:true});console.log('PASS '+name)}catch(e){results.push({name,passed:false,error:e.message});console.log('FAIL '+name+': '+e.message)}}
async function request(url,options={}){return fetch(url,{...options,signal:AbortSignal.timeout(30000),redirect:'manual'})}
async function rpc(name,body){return request(api+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body)})}
for(const path of ['/','/members','/login','/api/search?q=test'])await check('Security headers '+path,async()=>{
 const r=await request(base+path);await r.arrayBuffer();assert.equal(r.status,200);
 assert.match(r.headers.get('content-security-policy')||'',/frame-ancestors 'none'/);
 assert.match(r.headers.get('cache-control')||'',/no-store/);
 assert.equal(r.headers.get('x-content-type-options'),'nosniff');
 assert.match(r.headers.get('strict-transport-security')||'',/max-age=/);
 assert.equal(r.headers.get('x-powered-by'),null);
});
await check('CSP nonce varies per request',async()=>{const a=await request(base+'/login'),b=await request(base+'/login');assert.notEqual(a.headers.get('content-security-policy'),b.headers.get('content-security-policy'));await a.arrayBuffer();await b.arrayBuffer()});
for(const path of ['/admin','/admin/export?format=xlsx','/admin/template','/admin/members','/admin/logs','/admin/settings','/admin/trash'])await check('Anonymous admin denial '+path,async()=>{
 const r=await request(base+path,{headers:{'x-middleware-subrequest':'proxy:proxy:proxy:proxy:proxy'}});await r.arrayBuffer();assert.ok([303,307,401,403].includes(r.status));if(r.status<400)assert.match(r.headers.get('location')||'',/\/login/);
});
for(const table of ['members','user_roles','audit_logs','profiles'])await check('Anonymous private table '+table,async()=>{const r=await request(api+'/rest/v1/'+table+'?select=*&limit=1',{headers:{apikey:key}});assert.ok([401,403].includes(r.status));await r.arrayBuffer()});
for(const department of ['music','dance','pr'])await check('Member RPC redaction '+department,async()=>{const r=await rpc('browse_members',{selected_department:department});assert.equal(r.status,200);const j=await r.json();assert.equal(j.can_view_rolls,false);assert.ok(j.rows.length>0);assert.ok(j.rows.every(x=>x.roll_number===null));assert.ok(j.rows.length<=50)});
await check('Legacy member RPC redaction',async()=>{const r=await rpc('member_directory',{selected_department:'music'});assert.equal(r.status,200);assert.ok((await r.json()).every(x=>x.roll_number===null))});
// Empty/invalid payloads cannot create real records even if an access check regresses.
for(const [name,body] of [['save_record',{entity:'__audit_invalid',payload:{}}],['import_members',{records:[]}],['import_records',{records:[]}]])await check('Anonymous write RPC '+name,async()=>{const r=await rpc(name,body);assert.ok([401,403,404].includes(r.status));await r.arrayBuffer()});
await check('Public registration disabled',async()=>{const r=await request(api+'/auth/v1/settings',{headers:{apikey:key}});assert.equal(r.status,200);const j=await r.json();assert.equal(j.disable_signup,true);assert.notEqual(j.external?.anonymous_users,true)});
await check('Private storage bucket blocks public retrieval',async()=>{const r=await request(api+'/storage/v1/object/public/performer-photos/security-audit-missing.webp');assert.ok(r.status>=400);await r.arrayBuffer()});
await check('Recovery callback rejects external redirect',async()=>{const r=await request(base+'/auth/confirm?next=https://example.com');assert.ok([303,307].includes(r.status));assert.equal(new URL(r.headers.get('location'),base).origin,new URL(base).origin);await r.arrayBuffer()});
await check('Search input bounded',async()=>{const r=await request(base+'/api/search?q='+('a'.repeat(101)));assert.equal(r.status,400);await r.arrayBuffer()});
await check('Invalid section rejected',async()=>{const r=await request(base+'/api/archive-options?section=user_roles');assert.equal(r.status,400);await r.arrayBuffer()});
for(const path of ['/.env','/.env.local','/.git/config','/wrangler.jsonc','/package-lock.json','/supabase/config.toml'])await check('Deployment file not exposed '+path,async()=>{const r=await request(base+path);assert.ok([400,403,404].includes(r.status));await r.arrayBuffer()});
await check('Cross-origin upload rejected',async()=>{const r=await request(base+'/admin/photo',{method:'POST',headers:{Origin:'https://example.com'}});assert.ok([303,307,401,403].includes(r.status));await r.arrayBuffer()});
mkdirSync('test-results',{recursive:true});writeFileSync('test-results/security-live.json',JSON.stringify(results,null,2));
if(results.some(x=>!x.passed))process.exitCode=1;
