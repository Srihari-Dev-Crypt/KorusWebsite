import {test,expect} from '@playwright/test';
test('requests containing cookies reach the application',async({request})=>{
 for(const path of ['/','/login','/admin']){
  const response=await request.get(path,{headers:{Cookie:'korus-theme=dark'}});
  expect(response.status()).toBe(200);
  expect(await response.text()).not.toContain('Worker threw exception');
 }
});
