import { expect, test } from '@playwright/test'
import { DASHBOARD_ROLE_IDS, DEMO_LOGINS, loginAs, logoutIfSignedIn, openDeclaration, openRepresentationRegistration, signIn } from './demoAuth.js'

const V5_STORAGE_KEY = 'vmls:phu-thuong:2026-08:v8'
const AUTH_STORAGE_KEY = 'vmls:demo-auth-session:2026-12:v1'
const INTRO_NOTICE = 'Ứng dụng đang ở bản giới thiệu, chưa kết nối luồng'
const LOGIN_REQUIRED = 'Bạn chưa đăng nhập. Vui lòng đăng nhập để sử dụng tính năng này.'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
})

test('mỗi tài khoản đăng nhập đúng vai trò, giữ phiên khi refresh và đăng xuất về trang chủ', async ({ page }) => {
  for (const [roleId, account] of Object.entries(DEMO_LOGINS)) {
    await signIn(page, roleId, { identifier: roleId === 'brokerage' ? account.email.toUpperCase() : account.username })
    if (DASHBOARD_ROLE_IDS.includes(roleId)) {
      // Người mua and Người bán land on “Ứng dụng của tôi” and keep it across a refresh.
      await expect(page.getByTestId('personal-dashboard')).toHaveAttribute('data-role', roleId)
      await expect(page.getByTestId('dash-account')).not.toContainText(account.roleLabel)
      // Both roles see the same three apps.
      await expect(page.locator('[data-testid^="dash-app-"]')).toHaveText([/Tra cứu Tin bán/, /Báo cáo NCTT được chia sẻ/, /Hồ sơ giao dịch của tôi/])
      await page.reload()
      await expect(page).toHaveURL(/#\/tong-quan$/)
      await expect(page.getByTestId('dash-account')).toContainText(account.name)
      await page.goto(`/#/vai-tro/${roleId}/bat-dong-san`)
    } else {
      await expect(page.getByTestId('landing-page')).toBeVisible()
      await expect(page.getByTestId('header-account')).not.toContainText(account.roleLabel)
      await expect(page.getByTestId('nav-apps')).toHaveAttribute('aria-current', 'page')
      await expect(page.getByTestId('portal-guides')).toContainText('Báo cáo, tin tức và hướng dẫn')
      await expect(page.getByText('Tài khoản hội viên')).toHaveCount(0)
      await expect(page.locator('[data-testid^="external-tile-"]')).toHaveCount(0)

      await page.reload()
      await expect(page).toHaveURL(/#\/ung-dung$/)
      await expect(page.getByTestId('header-account')).toContainText(account.name)

      await page.getByTestId('header-workspace').click()
    }
    await expect(page).toHaveURL(new RegExp(`#/vai-tro/${roleId}/bat-dong-san$`))
    await expect(page.getByTestId('workspace-account')).not.toContainText(account.roleLabel)
    await expect(page.locator('.v5-app-header select')).toHaveCount(0)
    await page.reload()
    await expect(page).toHaveURL(new RegExp(`#/vai-tro/${roleId}/bat-dong-san$`))
    await expect(page.getByTestId('workspace-account')).toContainText(account.name)

    await page.getByTestId('logout').click()
    await expect(page).toHaveURL(/#\/$/)
    await expect(page.getByTestId('header-login')).toBeVisible()
    await expect(page.getByTestId('app-notice')).toContainText('Đã đăng xuất')
    expect(await page.evaluate((key) => window.localStorage.getItem(key), AUTH_STORAGE_KEY)).toBeNull()
  }
})

test('form đăng nhập báo lỗi sai mật khẩu, hiển thị trạng thái xử lý và submit bằng Enter', async ({ page }) => {
  await page.getByTestId('header-login').click()
  const dialog = page.getByTestId('login-dialog')
  await expect(page.getByTestId('login-identifier')).toBeFocused()
  await expect(dialog.getByRole('combobox')).toHaveCount(0)

  await page.getByTestId('login-password').fill('bí mật')
  await page.getByTestId('login-password-toggle').click()
  await expect(page.getByTestId('login-password')).toHaveAttribute('type', 'text')
  await page.getByTestId('login-password-toggle').click()
  await expect(page.getByTestId('login-password')).toHaveAttribute('type', 'password')
  await page.getByTestId('login-password').fill('')

  // iHanoiID is not connected yet: the button explains that and keeps the visitor in the dialog.
  await page.getByTestId('login-ihanoiid').click()
  await expect(page.getByTestId('login-notice')).toContainText('iHanoiID chưa được hỗ trợ')
  await expect(page).toHaveURL(/#\/dang-nhap$/)

  await page.getByTestId('login-submit').click()
  await expect(page.getByTestId('login-error')).toHaveText('Nhập tên đăng nhập hoặc email và mật khẩu.')

  await page.getByTestId('login-identifier').fill('moigioi')
  await page.getByTestId('login-password').fill('moigioi@2026')
  await page.getByTestId('login-password').press('Enter')
  await expect(page.getByTestId('login-submit')).toHaveText('Đang đăng nhập…')
  await expect(page.getByTestId('login-submit')).toBeDisabled()
  await expect(page.getByTestId('login-error')).toHaveText('Tên đăng nhập/email hoặc mật khẩu không đúng.')
  await expect(page.getByTestId('login-password')).toHaveValue('')
  await expect(page).toHaveURL(/#\/dang-nhap$/)

  // Another account's password must not unlock this username.
  await page.getByTestId('login-password').fill(DEMO_LOGINS.seller.password)
  await page.getByTestId('login-password').press('Enter')
  await expect(page.getByTestId('login-error')).toBeVisible()

  await page.getByTestId('login-password').fill(DEMO_LOGINS.agent.password)
  await page.getByTestId('login-password').press('Enter')
  await expect(page).toHaveURL(/#\/ung-dung$/)
  await expect(page.getByTestId('header-account')).toContainText(DEMO_LOGINS.agent.name)

  await page.getByTestId('logout').click()
  await page.getByTestId('header-login').click()
  await expect(page.getByTestId('login-identifier')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(/#\/$/)
})

test('URL workspace bị chặn khi chưa đăng nhập hoặc khác vai trò', async ({ page }) => {
  // A blocked workspace URL survives sign-in and opens once the account may see it.
  await page.goto('/#/vai-tro/vmls/thong-bao')
  await expect(page).toHaveURL(/#\/dang-nhap\?tiep=/)
  await expect(page.getByTestId('app-shell')).toHaveCount(0)
  await expect(page.getByTestId('app-notice')).toContainText('Đăng nhập để mở không gian làm việc.')
  await page.reload()
  await page.getByTestId('login-identifier').fill(DEMO_LOGINS.vmls.username)
  await page.getByTestId('login-password').fill(DEMO_LOGINS.vmls.password)
  await page.getByTestId('login-password').press('Enter')
  await expect(page).toHaveURL(/#\/vai-tro\/vmls\/thong-bao$/)

  await signIn(page, 'seller')
  for (const target of [
    '/#/vai-tro/agent/bat-dong-san',
    '/#/vai-tro/vmls/thong-bao',
    '/#/vai-tro/buyer/ho-so/PTID-HN-00062',
    '/#/vai-tro/agent/dang-ky/NPID-HN-10421',
  ]) {
    await page.goto(target)
    await expect(page).toHaveURL(/#\/vai-tro\/seller\/bat-dong-san$/)
    await expect(page.getByTestId('workspace-account')).toContainText(DEMO_LOGINS.seller.name)
    await expect(page.getByTestId('app-notice')).toContainText('không có quyền')
  }
  await expect(page.getByTestId('request-seller-confirmation')).toHaveCount(0)
  await expect(page.getByTestId('advance-processing')).toHaveCount(0)

  await page.goto('/#/dang-nhap')
  await expect(page).toHaveURL(/#\/tong-quan$/)
  await expect(page.getByTestId('login-dialog')).toHaveCount(0)
})

test('Ứng dụng của tôi (Người mua/Người bán): chặn vai trò khác, giữ đích đến sau đăng nhập và lưu nhu cầu, tin, so sánh', async ({ page }) => {
  // Signed out: the dashboard asks for sign-in and continues to the requested screen afterwards.
  await page.goto('/#/tong-quan/so-sanh')
  await expect(page).toHaveURL(/#\/dang-nhap\?tiep=%23%2Ftong-quan%2Fso-sanh$/)
  await expect(page.getByTestId('app-notice')).toContainText('Đăng nhập để mở Ứng dụng của tôi.')
  await page.getByTestId('login-identifier').fill(DEMO_LOGINS.buyer.username)
  await page.getByTestId('login-password').fill(DEMO_LOGINS.buyer.password)
  await page.getByTestId('login-password').press('Enter')
  await expect(page).toHaveURL(/#\/tong-quan\/so-sanh$/)
  await expect(page.getByTestId('dash-compare-empty')).toBeVisible()

  // Both roles share the same four metrics; a new buyer has nothing saved, pending or completed,
  // and “Tin bán của tôi” holds only the apartment this account itself has on sale.
  await page.getByTestId('dash-back').click()
  await expect(page.getByTestId('dash-metrics')).toHaveText(/Bất động sản của tôi.*Bất động sản đang bán.*Yêu cầu chờ xác nhận.*Giao dịch đã hoàn thành/s)
  await expect(page.getByTestId('dash-metric-properties')).toContainText('0')
  await expect(page.getByTestId('dash-my-listings').locator('[data-testid^="dash-listing-card-"]')).toHaveCount(1)
  await expect(page.getByTestId('dash-listing-card-own-PLID-HN-00211')).toBeVisible()
  // Without needs or a transaction, both sections show an empty state and no sample card.
  await expect(page.getByTestId('dash-metric-completed')).toContainText('0')
  await expect(page.getByTestId('dash-tasks')).toContainText('Không có yêu cầu xác nhận hay việc giao dịch nào chờ bạn.')
  await expect(page.getByTestId('dash-transactions-empty')).toBeVisible()
  await expect(page.getByTestId('personal-dashboard')).not.toContainText('Ví dụ minh họa')
  await page.getByTestId('dash-app-tra-cuu').click()
  await page.getByTestId('dash-edit-needs').click()
  await page.getByTestId('dash-need-district-khu-vuc-long-bien').click()
  await page.getByTestId('dash-need-district-khu-vuc-ha-dong').click()
  await page.getByTestId('dash-need-type-nha-rieng').click()
  await page.getByTestId('dash-need-max').fill('16')
  await page.getByTestId('dash-needs-save').click()
  await expect(page.getByTestId('dash-task-new-matches')).toContainText('2 Tin bán mới phù hợp')

  await page.getByTestId('dash-task-new-matches').getByRole('button').click()
  await expect(page.getByTestId('dash-needs')).toContainText('Long Biên, Hà Đông')
  await expect(page.getByTestId('dash-listing-count')).toContainText('2 Tin bán · Phù hợp nhu cầu')
  // Registrable properties without PLID or asking price are never buyer listings.
  await expect(page.locator('.dash-view')).not.toContainText('NPID-HN-10511')
  await expect(page.locator('[data-testid^="dash-listing-PLID"]')).toHaveCount(2)
  await page.getByTestId('dash-save-PLID-HN-00210').click()
  await page.getByTestId('dash-compare-PLID-HN-00210').click()
  await page.getByTestId('dash-compare-PLID-HN-00212').click()
  await page.getByTestId('dash-back').click()
  await expect(page.getByTestId('dash-task-new-matches')).toHaveCount(0)
  // Saved Tin bán show as the shared “Tin bán của tôi” cards, after the account's own.
  await expect(page.getByTestId('dash-my-listings').locator('[data-testid^="dash-listing-card-"]')).toHaveCount(2)
  await expect(page.getByTestId('dash-broker-PLID-HN-00210')).toHaveText('Liên hệ qua HNRE')

  await page.reload()
  await expect(page.getByTestId('dash-metric-properties')).toContainText('1')
  await expect(page.getByTestId('dash-metric-selling')).toContainText('1')
  await page.goto('/#/tong-quan/so-sanh')
  await expect(page.getByTestId('dash-compare-table')).toContainText('PLID-HN-00210')
  await expect(page.getByTestId('dash-compare-table')).toContainText('PLID-HN-00212')

  // Another role cannot open the dashboard; the buyer cannot open a seller workspace.
  await page.goto('/#/vai-tro/seller/bat-dong-san')
  await expect(page).toHaveURL(/#\/vai-tro\/buyer\/bat-dong-san$/)
  await signIn(page, 'agent')
  await page.goto('/#/tong-quan')
  await expect(page).toHaveURL(/#\/ung-dung$/)
  await expect(page.getByTestId('app-notice')).toContainText('dành cho tài khoản Người mua và Người bán')

  // The buyer's saved data is not shown to the Người bán.
  await signIn(page, 'seller')
  await expect(page.getByTestId('dash-metrics')).toHaveText(/Bất động sản của tôi.*Bất động sản đang bán.*Yêu cầu chờ xác nhận.*Giao dịch đã hoàn thành/s)
  // No Môi giới has requested selling rights yet, so no property is linked, Phú Thượng included.
  await expect(page.getByTestId('dash-metric-properties')).toContainText('0')
  await expect(page.getByTestId('dash-my-listings-empty')).toBeVisible()
  await expect(page.getByTestId('personal-dashboard')).not.toContainText('PLID-HN-00210')
})

test('Người bán mở việc cần xác nhận từ tổng quan, thấy Tin bán có cập nhật và gửi yêu cầu chỉnh sửa giá', async ({ page }) => {
  await signIn(page, 'agent')
  await openRepresentationRegistration(page)
  await page.getByTestId('request-seller-confirmation').click()
  await expect(page.getByTestId('representation-lifecycle')).toContainText('Chờ xác nhận')

  // The task opens the dossier; nothing is confirmed from the dashboard itself.
  await signIn(page, 'seller')
  await expect(page.getByTestId('dash-metric-pending')).toContainText('1')
  await expect(page.getByTestId('dash-broker-NPID-HN-10421')).toHaveText('Phạm Q••• M•••')
  await expect(page.getByTestId('dash-listing-card-NPID-HN-10421')).toHaveClass(/is-updated/)
  await expect(page.getByTestId('dash-listing-update-NPID-HN-10421')).toContainText('Có yêu cầu xác nhận quyền đại diện')
  await page.getByTestId('dash-tasks').getByRole('button', { name: /Xem và xác nhận/ }).click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/ho-so\/NPID-HN-10421$/)
  await expect(page.getByTestId('confirm-representation')).toBeVisible()
  await page.getByRole('checkbox', { name: /Tôi đã kiểm tra Bất động sản, người đại diện/ }).check()
  await page.getByTestId('confirm-representation').click()
  await page.getByRole('checkbox', { name: /Tôi đã kiểm tra và xác nhận các thông tin được chia sẻ/ }).check()
  await page.getByTestId('confirm-listing-sharing').click()

  await signIn(page, 'agent')
  await page.goto('/#/vai-tro/agent/ho-so/NPID-HN-10421')
  await page.getByTestId('publish-to-housenow').click()
  await page.getByTestId('confirm-listing-platforms').click()

  await signIn(page, 'seller')
  await expect(page.getByTestId('dash-metric-selling')).toContainText('1')
  await expect(page.getByTestId('dash-metric-pending')).toContainText('0')
  await expect(page.getByTestId('dash-plid-NPID-HN-10421')).toHaveText('PLID-HN-00208')

  // A correction request stays pending at the Sàn; the source asking price does not change.
  await page.goto('/#/tong-quan/tin-ban-cua-toi')
  await page.getByTestId('dash-request-correction-PLID-HN-00208').click()
  await page.getByTestId('dash-correction-price').fill('18.2')
  await page.getByTestId('dash-correction-reason').fill('Điều chỉnh theo thỏa thuận mới')
  await page.getByTestId('dash-correction-submit').click()
  await expect(page.getByTestId('dash-corrections-PLID-HN-00208')).toContainText('Chờ Sàn xử lý')
  await expect(page.getByTestId('dash-my-listing-NPID-HN-10421')).toContainText('18.600.000.000')
  await expect(page.getByTestId('dash-request-correction-PLID-HN-00208')).toHaveCount(0)

  await page.goto('/#/tong-quan')
  await expect(page.getByTestId('dash-listing-card-NPID-HN-10421')).toHaveClass(/is-updated/)

  await signIn(page, 'buyer')
  await page.goto('/#/tin-ban')
  await expect(page.getByTestId('public-listing-PLID-HN-00208')).toContainText('18.600.000.000')
})

test('Môi giới tìm Bất động sản trong Tin bán rồi mới thiết lập quyền đại diện', async ({ page }) => {
  await signIn(page, 'agent')
  await page.getByTestId('header-workspace').click()
  await expect(page.getByTestId('property-list')).toContainText('Chưa có Bất động sản được đại diện')
  await expect(page.getByTestId('representation-request-form')).toHaveCount(0)
  await page.getByTestId('property-list-find').click()
  await expect(page).toHaveURL(/#\/tin-ban$/)

  await page.getByTestId('landing-search').fill('Phú Thượng')
  await expect(page.getByTestId('registrable-NPID-HN-10421')).toBeVisible()
  await page.getByTestId('landing-search').fill('Long Biên')
  await expect(page.getByTestId('registrable-NPID-HN-10421')).toHaveCount(0)
  await page.getByTestId('landing-search').fill('')

  // Status and Phường/Xã filters narrow the same grid; registrable cards differ only by colour.
  await page.getByTestId('listing-status-registrable').click()
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(0)
  await expect(page.locator('[data-testid^="registrable-NPID-"]')).toHaveCount(14)
  await page.getByTestId('listing-ward').selectOption('Phú Thượng')
  await expect(page.locator('[data-testid^="registrable-NPID-"]')).toHaveCount(2)
  await page.getByTestId('listing-status-all').click()
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(0)
  await page.getByTestId('listing-ward').selectOption('Việt Hưng')
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(1)
  await expect(page.locator('[data-testid^="registrable-NPID-"]')).toHaveCount(1)
  const [registrableBox, listingBox] = await Promise.all([
    page.getByTestId('registrable-NPID-HN-10510').boundingBox(),
    page.getByTestId('public-listing-PLID-HN-00210').boundingBox(),
  ])
  expect(registrableBox.width).toBeCloseTo(listingBox.width, 0)
  expect(registrableBox.height).toBeCloseTo(listingBox.height, 0)
  // Every registrable card opens the registration form; the request then appears in Danh sách BĐS.
  await page.getByTestId('register-property-NPID-HN-10510').click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/dang-ky\/NPID-HN-10510$/)
  await expect(page.locator('input[name="propertyId"]')).toHaveValue('NPID-HN-10510')
  await page.getByTestId('request-seller-confirmation').click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/ho-so\/NPID-HN-10510$/)
  await page.getByTestId('nav-property-list').click()
  await expect(page.getByTestId('property-row-NPID-HN-10510')).toContainText('Chờ Người bán xác nhận')
  await page.reload()
  await expect(page.getByTestId('property-row-NPID-HN-10510')).toBeVisible()
  await page.goto('/#/tin-ban')
  await expect(page.getByTestId('registrable-NPID-HN-10510')).toHaveCount(0)
  await page.goto('/#/vai-tro/agent/dang-ky/NPID-HN-10510')
  await expect(page.getByTestId('register-unavailable')).toBeVisible()
  await page.goto('/#/tin-ban')
  await openRepresentationRegistration(page)
  await expect(page.getByLabel('Mã định danh BĐS')).toHaveValue('NPID-HN-10421')
  await page.getByTestId('request-seller-confirmation').click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/ho-so\/NPID-HN-10421$/)
  await expect(page.getByTestId('representation-lifecycle')).toContainText('Chờ xác nhận')

  await page.getByTestId('nav-property-list').click()
  await expect(page.getByTestId('property-row-NPID-HN-10421')).toContainText('NPID-HN-10421')
  await page.goto('/#/tin-ban')
  await expect(page.getByTestId('registrable-NPID-HN-10421')).toHaveCount(0)
  await expect(page.locator('[data-testid^="registrable-NPID-"]')).toHaveCount(12)
  await page.goto('/#/vai-tro/agent/dang-ky/NPID-HN-10421')
  await expect(page.getByTestId('register-unavailable')).toBeVisible()
  await page.goto('/#/vai-tro/agent/dang-ky/NPID-HN-KHONG-CO')
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/bat-dong-san$/)
  await expect(page.getByTestId('property-row-NPID-HN-10421')).toBeVisible()
})

test('đăng xuất rồi đăng nhập vai trò khác tiếp tục cùng hành trình nghiệp vụ', async ({ page }) => {
  await signIn(page, 'agent')
  await openRepresentationRegistration(page)
  await page.getByTestId('request-seller-confirmation').click()
  await expect(page.getByTestId('representation-lifecycle')).toContainText('Chờ xác nhận')

  await loginAs(page, 'seller')
  // 1 from this journey plus the 2 preloaded declaration invitations.
  await expect(page.getByTestId('notification-bell')).toHaveAccessibleName(/3 chưa đọc/)
  await page.getByRole('checkbox', {
    name: /Tôi đã kiểm tra Bất động sản, người đại diện, phạm vi và thời hạn/,
  }).check()
  await page.getByTestId('confirm-representation').click()
  await expect(page.getByTestId('object-plid')).toContainText('PLID-HN-00208')

  await loginAs(page, 'brokerage')
  await expect(page.getByTestId('object-plid')).toContainText('PLID-HN-00208')

  await loginAs(page, 'agent', { identifier: DEMO_LOGINS.agent.email })
  await expect(page.getByTestId('object-plid')).toContainText('PLID-HN-00208')
  await expect(page.getByTestId('representation-lifecycle')).toContainText('Người bán xác nhậnĐã xác nhận')
  const actionLog = await page.evaluate((key) => JSON.parse(window.localStorage.getItem(key)).actionLog.length, V5_STORAGE_KEY)
  expect(actionLog).toBeGreaterThanOrEqual(2)

  // Reset Demo stays a separate action: it clears progress, not the sign-in.
  await page.getByTestId('reset-data').click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByTestId('header-account')).toContainText(DEMO_LOGINS.agent.name)
  await page.getByTestId('header-workspace').click()
  await expect(page.getByTestId('property-list')).toContainText('Chưa có Bất động sản được đại diện')
})

test('cổng ứng dụng tìm kiếm, lọc nhóm, xem thêm và yêu cầu đăng nhập', async ({ page }) => {
  await page.getByRole('link', { name: 'Cổng ứng dụng' }).click()
  await expect(page).toHaveURL(/#\/ung-dung$/)
  await expect(page.getByText('Mở tài khoản demo')).toHaveCount(0)
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(0)
  await expect(page.locator('.landing-portal-tile__status, .landing-portal-legend')).toHaveCount(0)
  await expect(page.getByTestId('app-count')).toHaveText('33 ứng dụng')
  await expect(page.locator('[data-testid^="app-tile-"]')).toHaveCount(16)
  await expect(page.getByTestId('app-filter-training')).toHaveCount(0)
  await expect(page.locator('[data-testid^="external-tile-"]')).toHaveCount(0)

  await page.getByTestId('app-toggle').click()
  await expect(page.locator('[data-testid^="app-tile-"]')).toHaveCount(33)
  await expect(page.getByTestId('app-toggle')).toHaveText(/Thu gọn/)
  await page.getByTestId('app-toggle').click()
  await expect(page.locator('[data-testid^="app-tile-"]')).toHaveCount(16)

  await page.getByTestId('app-filter-transaction').click()
  await expect(page.getByTestId('app-count')).toHaveText('9 ứng dụng')

  await page.getByTestId('app-filter-all').click()
  await page.getByTestId('app-search').fill('thue')
  await expect(page.locator('[data-testid^="app-tile-"]')).not.toHaveCount(0)
  await expect(page.getByTestId('app-tile-processing')).toBeVisible()
  await expect(page.getByTestId('app-toggle')).toHaveCount(0)
  await page.getByTestId('app-search').fill('khong co ung dung nay')
  await expect(page.getByTestId('app-empty')).toBeVisible()
  await page.getByTestId('app-search').fill('')

  const url = page.url()
  await page.getByTestId('app-tile-npid').click()
  await expect(page.getByTestId('intro-notice')).toContainText(LOGIN_REQUIRED)
  expect(page.url()).toBe(url)
  await page.getByTestId('intro-notice-login').click()
  await expect(page.getByTestId('login-dialog')).toBeVisible()
  await page.getByTestId('login-identifier').fill(DEMO_LOGINS.seller.username)
  await page.getByTestId('login-password').fill(DEMO_LOGINS.seller.password)
  await page.getByTestId('login-password').press('Enter')
  // Người bán lands on “Ứng dụng của tôi” (their dashboard); “Trang chủ” is the public landing page.
  await expect(page).toHaveURL(/#\/tong-quan$/)
  await page.getByRole('link', { name: 'Trang chủ' }).click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByTestId('home-listings')).toBeVisible()
  await page.goto('/#/ung-dung')
  await expect(page).toHaveURL(/#\/tong-quan$/)
  await page.getByTestId('dash-metric-properties').click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/bat-dong-san$/)
  await expect(page.getByTestId('property-row-NPID-HN-10421')).toHaveCount(0)
  await expect(page.getByTestId('property-list')).toContainText('Chưa có Bất động sản nào')
})

test('landing công khai: số liệu HouseNow lọc theo khu vực và loại hình, biểu đồ mở đúng tìm kiếm HouseNow, đăng nhập giữ đích đến', async ({ page }) => {
  // Province total for all five HouseNow types; 52 listings carry no district.
  await expect(page.getByTestId('metric-active')).toHaveText('11.433')
  await expect(page.getByTestId('metric-areas')).toHaveText('21')
  await expect(page.getByTestId('metric-updated')).toHaveText('08/12/2026')

  await page.getByTestId('market-district').selectOption('cau-giay')
  await expect(page.getByTestId('metric-active')).toHaveText('1.371')
  await expect(page.getByTestId('chart-area-can-ho-chung-cu')).toHaveAttribute('href', 'https://www.housenow.com.vn/can-ho-chung-cu/ha-noi/cau-giay')
  await page.getByTestId('market-type-can-ho-chung-cu').click()
  await expect(page.getByTestId('metric-active')).toHaveText('1.110')
  await expect(page.getByTestId('chart-price-3-5-ty')).toHaveAttribute(
    'href',
    'https://www.housenow.com.vn/can-ho-chung-cu/ha-noi/cau-giay?minPrice=3000000000&maxPrice=4999999999',
  )

  await page.getByTestId('market-district').selectOption('son-tay')
  await page.getByTestId('market-type-ban-shophouse-nha-pho-thuong-mai').click()
  await expect(page.getByTestId('market-empty')).toBeVisible()
  await page.getByTestId('market-empty').getByRole('button', { name: 'Bỏ bộ lọc' }).click()
  await expect(page.getByTestId('metric-active')).toHaveText('11.433')

  // Lookup filters in the URL narrow HNRE's own active Tin bán; registrable properties stay out.
  await page.goto('/#/tin-ban?trang-thai=dang-ban&loai=Căn hộ chung cư&gia=7-10-ty')
  await expect(page.getByTestId('listing-url-filters')).toContainText('Giá chào: 7–10 tỷ')
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(1)
  await expect(page.getByTestId('public-listing-PLID-HN-00209')).toBeVisible()
  await expect(page.locator('[data-testid^="registrable-NPID-"]')).toHaveCount(0)
  await page.getByTestId('remove-filter-gia').click()
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(2)

  // The public service opens properties open for registration, with no listings mixed in.
  await page.goto('/')
  await page.getByTestId('service-sales-right').click()
  await expect(page).toHaveURL(/#\/tin-ban\?trang-thai=co-the-dang-ky$/)
  await expect(page.locator('[data-testid^="public-listing-"]')).toHaveCount(0)
  await expect(page.locator('[data-testid^="registrable-NPID-"]').first()).toBeVisible()

  // A gated service sends the visitor to sign in and then opens that service for their role.
  await page.goto('/')
  await page.getByTestId('service-notifications').click()
  await expect(page).toHaveURL(/#\/dang-nhap\?tiep=thong-bao$/)
  await page.getByTestId('login-identifier').fill(DEMO_LOGINS.seller.username)
  await page.getByTestId('login-password').fill(DEMO_LOGINS.seller.password)
  await page.getByTestId('login-password').press('Enter')
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/thong-bao$/)
})

test('thẻ Môi giới mở đăng nhập rồi vào cổng ứng dụng', async ({ page }) => {
  await page.getByTestId('persona-agent-cta').click()
  await expect(page).toHaveURL(/#\/dang-nhap\?tiep=/)
  await page.getByTestId('login-identifier').fill(DEMO_LOGINS.agent.username)
  await page.getByTestId('login-password').fill(DEMO_LOGINS.agent.password)
  await page.getByTestId('login-password').press('Enter')
  await expect(page).toHaveURL(/#\/ung-dung$/)
  await expect(page.getByTestId('app-count')).toHaveText('39 ứng dụng')

  // Only Môi giới see the training group; its tiles introduce features without routing.
  await page.getByTestId('app-filter-training').click()
  await expect(page.getByTestId('app-count')).toHaveText('6 ứng dụng')
  await page.getByTestId('app-tile-certificate-lookup').click()
  await expect(page.getByTestId('intro-notice')).toContainText(INTRO_NOTICE)
  await expect(page).toHaveURL(/#\/ung-dung$/)
  await page.getByTestId('app-filter-all').click()

  await page.getByTestId('app-tile-npid').click()
  await expect(page.getByTestId('intro-notice')).toContainText(INTRO_NOTICE)
  await expect(page.getByTestId('intro-notice-login')).toHaveCount(0)
  await expect(page).toHaveURL(/#\/ung-dung$/)
  await expect(page.locator('.landing-portal-tile[href]')).toHaveCount(0)
  await page.getByTestId('nav-home').click()
  await expect(page).toHaveURL(/#\/$/)
  await page.getByTestId('nav-apps').click()
  await expect(page).toHaveURL(/#\/ung-dung$/)
  await page.getByTestId('app-tile-living-registry').click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/bat-dong-san$/)
  await expect(page.getByTestId('workspace-nav-apps')).toHaveText('Ứng dụng của tôi')
  await expect(page.getByText('Sổ bộ dữ liệu')).toHaveCount(0)
  await page.getByTestId('workspace-nav-home').click()
  await expect(page).toHaveURL(/#\/$/)
})

test('landing công khai trên mobile thu gọn điều hướng và mở bài kiến thức', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByTestId('public-nav')).toBeHidden()
  await page.getByTestId('menu-toggle').click()
  await expect(page.getByTestId('menu-toggle')).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByTestId('nav-market')).toHaveCount(0)
  await expect(page.getByTestId('nav-agents')).toHaveCount(0)
  await page.getByTestId('nav-guide').click()
  await expect(page.getByTestId('public-nav')).toBeHidden()
  await expect(page.locator('#landing-home-journey-title')).toBeInViewport()

  // The hero lists one lead article and two more; the rest sit behind "Xem thêm".
  await expect(page.getByTestId('home-news').locator('[data-testid^="article-"]')).toHaveCount(3)
  await page.getByTestId('news-more').click()
  await expect(page).toHaveURL(/#\/kien-thuc$/)
  await expect(page.getByTestId('article-list').locator('[data-testid^="article-"]')).toHaveCount(7)
  await page.getByTestId('news-filter-huong-dan').click()
  await expect(page.getByTestId('article-list').locator('[data-testid^="article-"]')).toHaveCount(3)
  await page.getByTestId('article-npid-plid-ptid').click()
  await expect(page).toHaveURL(/#\/kien-thuc\/npid-plid-ptid$/)
  await expect(page.getByTestId('article-view')).not.toContainText('minh họa')
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false)
})

test('BĐS ngoài Phú Thượng đi hết luồng và có trang hồ sơ riêng; Báo cáo NCTT chỉ lấy tin đã được cấp quyền', async ({ page }) => {
  await signIn(page, 'agent')
  await page.goto('/#/vai-tro/agent/cma')
  await page.getByRole('button', { name: /Tạo báo cáo mới/ }).first().click()
  await expect(page.getByTestId('cma-subject-empty')).toContainText('Chưa có Tin bán nào được cấp quyền bán')

  await page.goto('/#/tin-ban')
  await page.getByTestId('register-property-NPID-HN-10501').click()
  await page.getByTestId('request-seller-confirmation').click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/ho-so\/NPID-HN-10501$/)
  await expect(page.getByTestId('representation-lifecycle')).toContainText('Chờ xác nhận')
  // A request the Người bán has not confirmed yet is not a report subject.
  await page.goto('/#/vai-tro/agent/cma')
  await page.getByRole('button', { name: /Tạo báo cáo mới/ }).first().click()
  await expect(page.getByTestId('cma-subject-empty')).toBeVisible()
  await page.getByTestId('cma-subject-empty-find').click()
  await expect(page).toHaveURL(/#\/tin-ban$/)

  // Người bán: the request reaches Thông báo and opens the property's own dossier.
  await signIn(page, 'seller')
  await page.goto('/#/vai-tro/seller/thong-bao')
  await page.getByTestId('role-inbox').getByRole('button', { name: /Quảng An/ }).click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/ho-so\/NPID-HN-10501$/)
  await expect(page.locator('#dossier')).toContainText('Nhà phố Quảng An · Tây Hồ')
  await expect(page.getByTestId('representation-confirmation-panel')).toContainText('XND-HN-10501')
  await page.getByRole('checkbox', { name: /Tôi đã kiểm tra Bất động sản, người đại diện/ }).check()
  await page.getByTestId('confirm-representation').click()
  await page.getByRole('checkbox', { name: /Tôi đã kiểm tra và xác nhận các thông tin được chia sẻ/ }).check()
  await page.getByTestId('confirm-listing-sharing').click()
  await page.reload()
  await expect(page.locator('#dossier')).toContainText('PLID-HN-00301')
  await page.getByTestId('nav-property-list').click()
  await expect(page.getByTestId('property-row-NPID-HN-10421')).toHaveCount(0)
  await expect(page.getByTestId('property-row-NPID-HN-10501')).toContainText('PLID-HN-00301')

  // Môi giới: publish, find it on Tin bán, declare the notarized transaction.
  await signIn(page, 'agent')
  await page.goto('/#/vai-tro/agent/bat-dong-san')
  await expect(page.getByTestId('property-row-NPID-HN-10421')).toHaveCount(0)
  await page.getByTestId('property-row-NPID-HN-10501').click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/ho-so\/NPID-HN-10501$/)
  await page.getByTestId('publish-to-housenow').click()
  await page.getByTestId('confirm-listing-platforms').click()
  await page.goto('/#/tin-ban')
  await expect(page.getByTestId('public-listing-PLID-HN-00301')).toContainText('Quảng An')
  await page.goto('/#/vai-tro/agent/cma')
  await page.getByRole('button', { name: /Tạo báo cáo mới/ }).first().click()
  await expect(page.locator('[data-testid^="cma-pick-"]')).toHaveCount(1)
  await expect(page.getByTestId('cma-pick-NPID-HN-10501')).toBeVisible()
  await page.goto('/#/vai-tro/agent/ho-so/NPID-HN-10501')
  await openDeclaration(page)
  await expect(page.getByLabel('Số hợp đồng')).toHaveValue('HDCN-2026-0819-10501')
  await page.getByLabel('Hợp đồng chuyển nhượng đã công chứng').setInputFiles({
    name: 'hop-dong-10501.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4'),
  })
  await page.getByTestId('submit-transaction-declaration').click()
  await expect(page.getByTestId('object-ptid')).toContainText('PTID-HN-00101')

  // Vận hành: source sync and all six Thuế/VPĐKĐĐ milestones complete the transfer.
  await signIn(page, 'vmls')
  await page.goto('/#/vai-tro/vmls/bat-dong-san')
  await page.getByTestId('property-row-NPID-HN-10501').click()
  await expect(page).toHaveURL(/#\/vai-tro\/vmls\/ho-so\/PTID-HN-00101$/)
  await page.getByTestId('sync-357').click()
  await expect(page.getByTestId('sync-357')).toBeDisabled()
  for (let step = 0; step < 6; step += 1) await page.getByTestId('advance-processing').click()
  await expect(page.getByTestId('advance-processing')).toContainText('Đã hoàn thành giao dịch và thông báo đến người bán, người mua')
  await expect(page.locator('.v5-workspace-heading')).toContainText('Đã hoàn thành sang tên')
  // The primary journey is untouched by the other property's progress.
  // Vận hành sees Phú Thượng only once a broker requests its selling rights, and it never got here.
  await page.getByTestId('nav-property-list').click()
  await expect(page.getByTestId('property-row-NPID-HN-10501')).toBeVisible()
  await expect(page.getByTestId('property-row-NPID-HN-10421')).toHaveCount(0)

  // Both parties are told the transfer is complete, and the notice opens this property's dossier.
  await signIn(page, 'seller')
  await page.goto('/#/vai-tro/seller/thong-bao')
  await page.getByTestId('role-inbox').getByRole('button', { name: /Giao dịch đã hoàn thành sang tên/ }).click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/ho-so\/PTID-HN-00101$/)

  await signIn(page, 'buyer')
  await page.goto('/#/vai-tro/buyer/thong-bao')
  await expect(page.getByTestId('role-inbox')).toContainText('Hồ sơ sang tên đã hoàn thành')
  await page.goto('/#/vai-tro/buyer/bat-dong-san')
  await expect(page.getByTestId('property-row-NPID-HN-10501')).toContainText('Đã hoàn thành sang tên')
  await expect(page.locator('[data-testid^="property-row-"]')).toHaveCount(1)
})

test('Người bán đăng Tin bán bằng NPID: công khai cho Môi giới đăng ký, hoặc giao thẳng quyền bán', async ({ page }) => {
  await signIn(page, 'seller')
  // Unposted NPIDs stay off Tin bán until the owner posts them.
  await page.goto('/#/tin-ban?trang-thai=co-the-dang-ky')
  await expect(page.getByTestId('registrable-NPID-HN-10501')).toBeVisible()
  await expect(page.getByTestId('registrable-NPID-HN-10601')).toHaveCount(0)

  await page.goto('/#/tong-quan')
  await page.getByTestId('dash-post-listing').click()
  await expect(page).toHaveURL(/#\/vai-tro\/seller\/dang-tin$/)
  for (const [npid, message] of [['NPID-HN-10999', 'Mã định danh BĐS không tồn tại.'], ['NPID-HN-10424', 'Bất động sản này đã được đăng ký bán, không thể tạo.']]) {
    await page.getByTestId('npid-input').fill(npid)
    await page.getByTestId('npid-lookup-submit').click()
    await expect(page.getByTestId('npid-error')).toHaveText(message)
  }

  // Public posting: the property appears on Tin bán with the poster's price, for any Môi giới to register.
  await page.getByTestId('npid-input').fill('npid-hn-10601')
  await page.getByTestId('npid-lookup-submit').click()
  await expect(page.getByTestId('registry-facts')).toContainText('DE 418392')
  await page.getByTestId('post-price').fill('15800000000')
  await page.getByTestId('post-bedrooms').fill('4')
  await page.getByTestId('post-land-area').fill('64')
  await page.getByTestId('post-built-area').fill('280')
  // The property's photo is the cover; the seller can add more.
  const photos = page.getByTestId('post-photos').locator('img')
  await expect(photos).toHaveCount(1)
  await expect(photos.first()).toHaveAttribute('src', /NPID-HN-10601\.webp$/)
  await page.getByTestId('post-photo-input').setInputFiles('public/assets/listings/NPID-HN-10602.webp')
  await expect(photos).toHaveCount(2)
  await page.getByTestId('post-listing-submit').click()
  await expect(page.getByTestId('post-listing-done')).toContainText('Đã đăng Tin bán công khai')
  await page.goto('/#/tin-ban?trang-thai=co-the-dang-ky')
  await expect(page.getByTestId('registrable-NPID-HN-10601')).toContainText('15.800.000.000')

  // Direct assignment: the Môi giới is found by certificate code and can publish straight away.
  await page.goto('/#/vai-tro/seller/dang-tin')
  await page.getByTestId('npid-input').fill('NPID-HN-10602')
  await page.getByTestId('npid-lookup-submit').click()
  await page.getByTestId('post-price').fill('7900000000')
  await page.getByTestId('post-bedrooms').fill('3')
  await page.getByTestId('post-land-area').fill('92.5')
  await page.getByTestId('post-built-area').fill('88')
  await page.getByTestId('post-mode-assign').check()
  await page.getByTestId('broker-code').fill('000000000000')
  await page.getByTestId('broker-lookup').click()
  await expect(page.getByTestId('broker-error')).toHaveText('Mã Môi giới không tồn tại.')
  await page.getByTestId('broker-code').fill('CCHN-MG-HN-0208')
  await page.getByTestId('broker-lookup').click()
  await expect(page.getByTestId('broker-found')).toContainText('Phạm Quang Minh')
  await page.getByTestId('post-listing-submit').click()
  await expect(page.getByTestId('post-listing-done')).toContainText('Đã giao quyền bán cho Môi giới')

  await signIn(page, 'agent')
  await page.goto('/#/vai-tro/agent/ho-so/NPID-HN-10602')
  await expect(page.getByRole('button', { name: 'Tạo tin đăng' })).toBeEnabled()

  // A Môi giới registers an unposted property by NPID; posted ones are refused.
  await page.goto('/#/vai-tro/agent/bat-dong-san')
  await page.getByTestId('property-list-register-npid').click()
  await page.getByTestId('npid-input').fill('NPID-HN-10601')
  await page.getByTestId('npid-lookup-submit').click()
  await expect(page.getByTestId('npid-error')).toHaveText('Bất động sản này đã được đăng ký bán, không thể tạo.')
  await page.getByTestId('npid-input').fill('NPID-HN-10603')
  await page.getByTestId('npid-lookup-submit').click()
  await page.getByTestId('npid-continue').click()
  await page.getByTestId('request-seller-confirmation').click()
  await expect(page).toHaveURL(/#\/vai-tro\/agent\/ho-so\/NPID-HN-10603$/)
})

test('Người mua cũng có nút Đăng Tin bán và thấy Tin bán của mình đang bán', async ({ page }) => {
  await signIn(page, 'buyer')
  await expect(page.getByTestId('dash-listing-card-own-PLID-HN-00211')).toContainText('Tin của tôi')
  await page.getByTestId('dash-post-listing').click()
  await expect(page).toHaveURL(/#\/vai-tro\/buyer\/dang-tin$/)
  await expect(page.getByTestId('npid-input')).toBeVisible()
})
