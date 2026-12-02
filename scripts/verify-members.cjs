const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try {
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  const page=await context.newPage();
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  const base=process.env.TEST_URL||'http://localhost:3000';
  const response=await page.goto(base+'/members');
  assert.equal(response.status(),200);
  await page.getByRole('heading',{name:'Music members',exact:true}).waitFor();
  assert.match(await page.locator('.member-results').innerText(),/303 members/);
  assert.equal(await page.getByRole('columnheader',{name:'Roll number'}).count(),0);
  for(const [crew,count] of [['Infinity',46],['Karwaan',50],['Klavier',112],['Individual',96]]){
   await page.getByRole('navigation',{name:'Filter by crew'}).getByRole('link',{name:new RegExp('^'+crew)}).click();
   await page.getByRole('heading',{name:crew,exact:true}).waitFor();
   assert.match(await page.locator('.member-results').innerText(),new RegExp(count+' members'));
   assert.equal(await page.locator('tbody tr').count(),Math.min(count,50));
   for(const cell of await page.locator('tbody tr td:nth-child(2)').allTextContents()) assert.ok(cell.includes(crew));
  }
  await page.getByRole('navigation',{name:'Members pages'}).getByRole('link',{name:'Next'}).click();
  await page.getByText('Page 2 of 2',{exact:true}).waitFor();
  assert.equal(await page.locator('tbody tr').count(),46);
  await page.getByRole('navigation',{name:'Filter by crew'}).getByRole('link',{name:'All crews',exact:true}).click();
  await page.getByRole('heading',{name:'Music members',exact:true}).waitFor();
  await page.getByRole('textbox',{name:'Search members by name'}).fill('Anushka Chatterjee');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await page.getByText('1 member matching your search',{exact:true}).waitFor();
  assert.match(await page.locator('tbody').innerText(),/Klavier/);
  assert.match(await page.locator('tbody').innerText(),/Individual/);
  await page.getByRole('link',{name:'Clear search'}).click();
  await page.getByText('303 members',{exact:true}).waitFor();
  assert.equal(await page.getByRole('textbox',{name:'Search members by name'}).inputValue(),'');
  await page.screenshot({path:'test-results/members-crews-desktop.png'});
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:'test-results/members-crews-mobile.png'});
  const fresh=await browser.newContext();
  const other=await fresh.newPage();
  await other.goto(base+'/members?department=music&crew=Infinity');
  await other.getByText('46 members',{exact:true}).waitFor();
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('PASS: four crew filters/counts, pagination, search, multiple crews, public roll privacy, mobile width, independent browser persistence; no page errors.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
