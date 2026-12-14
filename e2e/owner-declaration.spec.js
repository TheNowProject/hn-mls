import { expect, test } from '@playwright/test'
import { signIn } from './demoAuth.js'

async function openSellerNotification(page, text) {
  await signIn(page, 'seller')
  await expect(page.getByTestId('dash-notifications')).toContainText('2')
  await page.getByTestId('dash-notifications').click()
  const item = page.getByTestId('role-inbox').getByRole('button', { name: new RegExp(text) })
  await expect(item).toContainText('Chờ khai báo')
  await item.click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/khai-bao\//)
}

test('VPCC signal: seller declares a transaction through a broker found on HNRE', async ({ page }) => {
  await openSellerNotification(page, 'hệ thống 357')

  const check = page.getByTestId('declaration-check')
  await expect(check).toContainText('Hệ thống 357 / VPCC')
  await expect(check).toContainText('NPID-HN-10701')
  await expect(check).toContainText('Không có, không cần tạo')
  await page.getByTestId('confirm-seller').click()

  await expect(page.getByTestId('field-transaction-value')).toHaveValue('6,850,000,000')
  await expect(page.getByTestId('declaration-form')).toContainText('Từ Hệ thống 357 / VPCC')
  await expect(page.getByTestId('via-broker-yes')).not.toBeChecked()
  await expect(page.getByTestId('via-broker-no')).not.toBeChecked()
  await page.getByTestId('go-review').click()
  await expect(page.getByTestId('declaration-error')).toHaveText('Chọn giao dịch có hoặc không thông qua môi giới.')

  await page.getByTestId('via-broker-yes').check()
  await expect(page.getByTestId('broker-disclaimer')).toContainText('chưa đồng nghĩa môi giới đã xác nhận tham gia')
  await page.getByTestId('broker-search').fill('thu trang')
  await page.getByTestId('broker-option-HV-MG-0315').click()
  await expect(page.getByTestId('broker-selected')).toContainText('Lê Thu Trang')
  await page.getByTestId('go-review').click()

  await expect(page.getByTestId('review-broker')).toContainText('Lê Thu Trang')
  await expect(page.getByTestId('submit-owner-declaration')).toBeDisabled()
  await page.getByTestId('declaration-attest').check()
  await page.getByTestId('submit-owner-declaration').click()
  await expect(page.getByTestId('declaration-success')).toContainText('Đã tiếp nhận khai báo giao dịch')

  await page.getByTestId('declaration-back-to-inbox').click()
  await expect(page.getByTestId('role-inbox').getByRole('button', { name: /hệ thống 357/ })).toContainText('Đã khai báo')
})

test('VPĐKĐĐ result: opened from the overview, leaving keeps it pending, then the seller declares without a broker', async ({ page }) => {
  // Both pending invitations wait in “Yêu cầu cần xử lý” until they are declared.
  await signIn(page, 'seller')
  const tasks = page.getByTestId('dash-tasks')
  await expect(tasks.locator('[data-testid^="dash-task-NOTI-"]')).toHaveCount(2)
  await tasks.getByRole('button', { name: /Khai thông tin giao dịch/ }).click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/khai-bao\/TH-VPDK-HN-0702$/)
  await expect(page.getByTestId('declaration-check')).toContainText('Kết quả sang tên từ VPĐKĐĐ')

  await page.getByTestId('nav-notifications').click()
  const item = page.getByTestId('role-inbox').getByRole('button', { name: /kết quả sang tên/ })
  await expect(item).toContainText('Chờ khai báo')
  await item.click()

  await page.getByTestId('confirm-seller').click()
  await expect(page.getByTestId('field-buyer-name')).toHaveValue('Đặng Thu Phương')
  await expect(page.getByTestId('field-transaction-value')).toHaveValue('')
  await page.getByTestId('field-transaction-date').fill('2026-11-20')
  await page.getByTestId('field-transaction-value').fill('5200000000')
  await page.getByTestId('via-broker-no').check()
  await expect(page.getByTestId('broker-section')).toHaveCount(0)
  await page.getByTestId('go-review').click()
  await expect(page.getByTestId('review-broker')).toHaveText('Không thông qua môi giới')
  await page.getByTestId('declaration-attest').check()
  await page.getByTestId('submit-owner-declaration').click()
  await expect(page.getByTestId('declaration-success')).toBeVisible()

  await page.goto('/#/tong-quan')
  await expect(page.getByTestId('dash-task-NOTI-TH-VPDK-HN-0702')).toHaveCount(0)
  await expect(page.getByTestId('dash-task-NOTI-TH-357-HN-0701')).toContainText('Xác nhận và khai giao dịch')
})

test('seller can reject a signal, and Vận hành resets it to waiting', async ({ page }) => {
  await openSellerNotification(page, 'hệ thống 357')
  await page.getByTestId('report-mismatch').click()
  await page.getByLabel('Tôi không phải người bán trong giao dịch này').check()
  await page.getByTestId('submit-mismatch').click()
  await expect(page.getByTestId('mismatch-sent')).toContainText('không có giao dịch nào được khai báo')

  await signIn(page, 'vmls')
  await page.goto('/#/vai-tro/vmls/tin-hieu-nguon')
  await expect(page.getByTestId('signal-vpcc357')).toContainText('Đã phản hồi sai thông tin')
  await page.getByTestId('reset-signals').click()
  await expect(page.getByTestId('signal-vpcc357')).toContainText('Chờ khai báo')
  await expect(page.getByTestId('reset-signals')).toBeDisabled()

  await openSellerNotification(page, 'hệ thống 357')
  await expect(page.getByTestId('confirm-seller')).toBeVisible()
})
