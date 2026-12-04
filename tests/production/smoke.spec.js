import { test, expect } from '@playwright/test'

// READ-ONLY smoke tests for the deployed app. They never create, edit or delete data.
// Run with: npm run test:production

const TABS = ['Dashboard', 'Products', 'Purchases', 'Sales', 'Movements']
const HEADINGS = {
  Dashboard: 'Low stock alerts',
  Products: 'Products',
  Purchases: 'Purchase history',
  Sales: 'Sales history',
  Movements: 'Inventory movements',
}

test.describe('Production smoke (read-only)', () => {
  test('health endpoint reports ok', async ({ request }) => {
    const res = await request.get('/api/health')
    expect(res.status()).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })

  test('state API returns the expected shape', async ({ request }) => {
    const res = await request.get('/api/state')
    expect(res.status()).toBe(200)
    const state = await res.json()
    for (const key of ['products', 'purchases', 'sales', 'movements']) expect(Array.isArray(state[key])).toBe(true)
  })

  test('app shell loads over HTTPS without console errors', async ({ page, baseURL }) => {
    expect(baseURL).toMatch(/^https:\/\//)
    const errors = []
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/')
    await expect(page).toHaveTitle('Inventory Manager')
    await expect(page.getByRole('heading', { name: /Inventory Manager/ })).toBeVisible()
    expect(errors).toEqual([])
  })

  for (const tab of TABS) {
    test(`${tab} tab renders`, async ({ page }) => {
      await page.goto('/')
      await page.getByRole('navigation').getByRole('button', { name: tab, exact: true }).click()
      await expect(page.getByRole('heading', { name: HEADINGS[tab], exact: true })).toBeVisible()
    })
  }

  test('dashboard KPI cards are populated', async ({ page }) => {
    await page.goto('/')
    for (const label of ['Products', 'Stock value', 'Total sales', 'Total purchases']) {
      await expect(page.locator('.card').filter({ hasText: label }).locator('.value')).not.toBeEmpty()
    }
  })
})
