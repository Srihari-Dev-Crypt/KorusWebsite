import { expect, test } from '@playwright/test'

for (const width of [390, 1440]) {
  test('Booking recovery accepts an approved external address at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 })
    let recipient = ''
    await page.route('**/auth/v1/recover**', route => {
      recipient = route.request().postDataJSON().email
      return route.fulfill({ json: {} })
    })
    await page.goto('/practice/login')
    await page.getByRole('link', { name: 'Forgot password?' }).click()
    await page.getByLabel('Email address').fill('External.Lead@example.org')
    await page.getByRole('button', { name: 'Send recovery link' }).click()
    await expect(page.locator('form').getByRole('status')).toContainText('If your account is eligible')
    expect(recipient).toBe('external.lead@example.org')
    await page.getByRole('link', { name: 'Back to Book a Slot' }).click()
    await expect(page.getByRole('heading', { name: 'Practice sign in' })).toBeVisible()
  })
}
