import {test,expect} from '@playwright/test';
test('homepage poster responds and keeps archive links and Back usable',async({page})=>{
 await page.goto('/');await page.waitForLoadState('networkidle');
 const headline=page.getByRole('heading',{name:'We make our own noise.'});
 await expect(headline).toBeVisible();
 const box=await headline.boundingBox();
 await page.mouse.move(box!.x+box!.width*.8,box!.y+box!.height*.6);
 await expect.poll(()=>headline.evaluate(e=>e.style.getPropertyValue('--echo-x'))).not.toBe('');
 const music=page.locator('.pub-home .pub-event-photo').first();
 await music.focus();await music.press('Enter');
 await expect(page).toHaveURL(/\/events$/);
 await page.goBack();await expect(headline).toBeVisible();
 expect(await headline.evaluate(e=>e.getAnimations({subtree:true}).length)).toBe(0);
});
test('mobile reduced-motion homepage has readable one-tap choices',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');await expect(page.locator('.concert-headline')).toBeVisible();
 expect(await page.locator('.concert-echo').evaluate(e=>getComputedStyle(e).display)).toBe('none');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('.pub-home .pub-event-photo').last().click();await expect(page).toHaveURL(/\/events$/);
});
test('headline and archive links work without JavaScript',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();
 await page.goto(baseURL!+'/');await expect(page.locator('.concert-headline')).toBeVisible();
 await page.locator('.pub-home .pub-event-photo').first().click();await expect(page).toHaveURL(/\/events$/);
 await expect(page.locator('main h1')).toBeVisible();
 await context.close();
});
