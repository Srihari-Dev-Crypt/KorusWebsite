import {test,expect} from '@playwright/test';
test.skip(process.env.TEST_IMPORTED_DATA!=='true','Requires imported performance records.');
test('songs follow performance departments and shared songs appear in both',async({page})=>{
 for(const department of ['music','dance']){
  await page.goto(`/songs?department=${department}&q=Malhari`);
  await expect(page.getByRole('heading',{name:`Songs used in ${department==='music'?'Music':'Dance'}`})).toBeVisible();
  await expect(page.locator('.ar-record-name strong',{hasText:'Malhari'})).toHaveCount(1);
 }
 await page.getByRole('navigation',{name:'Song departments'}).getByRole('link',{name:'Music',exact:true}).click();
 await expect(page).toHaveURL(/department=music.*q=Malhari/);
 for(const [department,song,count] of [['music','Ante Up',0],['dance','Ante Up',1],['dance','Aadat Se Majboor',0],['music','Aadat Se Majboor',1]] as const){
  await page.goto(`/songs?department=${department}&q=${encodeURIComponent(song)}`);
  await expect(page.locator('.ar-record-name strong',{hasText:song})).toHaveCount(count);
  await expect(page.locator('input[name="department"]')).toHaveValue(department);
 }
});
