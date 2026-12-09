import { expect, test } from '@playwright/test'

test('iHanoi mở HNRE ở ô ứng dụng liên kết thứ tư và Back quay lại iHanoi', async ({ page }) => {
  await page.goto('/ihanoi')
  await expect(page).toHaveTitle('Trang chủ — Cổng công dân Hà Nội | iHanoi')

  const cards = page.locator('.linked-section article')
  await expect(cards.locator('h3')).toHaveText(['Hanoi Next', 'Trường học số Quốc gia', 'HanoiGo', 'HNRE'])
  const tops = await cards.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)))
  expect(new Set(tops).size).toBe(1)

  await page.getByTestId('ihanoi-open-hnre').click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page).toHaveTitle('HNRE | Hạ tầng giao dịch Bất động sản Hà Nội')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL(/\/ihanoi$/)
  await expect(page.getByTestId('ihanoi-open-hnre')).toBeVisible()
})

test('ứng dụng liên kết xuống hàng trên điện thoại và không tràn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/ihanoi')

  const cards = page.locator('.linked-section article')
  await expect(cards.nth(3).locator('h3')).toHaveText('HNRE')
  const widths = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }))
  expect(widths.document).toBeLessThanOrEqual(widths.viewport)
  const lefts = await cards.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().left)))
  expect(new Set(lefts).size).toBe(1)
})
