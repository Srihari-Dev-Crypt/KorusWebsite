const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
require('node:fs').mkdirSync('.tmp',{recursive:true});
const baseURL=process.env.TEST_APP_URL||'http://127.0.0.1:3000';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const errors=[];
async function fresh(options={}){const c=await browser.newContext(options);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.route('**/api/recruitment',r=>r.fulfill({json:{announcement:{headline:'WE ARE RECRUITING SOON!',body:'Stay tuned.',announcement_version:987654}}}));return [c,p]}
let [c,p]=await fresh();await p.goto(baseURL);await p.waitForLoadState('networkidle');await c.close();
[c,p]=await fresh({viewport:{width:1440,height:960}});await p.goto(baseURL);await p.locator('.site-entrance[open]').waitFor();await p.waitForTimeout(1000);await p.screenshot({path:'.tmp/entrance-desktop.png'});assert.equal(await p.locator('.recruitment-dialog[open]').count(),0);await p.locator('.site-entrance').waitFor({state:'detached'});await p.waitForTimeout(400);assert.equal(await p.locator('.recruitment-dialog[open]').count(),0);await p.locator('.recruitment-dialog[open]').waitFor();await p.keyboard.press('Escape');await p.reload();await p.waitForLoadState('networkidle');assert.equal(await p.locator('.site-entrance').count(),0);assert.equal(await p.locator('.recruitment-dialog[open]').count(),0);assert.notEqual(await p.evaluate(()=>document.documentElement.style.overflow),'hidden');await c.close();console.log('PASS sequence, recruitment delay, dismissal, refresh');
[c,p]=await fresh({viewport:{width:390,height:844}});await p.goto(baseURL);await p.locator('.site-entrance[open]').waitFor();await p.waitForTimeout(850);await p.screenshot({path:'.tmp/entrance-mobile.png'});await p.getByRole('button',{name:'Skip intro'}).click();await p.locator('.site-entrance').waitFor({state:'detached'});assert.notEqual(await p.evaluate(()=>document.documentElement.style.overflow),'hidden');await c.close();console.log('PASS mobile and skip');
for(const mode of ['reduced','failed','slow','storage']){
[c,p]=await fresh(mode==='reduced'?{reducedMotion:'reduce'}:{});
if(mode==='failed')await p.route('**/images/entrance/**',r=>r.abort());
if(mode==='slow')await p.route('**/images/entrance/**',async r=>{await new Promise(x=>setTimeout(x,1500));await r.continue().catch(()=>{})});
if(mode==='storage')await p.addInitScript(()=>{Storage.prototype.getItem=()=>{throw Error('blocked')};Storage.prototype.setItem=()=>{throw Error('blocked')}});
await p.goto(baseURL);await p.waitForTimeout(5000);assert.equal(await p.locator('.site-entrance').count(),0);await p.keyboard.press('Escape');assert.notEqual(await p.evaluate(()=>document.documentElement.style.overflow),'hidden');await c.close();console.log('PASS '+mode);
}
[c,p]=await fresh();await p.goto(baseURL+'/performances');await p.waitForLoadState('networkidle');assert.equal(await p.locator('.site-entrance').count(),0);await p.keyboard.press('Escape');await p.getByRole('link',{name:'KORUS home'}).click();await p.waitForTimeout(1200);assert.equal(await p.locator('.site-entrance').count(),0);await c.close();console.log('PASS direct link and internal navigation');
[c,p]=await fresh({javaScriptEnabled:false});await p.goto(baseURL);assert.equal(await p.locator('.site-entrance').count(),0);assert(await p.locator('h1').isVisible());await c.close();console.log('PASS no JavaScript');
assert.deepEqual(errors,[]);await browser.close();console.log('ALL PASS; no browser errors');
})().catch(e=>{console.error(e);process.exit(1)});
