import {test,expect} from '@playwright/test';
test.skip(process.env.TEST_IMPORTED_DATA!=='true','Requires the user-authorized Performances.docx dataset.');

test('performance cards lead to separate event and crew collections',async({page})=>{
 await page.goto('/performances');
 await page.getByRole('link',{name:/01.*Music/}).click();
 await expect(page).toHaveURL(/\/music$/);
 await expect(page.getByText('37 performances',{exact:true})).toBeVisible();
 await expect(page.locator('.performance-group summary').filter({hasText:'Navarasa'})).toHaveCount(0);
 const mun=page.locator('.performance-event').filter({has:page.getByRole('heading',{name:'MUN Inauguration',exact:true})});
 const klavier=mun.locator('.performance-group').filter({has:page.locator('summary strong').filter({hasText:'Klavier'})});
 await klavier.locator('summary').click();
 await expect(klavier.getByRole('heading',{name:'Crew members'})).toBeVisible();
 await klavier.getByRole('link',{name:'Bang Bang ↗',exact:true}).click();
 await expect(page.locator('.performance-credits strong')).toHaveText(['Karwaan','Individual Music','Klavier']);
 await expect(page.locator('time')).toHaveCount(0);
 await page.goto('/dance');
 await expect(page.getByText('29 performances',{exact:true})).toBeVisible();
 await expect(page.locator('.performance-group summary').filter({hasText:'Klavier'})).toHaveCount(0);
 const sharod=page.locator('.performance-event').filter({has:page.getByRole('heading',{name:'Sharod Agomoni',exact:true})});
 await sharod.getByText('Navarasa',{exact:true}).click();
 await expect(sharod.getByText('Set description: Multiple songs based on Durga Puja')).toBeVisible();
});

test('imported data renders on mobile and date-free homepage',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const url of ['/','/music','/dance','/events','/analytics']){
  const r=await page.goto(url);expect(r?.status()).toBe(200);
  await expect(page.locator('main h1')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),url).toBe(true);
 }
 expect(errors).toEqual([]);
});
