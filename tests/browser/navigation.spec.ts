import {test,expect} from '@playwright/test';
// Navigation is tested independently; recruitment lifecycle has its own suite.
test.beforeEach(async({page})=>{await page.route('**/api/recruitment',r=>r.fulfill({json:{announcement:null}}))});

test('desktop navigation stays pinned and preserves nested route state',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/music');
 const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
 await expect(nav.getByRole('link',{name:'Performances',exact:true})).toHaveAttribute('aria-current','page');
 await page.evaluate(()=>window.scrollTo(0,500));
 await expect(page.locator('.pub-header')).toHaveAttribute('data-compact','true');
 expect((await page.locator('.pub-header').boundingBox())?.y).toBe(0);
 await nav.getByRole('link',{name:'Events',exact:true}).click();
 await expect(page).toHaveURL(/\/events$/);
 await page.goBack();
 await expect(nav.getByRole('link',{name:'Performances',exact:true})).toHaveAttribute('aria-current','page');
});

test('mobile menu restores focus, hands off search and navigates',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 const open=page.getByRole('button',{name:'Open menu'}),menu=page.getByRole('dialog',{name:'Navigation menu'});
 await open.click();await expect(menu).toBeVisible();
 await expect(page.getByRole('button',{name:'Close menu'})).toBeFocused();
 expect(await page.locator('html').evaluate(e=>e.style.overflow)).toBe('hidden');
 await page.keyboard.press('Escape');await expect(menu).not.toBeVisible();await expect(open).toBeFocused();
 await open.click();await menu.getByRole('button',{name:'Search archive'}).click();
 await expect(menu).not.toBeVisible();await expect(page.getByRole('dialog',{name:'Search the archive'})).toBeVisible();
 await page.getByRole('button',{name:'Close search'}).click();
 await open.click();await menu.getByRole('link',{name:'Members',exact:true}).click();
 await expect(page).toHaveURL(/\/members$/);await expect(menu).not.toBeVisible();
 expect(await page.locator('html').evaluate(e=>e.style.overflow)).not.toBe('hidden');
});

test('reduced motion and narrow screens keep navigation usable',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:320,height:568});await page.goto('/');
 await page.getByRole('button',{name:'Open menu'}).click();
 const menu=page.getByRole('dialog',{name:'Navigation menu'});
 expect(await menu.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
 await menu.getByRole('link',{name:'Performances',exact:true}).focus();
 expect(await menu.locator('.letter-track').evaluateAll(es=>es.flatMap(e=>e.getAnimations()).length)).toBe(0);
 await page.screenshot({path:'test-results/navigation-mobile.png'});
});
