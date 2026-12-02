import {test,expect} from '@playwright/test';

test('CSP prevents an injected inline script from executing',async({page})=>{
 // Inject into the parsed response, not DevTools' privileged execution context.
 await page.route('**/login',async route=>{
  const response=await route.fetch();
  const body=(await response.text()).replace('<head>','<head><script>document.documentElement.dataset.securityProbe="executed"</script>');
  expect(body).toContain('dataset.securityProbe');
  await route.fulfill({response,body});
 });
 await page.goto('/login');
 expect(await page.locator('html').getAttribute('data-security-probe')).toBeNull();
 await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeEnabled();
});

test('missing and hostile origins cannot submit mutations',async({request})=>{
 for(const path of ['/admin/photo','/admin/members','/admin/settings']){
  for(const headers of [{},{Origin:'https://attacker.invalid'}] as Record<string,string>[]){
   const response=await request.post(path,{headers,maxRedirects:0});
   expect(response.status(),path).toBe(403);
  }
 }
});

test('malformed auth cookies cannot grant admin access or crash the Worker',async({request})=>{
 const response=await request.get('/admin',{
  headers:{Cookie:'sb-kclkuhijyssaymnvvufw-auth-token=base64-eyJhY2Nlc3NfdG9rZW4iOiJub3QtYS1qd3QifQ'},
 });
 expect(response.status()).toBe(200);
 expect(new URL(response.url()).pathname).toBe('/login');
 expect(await response.text()).not.toContain('Worker threw exception');
});

test('script markup in archive search stays inert',async({page})=>{
 await page.goto('/');
 await page.keyboard.press('Control+k');
 const dialog=page.getByRole('dialog',{name:'Search the archive'});
 await dialog.getByRole('textbox').fill('<img src=x onerror="document.body.dataset.injected=1">');
 await expect(dialog.getByText(/No matches|unavailable/)).toBeVisible();
 expect(await page.locator('body').getAttribute('data-injected')).toBeNull();
});
