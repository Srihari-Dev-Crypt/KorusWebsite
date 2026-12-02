const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const base=process.env.TEST_URL||'http://localhost:3000';
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/members?department=pr');
  await page.getByText('42 members',{exact:true}).waitFor();
  for(const [domain,count] of [['R&D',22],['Operations',14],['Photography',5],['GD',2]]){
   await page.getByRole('navigation',{name:'Filter by domain'}).getByRole('link',{name:new RegExp('^'+domain)}).click();
   await page.getByRole('heading',{name:domain,exact:true}).waitFor();
   await page.getByText(count+' members',{exact:true}).waitFor();
   assert.equal(await page.locator('tbody tr').count(),count);
   for(const role of await page.locator('tbody td:nth-child(2)').allTextContents())assert.ok(role.includes(domain));
   assert.equal(await page.getByRole('columnheader',{name:'Roll number'}).count(),0);
  }
  await page.getByRole('navigation',{name:'Filter by domain'}).getByRole('link',{name:'All domains',exact:true}).click();
  await page.getByText('42 members',{exact:true}).waitFor();
  await page.getByRole('textbox',{name:'Search members by name'}).fill('Astik');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await page.getByText('1 member matching your search',{exact:true}).waitFor();
  const row=await page.locator('tbody').innerText();
  assert.ok(row.includes('Operations')&&row.includes('Photography'));
  await page.getByRole('link',{name:'Clear search'}).click();
  await page.getByText('42 members',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:'test-results/pr-members-mobile.png'});
  const context=await browser.newContext();const other=await context.newPage();
  await other.goto(base+'/members?department=pr');await other.getByText('42 members',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: PR domain filters/counts, multiple roles, search/reset, public roll privacy, mobile width and independent browser persistence.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
