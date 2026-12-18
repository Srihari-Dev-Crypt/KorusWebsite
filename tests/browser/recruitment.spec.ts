import {test,expect} from '@playwright/test';
const announcement={headline:'WE ARE RECRUITING SOON!',body:'Your next stage. Your next crew. Stay tuned.',announcement_version:1};
test('dismissal survives reload, manual reopening and reannouncement work',async({page})=>{
 let version=1;
 await page.route('**/api/recruitment',r=>r.fulfill({json:{announcement:{...announcement,announcement_version:version}}}));
 await page.goto('/');
 const pass=page.getByRole('dialog',{name:announcement.headline});
 await expect(pass).toBeVisible({timeout:15000});
 await expect(page.getByRole('button',{name:'Close recruitment announcement'})).toBeFocused();
 const opened=page.waitForEvent('popup');
 await page.getByRole('link',{name:'Continue exploring'}).click();
 const drive=await opened;
 await expect(drive).toHaveURL(/\/recruitment$/);
 await expect(drive.getByRole('link',{name:'Register Now'})).toHaveAttribute('href','https://forms.gle/Qie2u8QQ4NRThEEm9');
 await expect(drive.getByRole('dialog')).toHaveCount(0);
 await drive.close();
 await page.reload();await expect(page.locator('.desktop-recruitment')).toBeVisible();await expect(pass).not.toBeVisible();
 await page.locator('.desktop-recruitment').click();await expect(pass).toBeVisible();await page.keyboard.press('Escape');
 version=2;await page.evaluate(()=>window.dispatchEvent(new Event('korus:archive-change')));await expect(pass).toBeVisible();
 await page.screenshot({path:'test-results/recruitment-desktop.png'});
});
test('mobile menu reopens pass, reduced motion and login exclusion',async({page})=>{
 await page.setViewportSize({width:320,height:568});await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/api/recruitment',r=>r.fulfill({json:{announcement}}));await page.goto('/events');
 const pass=page.locator('.recruitment-dialog');await expect(pass).toBeVisible();
 expect(await pass.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
 expect(await pass.evaluate(e=>e.getAnimations().length)).toBe(0);
 await page.screenshot({path:'test-results/recruitment-mobile.png'});
 await page.getByRole('button',{name:'Close recruitment announcement'}).click();
 await page.getByRole('button',{name:'Open menu'}).click();await page.getByRole('button',{name:'Recruitment · Apply now'}).click();await expect(pass).toBeVisible();
 await page.keyboard.press('Escape');expect(await page.locator('html').evaluate(e=>e.style.overflow)).not.toBe('hidden');
 await page.goto('/login');await expect(pass).toHaveCount(0);
});
test('disabled and unavailable announcements never block browsing',async({page})=>{
 await page.route('**/api/recruitment',r=>r.fulfill({json:{announcement:null}}));await page.goto('/');await expect(page.locator('.recruitment-dialog')).not.toBeVisible();await expect(page.locator('.recruitment-entry')).toHaveCount(0);
});
