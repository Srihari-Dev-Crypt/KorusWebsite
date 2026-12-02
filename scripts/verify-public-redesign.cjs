const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.TEST_URL||'http://localhost:3001';
 for(const route of ['/','/performances','/music','/dance','/events','/members','/members?department=dance','/members?department=pr','/songs','/crews','/performers','/analytics','/login']){
  const res=await page.goto(base+route);assert.equal(res.status(),200,route);await page.locator('main h1').waitFor();
  assert.equal(await page.locator('.pub-header').count(),1,route);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,route+' desktop overflow');
  if(route==='/'){for(const img of await page.locator('main img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(i=>i.decode());}await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:'test-results/public-home-desktop.png',fullPage:true});}
 }
 for(const width of [390,768]){await page.setViewportSize({width,height:844});await page.goto(base);await page.locator('.pub-opening h1').waitFor();for(const img of await page.locator('main img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(i=>i.decode());}await page.evaluate(()=>scrollTo(0,0));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'home '+width);await page.screenshot({path:'test-results/public-home-'+width+'.png',fullPage:true});}
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Open menu',exact:true}).click();const menu=page.getByRole('dialog',{name:'Navigation menu'});await menu.waitFor();await menu.getByRole('link',{name:'Members',exact:true}).click();await page.waitForURL('**/members');assert.equal(await menu.isVisible(),false);await page.getByText('303 members',{exact:true}).waitFor();assert.equal(await page.getByRole('columnheader',{name:'Roll number'}).count(),0);await page.screenshot({path:'test-results/public-members-mobile.png',fullPage:true});
 await page.getByRole('button',{name:'Search archive'}).click();await page.getByRole('dialog',{name:'Search the archive'}).waitFor();await page.keyboard.press('Escape');
 await page.goto(base+'/events?q=Test');const record=page.locator('.ar-records a').first();if(await record.count()){await record.click();await page.locator('.ar-back').click();await page.waitForURL('**/events?q=Test');console.log('PASS: filtered return link.');}else console.log('SKIP: filtered record return needs a matching published event.');
 await page.goto(base+'/admin');assert.ok(page.url().includes('/login'));assert.equal(errors.length,0,errors.join('\n'));console.log('PASS: public routes, desktop/mobile layout, image decoding, mobile menu, search dialog, roster privacy and anonymous admin redirect.');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});

