import {test,expect} from '@playwright/test'

test('public homepage, keyboard search, archive navigation and anonymous access',async({page})=>{
 await page.goto('/')
 await expect(page.getByRole('heading',{name:'WE MAKE OUR OWN NOISE.'})).toBeVisible()
 await page.keyboard.press('Control+k')
 const dialog=page.getByRole('dialog',{name:'Search the archive'})
 await expect(dialog).toBeVisible()
 await expect(dialog.getByRole('textbox')).toBeFocused()
 await dialog.getByRole('textbox').fill('archive search')
 await expect(dialog.getByText(/No matches|unavailable/)).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(dialog).toBeHidden()
 await page.getByRole('link',{name:'Explore performances',exact:true}).click()
 await expect(page).toHaveURL(/\/performances$/)
 await expect(page.locator('main h1')).toBeVisible()
 await page.goto('/admin')
 await expect(page).toHaveURL(/\/login/)
 await page.getByRole('button',{name:'Forgot password?'}).click()
 await expect(page.getByRole('button',{name:'Send recovery link'})).toBeVisible()
})

test('mobile archive stays within viewport and supports drawer navigation',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto('/')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await page.getByRole('button',{name:'Open menu'}).click()
 const menu=page.getByRole('dialog',{name:'Navigation menu'})
 await menu.getByRole('link',{name:'Members',exact:true}).click()
 await expect(page).toHaveURL(/\/members$/)
 await expect(menu).toBeHidden()
})
test('archive sections, analytics and custom 404 render',async({page})=>{
 for (const path of ['/music','/dance','/events','/performers','/crews','/songs','/analytics']){
  const res=await page.goto(path)
  expect(res?.status(),path).toBe(200)
  await expect(page.locator('main h1')).toBeVisible()
 }
 await page.goto('/unknown-archive-page')
 await expect(page.getByRole('heading',{name:'Page unavailable'})).toBeVisible()
})
