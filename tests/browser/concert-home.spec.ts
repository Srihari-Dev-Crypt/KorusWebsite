import {test,expect} from '@playwright/test';
test('crew collection responds and keeps archive links and Back usable',async({page})=>{
 await page.goto('/');
 const headline=page.locator('.disc-show h1');
 await expect(headline).toBeVisible();
 await page.getByRole('button',{name:'Pause rotation'}).click();
 const first=await headline.innerText();
 await page.getByRole('button',{name:'Next crew'}).click();
 await expect(headline).not.toHaveText(first,{useInnerText:true});
 const music=page.locator('.pub-home .pub-event-photo').first();
 await music.focus();await music.press('Enter');
 await expect(page).toHaveURL(/\/events$/);
 await page.goBack();await expect(headline).toBeVisible();
 await expect(page.locator('.disc-show')).toHaveAttribute('data-open','false');
});
test('mobile reduced-motion homepage has readable one-tap choices',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');await expect(page.locator('.disc-show h1')).toBeVisible();
 await expect(page.locator('.disc-show')).toHaveAttribute('data-play','false');
 await expect(page.getByRole('button',{name:'Pause rotation'})).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('.pub-home .pub-event-photo').last().click();await expect(page).toHaveURL(/\/events$/);
});
test('headline and archive links work without JavaScript',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();
 await page.goto(baseURL!+'/');await expect(page.locator('.disc-show h1')).toBeVisible();
 await page.locator('.pub-home .pub-event-photo').first().click();await expect(page).toHaveURL(/\/events$/);
 await expect(page.locator('main h1')).toBeVisible();
 await context.close();
});
