import {test,expect} from '@playwright/test';
test('published announcement endpoint and admin access boundary',async({request,page})=>{
 const response=await request.get('/api/recruitment');expect(response.status()).toBe(200);expect(response.headers()['cache-control']).toContain('no-store');
 const payload=await response.json();expect(payload.announcement.headline).toBe('WE ARE RECRUITING SOON!');expect(Object.keys(payload.announcement).sort()).toEqual(['announcement_version','body','headline']);
 await page.goto('/admin/recruitment');await expect(page).toHaveURL(/\/login/);await expect(page.getByText('PRIVATE DRAFT',{exact:true})).toHaveCount(0);
});
