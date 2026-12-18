import {test,expect} from '@playwright/test';
test('retired performance routes return to Events',async({page})=>{
 for(const url of ['/performances','/music','/dance']){
  await page.goto(url);
  await expect(page).toHaveURL(/\/events$/);
  await expect(page.locator('a[href="/performances"]')).toHaveCount(0);
 }
});

test('imported data renders on mobile and date-free homepage',async({page})=>{
 test.skip(process.env.TEST_IMPORTED_DATA!=='true','Requires imported data');
 await page.setViewportSize({width:390,height:844});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const url of ['/','/events','/analytics']){
  const r=await page.goto(url);expect(r?.status()).toBe(200);
  await expect(page.locator('main h1')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),url).toBe(true);
 }
 expect(errors).toEqual([]);
});
