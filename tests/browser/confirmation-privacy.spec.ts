import {test,expect} from '@playwright/test'

test('expired confirmation redirects are private and omit the referrer', async ({request})=>{
  const res=await request.get('/auth/confirm',{maxRedirects:0})
  expect(res.status()).toBe(307)
  expect(res.headers()['location']).toMatch(/\/login\?notice=expired$/)
  expect(res.headers()['cache-control']).toContain('no-store')
  expect(res.headers()['referrer-policy']).toBe('no-referrer')
})
