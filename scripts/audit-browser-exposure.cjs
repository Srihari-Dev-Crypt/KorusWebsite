const {chromium}=require('@playwright/test');
const fs=require('fs');
const {execFileSync}=require('child_process');
const base='https://korus-performance-archive.korus-performance-archive.workers.dev';
const findings=[],checked=new Set(),tasks=[],retry=[];
const patterns=[['privileged Supabase key',/sb_secret_[A-Za-z0-9_-]{16,}/],['private key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],['database credential',/postgres(?:ql)?:\/\/[^\s"']+:[^\s"']+@/],['GitHub token',/gh[pousr]_[A-Za-z0-9]{30,}/],['non-null roll number',/roll_number[\\"\s:]+[0-9]{6,}/],['personal email',/[A-Z0-9._%+-]+@(?:gmail\.com|kiit\.ac\.in|yahoo\.com|outlook\.com)/i]];
function scan(text,source){for(const [name,re] of patterns)if(re.test(text))findings.push({name,source});for(const jwt of text.match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g)||[]){try{if(JSON.parse(Buffer.from(jwt.split('.')[1],'base64url')).role==='service_role')findings.push({name:'service-role JWT',source})}catch{}}}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
 const context=await browser.newContext();const page=await context.newPage();
 page.on('response',r=>{const url=r.url(),type=r.headers()['content-type']||'';if(!url.startsWith(base)||checked.has(url)||!/text|json|javascript|component/.test(type))return;checked.add(url);tasks.push(r.body().then(b=>scan(b.toString(),new URL(url).pathname)).catch(()=>retry.push({url,headers:r.request().headers()})));});
 for(const path of ['/','/members?department=music','/members?department=dance','/members?department=pr','/music','/dance','/songs?department=music','/songs?department=dance','/events','/performers','/analytics','/login','/admin']){
  await page.goto(base+path);await page.waitForLoadState('networkidle');scan(await page.content(),'DOM '+path);
 }
 const storage=await context.storageState();scan(JSON.stringify(storage),'browser storage');
 const authCookies=storage.cookies.filter(c=>c.name.includes('auth-token')).length;
 if(authCookies)findings.push({name:'anonymous browser has auth token',source:'cookies'});
 const bundles=[...checked].filter(u=>u.includes('/_next/static/')&&u.endsWith('.js'));
 let mapsExposed=0;for(const url of bundles){const r=await context.request.get(url+'.map');if(r.status()===200&&/sources/.test(await r.text()))mapsExposed++}
 await Promise.all(tasks);
 for(const {url,headers} of retry){try{const r=await context.request.get(url,{headers});if(!r.ok())throw new Error('Failed retry');scan(await r.text(),new URL(url).pathname)}catch{findings.push({name:'unreadable response after retry',source:new URL(url).pathname})}}
 await browser.close();
 const files=execFileSync('git',['ls-files'],{encoding:'utf8'}).trim().split(/\r?\n/);
 for(const file of files){if(/\.(?:tsx?|m?js|cjs|json|sql|md|toml|ya?ml)$/.test(file)&&!file.includes('lock')){let content=fs.readFileSync(file,'utf8');
 // This exact fixture is a disposable loopback database, not a deployed credential.
 if(file==='scripts/test-db.mjs')content=content.replace('postgresql://postgres:postgres@127.0.0.1:54322/postgres','LOCAL_TEST_DATABASE');
 scan(content,'repository '+file)}}
 const report={date:new Date().toISOString(),responsesChecked:checked.size,sourceMapsChecked:bundles.length,mapsExposed,anonymousAuthCookies:authCookies,findings};
 fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/browser-exposure.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 if(findings.length||mapsExposed)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1});
