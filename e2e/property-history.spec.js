import { expect, test } from '@playwright/test'

async function resetDemo(page) {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
}

async function openRole(page, roleId) {
  await page.goto(`/#/vai-tro/${roleId}/cong-viec`)
  await expect(page.getByTestId('app-shell')).toBeVisible()
}

async function switchRole(page, roleId) {
  await page.getByTestId('role-switcher').selectOption(roleId)
  await expect(page).toHaveURL(new RegExp(`#/vai-tro/${roleId}/cong-viec$`))
}

async function submitDeclaration(page) {
  await openRole(page, 'agent')
  await page.getByTestId('request-seller-confirmation').click()
  await switchRole(page, 'seller')
  await page.getByRole('checkbox', {
    name: /Tôi đã kiểm tra Bất động sản, người đại diện, phạm vi và thời hạn/,
  }).check()
  await page.getByTestId('confirm-representation').click()
  await page.getByRole('checkbox', {
    name: /Tôi đã kiểm tra và xác nhận các thông tin được chia sẻ/,
  }).check()
  await page.getByTestId('confirm-listing-sharing').click()
  await switchRole(page, 'agent')
  await page.getByTestId('publish-to-housenow').click()
  await page.getByLabel('Hợp đồng chuyển nhượng đã công chứng').setInputFiles({
    name: 'hop-dong-chuyen-nhuong-cong-chung.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7 fixture'),
  })
  await page.getByTestId('submit-transaction-declaration').click()
  await expect(page.getByTestId('object-ptid')).toContainText('PTID-HN-00062')
}

async function expectOverview(page) {
  await expect(page.getByTestId('workspace-overview-tab')).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByTestId('workspace-overview-panel')).toBeVisible()
  await expect(page.getByTestId('property-history-panel')).toBeHidden()
}

async function expectHistory(page) {
  await expect(page.getByTestId('workspace-property-history-tab')).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByTestId('property-history-panel')).toBeVisible()
  await expect(page.getByTestId('workspace-overview-panel')).toBeHidden()
}

async function exerciseHistoryTabs(page) {
  const overviewTab = page.getByTestId('workspace-overview-tab')
  const historyTab = page.getByTestId('workspace-property-history-tab')

  await expect(page.locator('#workspace-overview-panel')).toHaveCount(1)
  await expect(page.locator('#workspace-property-history-panel')).toHaveCount(1)
  await expectOverview(page)

  await historyTab.click()
  await expectHistory(page)
  await overviewTab.click()
  await expectOverview(page)

  await overviewTab.focus()
  await overviewTab.press('ArrowRight')
  await expect(historyTab).toBeFocused()
  await expectHistory(page)
  await historyTab.press('ArrowLeft')
  await expect(overviewTab).toBeFocused()
  await expectOverview(page)

  await historyTab.focus()
  await historyTab.press('Enter')
  await expectHistory(page)
  await overviewTab.focus()
  await overviewTab.press('Space')
  await expectOverview(page)
}

test.beforeEach(async ({ page }) => {
  await resetDemo(page)
})

test('public landing không hiển thị lịch sử Bất động sản', async ({ page }) => {
  await expect(page.getByTestId('landing-page')).toBeVisible()
  await expect(page.getByTestId('workspace-property-history-tab')).toHaveCount(0)
  await expect(page.getByTestId('property-history-panel')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText('SAMPLE-TRANSFER-2014-0918')
  await expect(page.locator('body')).not.toContainText('LOAN-HISTORY-PT-2024-002')
})

test('workspace dùng fixture gọn cho một mua bán, một chuyển nhượng và một thế chấp vay', async ({ page }) => {
  await openRole(page, 'agent')
  await page.getByTestId('workspace-property-history-tab').click()

  const panel = page.getByTestId('property-history-panel')
  await expectHistory(page)
  await expect(panel.getByText('NPID-HN-10421', { exact: true })).toBeVisible()
  await expect(page.getByTestId('property-history-transfers')).toContainText('2 bản ghi')
  await expect(page.getByTestId('property-history-transfers')).toContainText('HĐMB-MẪU-2014-0918')
  await expect(page.getByTestId('property-history-transfers')).toContainText('HĐCN-MẪU-2020-0625')
  await expect(page.getByTestId('property-history-security-interests')).toContainText('1 bản ghi')
  await expect(page.getByTestId('property-history-security-interests')).toContainText('Đang hiệu lực')
  await expect(page.getByTestId('property-history-loans')).toContainText('1 bản ghi')
  await expect(page.getByTestId('property-history-loans')).toContainText('Vay thế chấp')
  await expect(page.getByTestId('property-history-loans')).not.toContainText('tái cấp vốn')
  await expect(panel.locator('.v5-history-source')).toHaveCount(4)
  await expect(panel.locator('.v5-history-source').first()).toContainText('Bộ dữ liệu mẫu')
  await expect(panel.locator('.v5-history-source').first()).toContainText('Cập nhật nguồn')
  await expect(panel.locator('.v5-history-source').first()).toContainText('VMLS tiếp nhận')

  const tabRelationshipsAreValid = await page.getByRole('tab').evaluateAll((tabs) => tabs.every(
    (tab) => Boolean(document.getElementById(tab.getAttribute('aria-controls'))),
  ))
  expect(tabRelationshipsAreValid).toBe(true)
})

test('mọi tài khoản có hồ sơ mở và đóng Lịch sử BĐS bằng chuột lẫn bàn phím', async ({ page }) => {
  for (const roleId of ['agent', 'brokerage', 'seller', 'vmls']) {
    await openRole(page, roleId)
    await exerciseHistoryTabs(page)
  }

  await submitDeclaration(page)
  await switchRole(page, 'buyer')
  await exerciseHistoryTabs(page)
  await page.getByTestId('workspace-property-history-tab').click()
  await expect(page.getByTestId('property-history-panel')).toContainText('HĐCN-MẪU-2020-0625')
  await expect(page.getByTestId('property-history-panel')).toContainText('LOAN-HISTORY-PT-2024-002')
})

test('điều hướng workspace thoát History trước khi focus đích Tổng quan', async ({ page }) => {
  await openRole(page, 'agent')
  const historyTab = page.getByTestId('workspace-property-history-tab')

  await historyTab.click()
  await page.getByRole('link', { name: 'Công việc' }).click()
  await expectOverview(page)
  await expect(page.locator('#workspace-main')).toBeFocused()

  await historyTab.click()
  await page.getByRole('link', { name: 'Hồ sơ Bất động sản' }).click()
  await expectOverview(page)
  await expect(page.locator('#dossier')).toBeFocused()

  await historyTab.click()
  await page.getByRole('link', { name: 'Thông báo' }).click()
  await expectOverview(page)
  await expect(page.getByTestId('role-inbox')).toBeFocused()
})

test('mở notification từ History trở về đúng hồ sơ Tổng quan trước khi đánh dấu đã đọc', async ({ page }) => {
  await submitDeclaration(page)
  await switchRole(page, 'vmls')
  const advance = page.getByTestId('advance-processing')
  for (let index = 0; index < 6; index += 1) await advance.click()

  await switchRole(page, 'buyer')
  await page.getByTestId('workspace-property-history-tab').click()
  await expectHistory(page)
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName(/1 chưa đọc/)
  await page.getByTestId('notification-bell').click()
  await page.getByRole('region', { name: 'Hộp thông báo' }).getByRole('button', {
    name: /Hồ sơ sang tên đã hoàn thành/,
  }).click()

  await expect(page).toHaveURL(/#\/vai-tro\/buyer\/ho-so\/PTID-HN-00062$/)
  await expectOverview(page)
  await expect(page.locator('#dossier')).toBeFocused()
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName('Thông báo')
})

test('reload và Reset đưa tab về Tổng quan nhưng vẫn phục hồi fixture lịch sử', async ({ page }) => {
  await openRole(page, 'agent')
  await page.getByTestId('workspace-property-history-tab').click()
  await expectHistory(page)
  await page.reload()
  await expectOverview(page)

  await page.getByTestId('workspace-property-history-tab').click()
  await page.getByTestId('reset-data').click()
  await expect(page.getByTestId('landing-page')).toBeVisible()
  await openRole(page, 'agent')
  await expectOverview(page)
  await page.getByTestId('workspace-property-history-tab').click()
  await expect(page.getByTestId('property-history-transfers')).toContainText('HĐMB-MẪU-2014-0918')
})
