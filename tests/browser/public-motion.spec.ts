import {test,expect} from '@playwright/test';
// Recruitment has its own suite. Keep its modal from covering department links.
test.beforeEach(async({page})=>{
 await page.route('**/api/recruitment',route=>route.fulfill({json:{announcement:null}}));
});
test('animated department navigation remain usable',async({page})=>{
 await page.goto('/songs?department=music');
 const tabs=page.getByRole('navigation',{name:'Song departments'});
 await tabs.getByRole('link',{name:'Dance',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Songs used in Dance'})).toBeVisible();
 await expect(tabs).toHaveAttribute('data-selected','dance');
 await page.goBack();
 await expect(tabs).toHaveAttribute('data-selected','music');
});
test('reduced motion removes animated feedback on mobile',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.setViewportSize({width:390,height:844});
 await page.goto('/songs');
 const marker=page.locator('.department-indicator');await expect(marker).toBeVisible();
 expect(await marker.evaluate(e=>getComputedStyle(e).transitionDuration)).toBe('0s');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.goto('/');await expect(page.locator('.disc-show h1')).toBeVisible();
 await page.locator('.pub-section-head').first().scrollIntoViewIfNeeded();
 expect(await page.locator('.pub-section-head').first().evaluate(e=>e.getAnimations().length)).toBe(0);
});
