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

test('VPCC signal: the declared transaction reaches the named broker, who confirms taking part', async ({ page }) => {
  await openSellerNotification(page, 'Thị trường BĐS\\. Vui lòng')

  const check = page.getByTestId('declaration-check')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Xác nhận và khai thông tin giao dịch')
  await expect(check).toContainText('Đồng bộ từ Hệ thống thông tin về Nhà ở và Thị trường BĐS')
  await expect(check).toContainText('CH2629710382')
  await expect(page.getByTestId('confirm-seller')).toHaveText('Tôi là chủ của BĐS trong giao dịch này')
  await page.getByTestId('confirm-seller').click()

  await expect(page.getByTestId('transaction-readonly')).toContainText('6.850.000.000')
  await expect(page.getByTestId('field-transaction-value')).toHaveCount(0)
  await expect(page.getByTestId('declaration-form')).toContainText('Đồng bộ từ Hệ thống thông tin về Nhà ở và Thị trường BĐS')
  await expect(page.getByTestId('via-broker-yes')).not.toBeChecked()
  await expect(page.getByTestId('via-broker-no')).not.toBeChecked()
  await page.getByTestId('go-review').click()
  await expect(page.getByTestId('declaration-error')).toHaveText('Chọn giao dịch có hoặc không thông qua môi giới.')

  await page.getByTestId('via-broker-yes').check()
  await expect(page.getByTestId('broker-disclaimer')).toContainText('chưa đồng nghĩa môi giới đã xác nhận tham gia')
  await page.getByTestId('broker-search').fill('quang minh')
  await page.getByTestId('broker-option-HV-MG-0208').click()
  await expect(page.getByTestId('broker-selected')).toContainText('Phạm Quang Minh')
  await page.getByTestId('go-review').click()

  await expect(page.getByTestId('review-broker')).toContainText('Phạm Quang Minh')
  await expect(page.getByTestId('submit-owner-declaration')).toBeDisabled()
  await page.getByTestId('declaration-attest').check()
  await page.getByTestId('submit-owner-declaration').click()
  await expect(page.getByTestId('declaration-success')).toContainText('Đã tiếp nhận khai báo giao dịch')
  await expect(page.getByTestId('declaration-identities')).toContainText('PLID-HN-00701')

  await page.getByTestId('declaration-back-to-inbox').click()
  await expect(page.getByTestId('role-inbox').getByRole('button', { name: /Thị trường BĐS\. Vui lòng/ })).toContainText('Đã khai báo')

  // The seller now has an ordinary transaction dossier.
  await page.getByTestId('nav-property-list').click()
  await page.getByTestId('property-row-CH2629710382').click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/ho-so\/PTID-HN-00701$/)
  await expect(page.getByTestId('object-plid')).toContainText('PLID-HN-00701')
  await expect(page.getByTestId('owner-declaration-panel')).toContainText('Chờ Môi giới xác nhận')
  await expect(page.getByTestId('declaration-summary')).toContainText('Thông tin giao dịch được khai báo')
  await expect(page.getByTestId('declaration-summary')).toContainText('Người bán')

  // Phạm Quang Minh receives the transaction with its identifiers and confirms taking part.
  await signIn(page, 'agent')
  await page.goto('/#/vai-tro/agent/thong-bao')
  await page.getByTestId('role-inbox').getByRole('button', { name: /Xác nhận tham gia giao dịch/ }).first().click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/ho-so\/PTID-HN-00701$/)
  await expect(page.getByTestId('object-npid')).toContainText('CH2629710382')
  await expect(page.getByTestId('object-ptid')).toContainText('PTID-HN-00701')
  await page.getByTestId('confirm-broker-participation').click()
  await expect(page.getByTestId('owner-declaration-panel')).toContainText('Môi giới đã xác nhận')

  // Vận hành processes it like any other transaction.
  await signIn(page, 'vmls')
  await page.goto('/#/vai-tro/vmls/ho-so/PTID-HN-00701')
  await page.getByTestId('sync-357').click()
  await page.getByTestId('advance-processing').click()
  await expect(page.getByTestId('processing-panel')).toContainText('Đã tiếp nhận hồ sơ')
})

test('VPĐKĐĐ result: opened from the overview, leaving keeps it pending, then the seller declares without a broker', async ({ page }) => {
  // Both pending invitations wait in “Yêu cầu cần xử lý” until they are declared.
  await signIn(page, 'seller')
  const tasks = page.getByTestId('dash-tasks')
  await expect(tasks.locator('[data-testid^="dash-task-NOTI-"]')).toHaveCount(2)
  await tasks.getByRole('button', { name: /Khai thông tin giao dịch/ }).click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/khai-bao\/TH-VPDK-HN-0702$/)
  await expect(page.getByTestId('declaration-check')).toContainText('Kết quả sang tên từ Cổng dịch vụ công quốc gia')

  await page.getByTestId('nav-notifications').click()
  const item = page.getByTestId('role-inbox').getByRole('button', { name: /kết quả sang tên/ })
  await expect(item).toContainText('Chờ khai báo')
  await item.click()

  await page.getByTestId('confirm-seller').click()
  // The registration result already carries the transaction; the seller only answers the broker question.
  await expect(page.getByTestId('transaction-readonly')).toContainText('Đặng Thu Phương')
  await expect(page.getByTestId('transaction-readonly')).toContainText('5.200.000.000')
  await expect(page.getByTestId('field-transaction-value')).toHaveCount(0)
  await page.getByTestId('via-broker-no').check()
  await expect(page.getByTestId('broker-section')).toHaveCount(0)
  await page.getByTestId('go-review').click()
  await expect(page.getByTestId('review-broker')).toHaveText('Không thông qua môi giới')
  await page.getByTestId('declaration-attest').check()
  await page.getByTestId('submit-owner-declaration').click()
  await expect(page.getByTestId('declaration-success')).toBeVisible()

  await page.goto('/#/tong-quan')
  await expect(page.getByTestId('dash-task-NOTI-TH-VPDK-HN-0702')).toHaveCount(0)
  await expect(page.getByTestId('dash-transaction-PTID-HN-00702').first()).toContainText('Người bán khai báo giao dịch')
  await expect(page.getByTestId('dash-task-NOTI-TH-357-HN-0701')).toContainText('Xác nhận và khai giao dịch')
})

test('seller can reject a signal, and Vận hành resets it to waiting', async ({ page }) => {
  await openSellerNotification(page, 'Thị trường BĐS\\. Vui lòng')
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

  await openSellerNotification(page, 'Thị trường BĐS\\. Vui lòng')
  await expect(page.getByTestId('confirm-seller')).toBeVisible()
})
