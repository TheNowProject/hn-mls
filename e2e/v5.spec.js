import { expect, test } from '@playwright/test'
import { loginAs, openDeclaration, openRepresentationRegistration, signIn } from './demoAuth.js'

const V5_STORAGE_KEY = 'vmls:phu-thuong:2026-08:v8'

// Người bán starts with 2 unread invitations to declare a transaction (357/VPCC and VPĐKĐĐ), so a
// journey notification shows as 3 unread on the seller's bell.

async function openRole(page, roleId) {
  await loginAs(page, roleId)
}

async function submitDeclaration(page) {
  await completeRepresentation(page)
  await openDeclaration(page)
  await page.getByLabel('Hợp đồng chuyển nhượng đã công chứng').setInputFiles({
    name: 'hop-dong-chuyen-nhuong-cong-chung.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7 fixture'),
  })
  await page.getByTestId('submit-transaction-declaration').click()
  await expect(page.getByTestId('object-ptid')).toContainText('PTID-HN-00062')
}

async function switchRole(page, roleId) {
  await loginAs(page, roleId)
}

async function openNotifications(page) {
  await page.getByTestId('nav-notifications').click()
  await expect(page).toHaveURL(/\/thong-bao$/)
}

async function requestRepresentation(page) {
  await signIn(page, 'agent')
  await openRepresentationRegistration(page)
  await page.getByTestId('request-seller-confirmation').click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/ho-so\/NPID-HN-10421$/)
  await expect(page.getByTestId('representation-lifecycle')).toContainText('Chờ xác nhận')
}

async function confirmRepresentationAsSeller(page) {
  await switchRole(page, 'seller')
  await openNotifications(page)
  await page.getByTestId('role-inbox').getByRole('button', {
    name: /Có yêu cầu xác nhận quyền đại diện/,
  }).click()
  await page.getByRole('checkbox', {
    name: /Tôi đã kiểm tra Bất động sản, người đại diện, phạm vi và thời hạn/,
  }).check()
  await page.getByTestId('confirm-representation').click()
  await expect(page.getByTestId('object-plid')).toContainText('PLID-HN-00208')
}

async function completeRepresentation(page) {
  await requestRepresentation(page)
  await expect(page.getByTestId('object-plid')).toContainText('Chưa cấp')
  await expect(page.getByTestId('transaction-declaration-form')).toHaveCount(0)
  const actionBar = page.getByTestId('dossier-action-bar')
  await expect(actionBar.getByTestId('dossier-open-cma')).toBeDisabled()
  await expect(actionBar.getByTestId('publish-to-housenow')).toBeDisabled()
  await expect(actionBar.getByTestId('open-declaration')).toBeDisabled()

  await switchRole(page, 'seller')
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName(/3 chưa đọc/)
  await openNotifications(page)
  await page.getByTestId('role-inbox').getByRole('button', {
    name: /Có yêu cầu xác nhận quyền đại diện/,
  }).click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/ho-so\/NPID-HN-10421$/)
  await expect(page.getByTestId('representation-confirmation-panel')).toBeFocused()
  await page.getByRole('checkbox', {
    name: /Tôi đã kiểm tra Bất động sản, người đại diện, phạm vi và thời hạn/,
  }).check()
  await page.getByTestId('confirm-representation').click()
  await expect(page.getByTestId('object-plid')).toContainText('PLID-HN-00208')
  await expect(page.getByTestId('listing-created-panel')).toContainText('Tin bán đã khởi tạo')
  await page.getByRole('checkbox', {
    name: /Tôi đã kiểm tra và xác nhận các thông tin được chia sẻ/,
  }).check()
  await page.getByTestId('confirm-listing-sharing').click()

  await switchRole(page, 'agent')
  await expect(actionBar.getByTestId('dossier-open-cma')).toHaveAttribute('href', '#/vai-tro/agent/cma/moi')
  await expect(actionBar.getByTestId('open-declaration')).toBeDisabled()
  await actionBar.getByTestId('publish-to-housenow').click()
  await page.getByTestId('confirm-listing-platforms').click()
  await expect(page.getByTestId('housenow-publication-panel')).toContainText('Đã phát hành')
  await expect(page.getByTestId('transaction-declaration-form')).toHaveCount(0)
  await expect(actionBar.getByTestId('publish-to-housenow')).toBeDisabled()
  await expect(actionBar.getByTestId('open-declaration')).toBeEnabled()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
})

test('landing công khai chỉ hiện Listing đã tồn tại và đăng nhập mở đúng không gian làm việc', async ({ page }) => {
  await expect(page.getByTestId('landing-page')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: /Minh bạch giao dịch/ })).toBeVisible()
  await expect(page.getByTestId('header-login')).toBeVisible()
  await expect(page.getByTestId('home-listings').locator('[data-testid^="public-listing-"]')).toHaveCount(4)
  await expect(page.getByTestId('public-listing-PLID-HN-00208')).toHaveCount(0)

  await page.getByTestId('nav-listings').click()
  await expect(page).toHaveURL(/#\/tin-ban$/)
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(4)
  await expect(page.getByTestId('registrable-NPID-HN-10421')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Nhà phố Phú Thượng · Tây Hồ' })).toHaveCount(0)
  for (const restrictedValue of [
    'PTID-HN-00062',
    '001189005180',
    'HDCN-2026-0819-PT',
    '357-GD-2026-000812',
  ]) {
    await expect(page.getByText(restrictedValue, { exact: true })).toHaveCount(0)
  }

  await page.getByTestId('landing-search').fill('NPID-HN-10421')
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Chưa tìm thấy Tin bán phù hợp' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Xem Tin bán' })).toHaveCount(0)

  await page.getByTestId('landing-search').fill('PLID-HN-00208')
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(0)
  await page.getByTestId('landing-search').fill('Long Biên')
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(1)
  await expect(page.getByTestId('public-listing-PLID-HN-00210')).toBeVisible()

  await page.getByTestId('header-login').click()
  await expect(page).toHaveURL(/#\/dang-nhap$/)
  await page.getByTestId('login-identifier').fill('moigioi')
  await page.getByTestId('login-password').fill('MoiGioi@2026')
  await page.getByTestId('login-password').press('Enter')
  await expect(page).toHaveURL(/#\/ung-dung$/)
  await expect(page.getByTestId('landing-page')).toBeVisible()
  await expect(page.getByTestId('header-account')).toContainText('Phạm Quang Minh')
  await page.getByTestId('header-workspace').click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/bat-dong-san$/)
  await expect(page.getByTestId('property-list')).toContainText('Chưa có Bất động sản được đại diện')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

  await switchRole(page, 'buyer')
  await expect(page.getByTestId('property-list')).toContainText('Chưa có Bất động sản nào được chia sẻ')
  await expect(page.getByTestId('app-shell')).not.toContainText('NPID-HN-10421')
  await expect(page.getByTestId('app-shell')).not.toContainText('PLID-HN-00208')
  await expect(page.getByTestId('app-shell')).not.toContainText('Phú Thượng')
})

test('Người bán xác nhận quyền và dữ liệu chia sẻ trước khi Môi giới đăng Tin bán lên HouseNow', async ({ page }) => {
  await signIn(page, 'agent')
  await openRepresentationRegistration(page)
  await expect(page.getByTestId('house-now-snapshot')).toHaveCount(0)
  await expect(page.getByTestId('transaction-declaration-form')).toHaveCount(0)
  await expect(page.getByTestId('representation-request-form')).toContainText('Trần V••• A•••')
  await expect(page.getByTestId('representation-request-form')).toContainText('Sàn giao dịch bất động sản Hưng Thịnh Phát')

  await page.getByTestId('request-seller-confirmation').click()
  await expect(page.getByTestId('representation-pending-summary')).toContainText('Đang chờ Người bán xác nhận')
  await expect(page.getByTestId('object-plid')).toContainText('Chưa cấp')
  await page.reload()
  await expect(page.getByTestId('representation-pending-summary')).toBeVisible()

  await switchRole(page, 'brokerage')
  await expect(page.getByTestId('representation-pending-summary')).toBeVisible()
  await expect(page.getByTestId('request-seller-confirmation')).toHaveCount(0)
  await expect(page.getByTestId('confirm-representation')).toHaveCount(0)

  await switchRole(page, 'seller')
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName(/3 chưa đọc/)
  await page.getByTestId('notification-bell').click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/thong-bao$/)
  await page.getByTestId('role-inbox').getByRole('button', {
    name: /Có yêu cầu xác nhận quyền đại diện/,
  }).click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/ho-so\/NPID-HN-10421$/)
  await expect(page.getByTestId('representation-confirmation-panel')).toBeFocused()
  await page.getByRole('checkbox', {
    name: /Tôi đã kiểm tra Bất động sản, người đại diện, phạm vi và thời hạn/,
  }).check()
  await page.getByTestId('confirm-representation').click()

  await expect(page.getByTestId('object-plid')).toContainText('PLID-HN-00208')
  await expect(page.getByTestId('listing-created-panel')).toContainText('Đã khởi tạo')
  await expect(page.getByTestId('listing-created-panel')).toContainText('Chưa phát hành')
  await expect(page.getByTestId('listing-sharing-panel')).toContainText('Xác nhận thông tin được chia sẻ')
  await expect(page.getByTestId('house-now-snapshot')).toHaveCount(0)
  await expect(page.getByTestId('transaction-declaration-form')).toHaveCount(0)
  await page.getByRole('checkbox', {
    name: /Tôi đã kiểm tra và xác nhận các thông tin được chia sẻ/,
  }).check()
  await page.getByTestId('confirm-listing-sharing').click()
  await expect(page.getByTestId('listing-sharing-panel')).toContainText('Thông tin chia sẻ đã được xác nhận')
  await page.reload()
  await expect(page.getByTestId('object-plid')).toContainText('PLID-HN-00208')

  await switchRole(page, 'agent')
  await expect(page.getByTestId('housenow-publication-panel')).toContainText('Sẵn sàng đăng')
  await expect(page.getByTestId('transaction-declaration-form')).toHaveCount(0)
  await page.getByTestId('publish-to-housenow').click()
  const platformDialog = page.getByTestId('listing-platforms-dialog')
  await expect(platformDialog.getByTestId('listing-platform-housenow')).toBeChecked()
  await expect(platformDialog.getByTestId('listing-platform-housenow')).toBeDisabled()
  await platformDialog.getByTestId('listing-platform-batdongsan').check()
  await platformDialog.getByTestId('listing-platform-alonhadat').check()
  await expect(platformDialog.getByTestId('confirm-listing-platforms')).toContainText('3 nền tảng')
  await platformDialog.getByTestId('confirm-listing-platforms').click()
  await expect(platformDialog).toHaveCount(0)
  await expect(page.getByTestId('listing-created-panel')).toContainText('Đã phát hành')
  const distributions = page.getByTestId('listing-distributions')
  await expect(distributions.locator('thead th')).toHaveText(['Nền tảng', 'Mã tin đăng', 'Liên kết tin đăng', 'Thời gian cập nhật'])
  await expect(distributions.locator('tbody tr')).toHaveCount(3)
  await expect(page.getByTestId('listing-distribution-housenow')).toContainText('HN-LST-78421')
  await expect(page.getByTestId('listing-distribution-batdongsan')).toContainText('BDS-00208')
  await expect(page.getByTestId('listing-distribution-alonhadat')).toContainText('AND-00208')
  await expect(page.getByTestId('listing-distribution-nhatot')).toHaveCount(0)
  await expect(page.getByTestId('listing-distribution-housenow').getByRole('link')).toHaveAttribute('href', '#/tin-ban?q=PLID-HN-00208')
  await expect(distributions).toContainText('08:30')
  await page.getByTestId('sync-listing-platforms').click()
  await expect(page.getByTestId('listing-distribution-housenow')).toContainText('08:45')
  await expect(page.getByTestId('listing-distribution-alonhadat')).toContainText('08:45')
  await page.reload()
  await expect(page.getByTestId('listing-distribution-batdongsan')).toContainText('08:45')
  await expect(page.getByTestId('house-now-snapshot')).toContainText('HN-LST-78421')
  await expect(page.getByTestId('house-now-snapshot')).toContainText('2026.08.19-03')
  await expect(page.getByTestId('transaction-declaration-form')).toHaveCount(0)
  await openDeclaration(page)
  await expect(page.getByTestId('declaration-dialog').getByTestId('transaction-declaration-form')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('declaration-dialog')).toHaveCount(0)

  await page.getByTestId('nav-listings').click()
  await expect(page).toHaveURL(/#\/tin-ban$/)
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(5)
  await expect(page.getByTestId('registrable-NPID-HN-10421')).toHaveCount(0)
  await expect(page.getByTestId('public-listing-PLID-HN-00208')).toContainText('HouseNow')
  await expect(page.getByTestId('public-listing-PLID-HN-00208')).toContainText('Mã tin đăngHN-LST-78421')
  await expect(page.getByTestId('public-listing-PLID-HN-00208')).not.toContainText('Phiên bản')
  await expect(page.getByTestId('public-listing-PLID-HN-00208')).toContainText('Đang bán')
  await expect(page.getByTestId('public-listing-PLID-HN-00208')).not.toContainText('Đã khởi tạo')
})

test('Môi giới chỉ submit khi có PDF và hệ thống tạo đồng thời PTID cùng Tax handoff', async ({ page }) => {
  await completeRepresentation(page)
  await expect(page.getByTestId('house-now-snapshot')).toContainText('HN-LST-78421')
  await expect(page.getByTestId('house-now-snapshot')).toContainText('2026.08.19-03')
  await openDeclaration(page)
  await expect(page.getByLabel('Mã định danh Người mua')).toHaveValue('001189005180')
  await expect(page.getByLabel('Thời điểm công chứng')).toHaveCount(0)
  await expect(page.getByLabel('Giá trị giao dịch (VND)')).toHaveValue('18,400,000,000')
  await page.getByLabel('Giá trị giao dịch (VND)').fill('')
  await page.getByLabel('Giá trị giao dịch (VND)').pressSequentially('18400000000')
  await expect(page.getByLabel('Giá trị giao dịch (VND)')).toHaveValue('18,400,000,000')
  await expect(page.getByLabel('Phường của VPCC')).toHaveCount(0)
  await expect(page.getByLabel('Văn phòng công chứng')).toHaveValue('Văn phòng công chứng Thủ Đô')
  await expect(page.getByLabel('Văn phòng công chứng').locator('optgroup[label="Phường Tây Hồ"] option[value="Văn phòng công chứng Thủ Đô"]')).toHaveCount(1)
  await expect(page.getByLabel('Văn phòng công chứng').locator('optgroup[label="Phường Nghĩa Đô"] option')).toHaveCount(5)
  await page.getByLabel('Văn phòng công chứng').selectOption('Văn phòng công chứng Hà Thành')
  await page.getByLabel('Hợp đồng chuyển nhượng đã công chứng').setInputFiles({
    name: 'hop-dong.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not a pdf'),
  })
  await page.getByTestId('submit-transaction-declaration').click()
  await expect(page.getByRole('alert')).toContainText('dạng PDF')
  await expect(page.getByTestId('object-ptid')).toContainText('Chưa cấp')

  await page.getByLabel('Hợp đồng chuyển nhượng đã công chứng').setInputFiles({
    name: 'hop-dong-chuyen-nhuong-cong-chung.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7 fixture'),
  })
  await page.getByTestId('submit-transaction-declaration').click()

  await expect(page.getByTestId('object-ptid')).toContainText('PTID-HN-00062')
  await expect(page.getByTestId('declaration-summary')).toContainText('HDCN-2026-0819-PT')
  await expect(page.getByTestId('declaration-summary')).toContainText('Văn phòng công chứng Hà Thành')
  await expect(page.getByTestId('open-declaration')).toBeDisabled()
  await expect(page.getByTestId('processing-panel')).toContainText('Đã chuyển hồ sơ')
  await expect(page.getByTestId('transaction-declaration-form')).toHaveCount(0)

  const persisted = await page.evaluate((storageKey) => JSON.parse(window.localStorage.getItem(storageKey)), V5_STORAGE_KEY)
  expect(persisted.actionLog).toHaveLength(6)
  expect(persisted.actionLog[1].type).toBe('MARK_NOTIFICATION_READ')
  expect(persisted.actionLog[5].payload.documents.transferContract).toEqual({
    fileName: 'hop-dong-chuyen-nhuong-cong-chung.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 16,
  })
  expect(JSON.stringify(persisted)).not.toContain('base64')

  await page.reload()
  await expect(page.getByTestId('object-ptid')).toContainText('PTID-HN-00062')
  await expect(page.getByTestId('declaration-summary')).toBeVisible()

  await switchRole(page, 'brokerage')
  await expect(page.getByTestId('declaration-summary')).toBeVisible()
  await expect(page.getByTestId('transaction-declaration-form')).toHaveCount(0)
  await expect(page.getByTestId('ops-controls')).toHaveCount(0)
  await expect(page.getByText('001189005180', { exact: true })).toHaveCount(0)
  await expect(page.getByText('hop-dong-chuyen-nhuong-cong-chung.pdf', { exact: true })).toHaveCount(0)
  await expect(page.getByText('THUE-HN-2026-04821', { exact: true })).toHaveCount(0)
})

test('hai nút Ops độc lập: trạng thái chạy trước 357 và cả hai bền vững qua reload', async ({ page }) => {
  await submitDeclaration(page)
  await switchRole(page, 'vmls')

  await expect(page.getByTestId('sync-357')).toBeEnabled()
  await expect(page.getByTestId('advance-processing')).toBeEnabled()
  await expect(page.getByText('Thuế đã tiếp nhận hồ sơ', { exact: true })).toBeVisible()

  await page.getByTestId('advance-processing').click()
  await expect(page.getByTestId('processing-panel')).toContainText('Chờ thông báo nghĩa vụ tài chính')
  await expect(page.getByTestId('processing-panel')).toContainText('GIAYHEN-THUE-HN-2026-04821')
  await expect(page.getByTestId('sync-357')).toBeEnabled()

  await page.reload()
  await expect(page.getByText('Cần thực hiện nghĩa vụ tài chính', { exact: true })).toBeVisible()
  await page.getByTestId('sync-357').click()
  await expect(page.getByTestId('sync-357')).toBeDisabled()
  await expect(page.getByTestId('sync-357')).toContainText('Đã đồng bộ từ Hệ thống thông tin về nhà ở và thị trường bất động sản')
  await expect(page.getByTestId('reconciliation-panel')).toContainText('357-GD-2026-000812')
  await expect(page.getByTestId('reconciliation-panel').getByText('Khớp', { exact: true })).toHaveCount(7)

  await page.reload()
  await expect(page.getByTestId('sync-357')).toBeDisabled()
  await expect(page.getByTestId('reconciliation-panel')).toBeVisible()
})

test('sáu lần đồng bộ tạo đúng Seller notification, hai dòng đã đóng và Buyer notification', async ({ page }) => {
  await submitDeclaration(page)
  await switchRole(page, 'vmls')
  await page.getByTestId('sync-357').click()
  await expect(page.getByTestId('sync-357')).toContainText('Đã đồng bộ từ Hệ thống thông tin về nhà ở và thị trường bất động sản')
  await expect(page.getByTestId('reconciliation-panel').getByText('Khớp', { exact: true })).toHaveCount(7)
  const advance = page.getByTestId('advance-processing')

  await advance.click()
  await expect(page.getByTestId('processing-panel')).toContainText('Chờ thông báo nghĩa vụ tài chính')

  await advance.click()
  await expect(page.getByTestId('processing-panel')).toContainText('Cần thực hiện nghĩa vụ tài chính')
  await switchRole(page, 'seller')
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName(/3 chưa đọc/)
  await openNotifications(page)
  await expect(page.getByTestId('role-inbox')).toContainText('Có thông báo nghĩa vụ tài chính')
  await expect(page.getByTestId('role-inbox')).toContainText('Cần thực hiện ngoài HNRE')
  await expect(page.getByText('HDCN-2026-0819-PT', { exact: true })).toHaveCount(0)
  await expect(page.getByText('18.400.000.000', { exact: true })).toHaveCount(0)

  await page.getByTestId('role-inbox').getByRole('button', { name: /Có thông báo nghĩa vụ tài chính/ }).click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/ho-so\/PTID-HN-00062$/)
  await expect(page.locator('#dossier')).toBeFocused()
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName(/2 chưa đọc/)

  await switchRole(page, 'vmls')
  await advance.click()
  await expect(page.getByTestId('processing-panel')).toContainText('Đã đóng thuế TNCN')
  await expect(page.getByTestId('processing-panel')).toContainText('Đã đóng lệ phí trước bạ')
  await expect(page.getByTestId('processing-panel')).toContainText('Chờ mã hồ sơ nguồn')
  await expect(page.getByTestId('processing-panel')).toContainText('Đã chuyển hồ sơ')

  await advance.click()
  await expect(page.getByTestId('processing-panel')).toContainText('Đã tiếp nhận')
  await advance.click()
  await expect(page.getByTestId('processing-panel')).toContainText('Đang xử lý TTHC')
  await advance.click()
  await expect(page.getByTestId('processing-panel')).toContainText('Đã hoàn thành sang tên')
  await expect(advance).toBeDisabled()
  await expect(advance).toHaveText('Đã hoàn thành giao dịch và thông báo đến người bán, người mua')
  await expect(page.getByTestId('ops-controls')).not.toContainText('Bản tin tiếp theo')

  await page.reload()
  await expect(page.getByTestId('processing-panel')).toContainText('Đã hoàn thành sang tên')
  await expect(page.getByTestId('advance-processing')).toBeDisabled()

  await switchRole(page, 'buyer')
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName(/1 chưa đọc/)
  await page.getByTestId('notification-bell').click()
  await expect(page).toHaveURL(/#\/vai-tro\/buyer\/thong-bao$/)
  await expect(page.getByTestId('role-inbox')).toContainText('Hồ sơ sang tên đã hoàn thành')
  await expect(page.getByTestId('role-inbox')).toContainText('Nhận Giấy chứng nhận tại VPĐKĐĐ')
  await expect(page.getByRole('button', { name: /xác nhận.*nhận/i })).toHaveCount(0)
  await page.getByTestId('role-inbox').getByRole('button', { name: /Hồ sơ sang tên đã hoàn thành/ }).click()
  await expect(page).toHaveURL(/#\/vai-tro\/buyer\/ho-so\/PTID-HN-00062$/)
  await expect(page.locator('#dossier')).toBeFocused()
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName('Thông báo')
  await page.reload()
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName('Thông báo')
  await openNotifications(page)
  await expect(page.getByTestId('role-inbox').locator('.is-unread')).toHaveCount(0)
})

test('route cũ fail về landing; reset xóa tiến độ V5 nhưng giữ localStorage ngoài phạm vi', async ({ page }) => {
  await page.evaluate(() => {
    window.localStorage.setItem('vmls:operations:2026-08:v4', 'legacy-v4')
    window.localStorage.setItem('vmls:represented-market:2026-08:v2', 'legacy-market')
    window.localStorage.setItem('vmls:vneid-session:2026-08:v1', 'legacy-vneid')
    window.localStorage.setItem('vmls:phu-thuong:2026-08:v5', 'legacy-v5')
    window.localStorage.setItem('unrelated:preference', 'keep-me')
  })
  await page.reload()
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem('vmls:operations:2026-08:v4'))).toBeNull()
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem('vmls:represented-market:2026-08:v2'))).toBeNull()
  await expect.poll(() => page.evaluate(() => (
    JSON.parse(window.localStorage.getItem('vmls:vneid-session:2026-08:v1'))
  ))).toEqual({ version: 1, status: 'signedOut' })
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem('vmls:phu-thuong:2026-08:v5'))).toBeNull()
  expect(await page.evaluate(() => window.localStorage.getItem('unrelated:preference'))).toBe('keep-me')

  await page.evaluate((storageKey) => {
    window.localStorage.setItem(storageKey, JSON.stringify({
      version: 5,
      schema: 'vmls-phu-thuong-transaction-v5',
      caseId: 'phu-thuong-title-transfer',
      actionLog: [{ type: 'SUBMIT_TRANSACTION_DECLARATION', actor: 'brokerage', payload: {} }],
    }))
  }, V5_STORAGE_KEY)
  await signIn(page, 'agent')
  await page.reload()
  await openRepresentationRegistration(page)
  await expect(page.getByTestId('object-ptid')).toHaveCount(0)
  await expect(page.getByTestId('transaction-declaration-form')).toHaveCount(0)

  await page.goto('/#/vai-tro/bank/cong-viec')
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByTestId('landing-page')).toBeVisible()

  await page.goto('/#/vai-tro/agent/ho-so/PTID-HN-KHONG-TON-TAI')
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByTestId('landing-page')).toBeVisible()

  await submitDeclaration(page)
  await page.goto('/#/vai-tro/agent/ho-so/PTID-HN-KHONG-TON-TAI')
  await expect(page).toHaveURL(/#\/$/)
  await openRole(page, 'agent')
  await expect(page.getByTestId('property-list')).toContainText('Chưa có Bất động sản được đại diện')

  await submitDeclaration(page)
  await page.getByTestId('reset-data').click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByTestId('landing-page')).toBeVisible()
  const envelope = await page.evaluate((storageKey) => JSON.parse(window.localStorage.getItem(storageKey)), V5_STORAGE_KEY)
  expect(envelope.actionLog).toEqual([])
  expect(await page.evaluate(() => window.localStorage.getItem('unrelated:preference'))).toBe('keep-me')

  await signIn(page, 'agent')
  await openRepresentationRegistration(page)
  await expect(page.getByTestId('transaction-declaration-form')).toHaveCount(0)
})

test('landing không tràn ở bốn viewport và reduced motion tắt chuyển động kéo dài', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const viewports = [
    { width: 1920, height: 1080 },
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
  ]

  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: /Minh bạch giao dịch/ })).toBeVisible()
    const hasHorizontalOverflow = await page.evaluate(() => (
      document.documentElement.scrollWidth > document.documentElement.clientWidth
    ))
    expect(hasHorizontalOverflow).toBe(false)
    await page.getByTestId('header-login').click()
    const dialog = page.getByTestId('login-dialog')
    await expect(dialog).toBeVisible()
    const box = await dialog.boundingBox()
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
    await page.getByTestId('login-identifier').fill('moigioi')
    await page.getByTestId('login-password').fill('MoiGioi@2026')
    await page.getByTestId('login-submit').click()
    await expect(page.getByTestId('header-account')).toBeVisible()
    await page.goto('/#/tin-ban')
    const listingsHaveHorizontalOverflow = await page.evaluate(() => (
      document.documentElement.scrollWidth > document.documentElement.clientWidth
    ))
    expect(listingsHaveHorizontalOverflow).toBe(false)
    await page.getByTestId('register-property-NPID-HN-10421').click()

    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.getByTestId('representation-request-form')).toBeVisible()
    const workspaceHasHorizontalOverflow = await page.evaluate(() => (
      document.documentElement.scrollWidth > document.documentElement.clientWidth
    ))
    expect(workspaceHasHorizontalOverflow).toBe(false)
    await page.getByTestId('logout').click()
    await expect(page).toHaveURL(/#\/$/)
    await page.reload()
  }

  const transitionDuration = await page.getByTestId('service-living-registry').evaluate((node) => getComputedStyle(node).transitionDuration)
  expect(Number.parseFloat(transitionDuration)).toBeLessThan(0.001)
})

test('runtime dùng toàn bộ asset cục bộ, không gọi API nguồn và không phát sinh lỗi console', async ({ page }) => {
  const errors = []
  const externalRequests = []
  const runtimeOrigin = new URL(page.url()).origin
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('requestfailed', (request) => errors.push(`Request failed: ${request.url()}`))
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.origin !== runtimeOrigin) externalRequests.push(request.url())
  })

  await page.reload()
  // Vận hành sees the property once a broker has requested its selling rights.
  await requestRepresentation(page)
  await openRole(page, 'vmls')
  await expect(page.getByTestId('ops-controls')).toBeVisible()
  expect(errors).toEqual([])
  expect(externalRequests).toEqual([])
})

test('Người bán chọn giá mong muốn, diện tích và địa chỉ chính xác để chia sẻ', async ({ page }) => {
  await requestRepresentation(page)
  await confirmRepresentationAsSeller(page)
  const panel = page.getByTestId('listing-sharing-panel')
  await expect(panel).not.toContainText('Giá chào')
  const price = panel.getByLabel('Giá mong muốn (VND)')
  await expect(price).toHaveValue('18,600,000,000')
  await price.fill('')
  await price.pressSequentially('18250000000')
  await expect(price).toHaveValue('18,250,000,000')

  await expect(panel.getByLabel('Diện tích sổ đỏ (m²)')).toHaveCount(0)
  await expect(panel.getByLabel('Phường/Xã')).toHaveCount(0)
  await panel.getByRole('switch', { name: /Diện tích sổ đỏ/ }).check()
  await panel.getByLabel('Diện tích sổ đỏ (m²)').fill('72.5')
  await panel.getByRole('switch', { name: /Diện tích xây dựng/ }).check()
  await panel.getByLabel('Diện tích xây dựng (m²)').fill('290')
  await panel.getByRole('switch', { name: /Địa chỉ chính xác/ }).check()
  await expect(panel.getByLabel('Phường/Xã').locator('option:not([disabled])')).toHaveCount(126)
  await panel.getByLabel('Phường/Xã').selectOption('Phường Phú Thượng')
  await panel.getByLabel('Địa chỉ chi tiết').fill('Số 12 ngõ 45 An Dương Vương')
  await page.getByRole('checkbox', { name: /Tôi đã kiểm tra và xác nhận các thông tin được chia sẻ/ }).check()
  await page.getByTestId('confirm-listing-sharing').click()

  await switchRole(page, 'agent')
  await expect(panel).toContainText('Thông tin chia sẻ đã được xác nhận')
  await expect(panel).toContainText('18.250.000.000')
  await expect(panel).toContainText('72,5 m²')
  await expect(panel).toContainText('290 m²')
  await expect(panel).toContainText('Số 12 ngõ 45 An Dương Vương, Phường Phú Thượng, Hà Nội')
})

test('Người bán từ chối cấp quyền đại diện, Môi giới nhận thông báo và gửi lại yêu cầu', async ({ page }) => {
  await requestRepresentation(page)
  await switchRole(page, 'seller')
  await openNotifications(page)
  await page.getByTestId('role-inbox').getByRole('button', { name: /Có yêu cầu xác nhận quyền đại diện/ }).click()
  await page.getByTestId('decline-representation').click()
  await expect(page.getByTestId('representation-declined-panel')).toContainText('Người bán đã từ chối cấp quyền đại diện')
  await expect(page.getByTestId('request-representation-again')).toHaveCount(0)
  await expect(page.getByTestId('object-plid')).toContainText('Chưa cấp')

  await switchRole(page, 'agent')
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName(/1 chưa đọc/)
  await expect(page.getByTestId('dossier-action-bar').getByTestId('dossier-open-cma')).toBeDisabled()
  await openNotifications(page)
  await page.getByTestId('role-inbox').getByRole('button', { name: /Người bán từ chối cấp quyền đại diện/ }).click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/ho-so\/NPID-HN-10421$/)
  await page.getByTestId('request-representation-again').click()
  await expect(page.getByTestId('representation-declined-panel')).toHaveCount(0)
  await expect(page.getByTestId('representation-lifecycle')).toContainText('Chờ xác nhận')

  await switchRole(page, 'seller')
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName(/3 chưa đọc/)
  await openNotifications(page)
  await page.getByTestId('role-inbox').getByRole('button', { name: /Môi giới gửi lại yêu cầu xác nhận quyền đại diện/ }).click()
  await page.getByRole('checkbox', { name: /Tôi đã kiểm tra Bất động sản, người đại diện, phạm vi và thời hạn/ }).check()
  await page.getByTestId('confirm-representation').click()
  await expect(page.getByTestId('object-plid')).toContainText('PLID-HN-00208')
  await expect(page.getByTestId('listing-sharing-panel')).toBeVisible()
  await expect(page.getByTestId('decline-listing-sharing')).toHaveCount(0)
})

test('thời hạn đại diện ngoài kịch bản demo bị chặn ngay khi gửi', async ({ page }) => {
  await signIn(page, 'agent')
  await page.goto('/#/tin-ban')
  await page.getByTestId('register-property-NPID-HN-10503').click()
  const form = page.getByTestId('representation-request-form')
  await form.locator('input[name="startsOn"]').fill('2026-12-08')
  await form.locator('input[name="expiresOn"]').fill('2027-03-08')
  await page.getByTestId('request-seller-confirmation').click()
  await expect(form.getByRole('alert')).toContainText('bao gồm ngày đăng Tin bán và ngày khai báo giao dịch')
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/dang-ky\/NPID-HN-10503$/)
})
