import { expect, test } from '@playwright/test'
import { openDeclaration, signIn } from './demoAuth.js'

// 1×1 PNG; HouseNow needs at least four photos before Tiếp tục.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkaPhfDwAE/gH+7lD1JgAAAABJRU5ErkJggg==', 'base64')
const PHOTOS = [1, 2, 3, 4].map((n) => ({ name: `can-ho-${n}.png`, mimeType: 'image/png', buffer: PNG }))
const TITLE = 'Căn hộ S2-12A Sun Grand City Thụy Khuê 3 PN, 96 m²'
const EDITED_TITLE = 'Căn hộ S2-12A Thụy Khuê view hồ Tây, 96 m²'

const MOBILE = { width: 390, height: 844 }

function isMobile(page) {
  return page.viewportSize().width < 1280
}

// Below 1280px HouseNow shows the web-view's three steps; from 1280px the broker dashboard's one form.
async function fillPosting(page, npid) {
  const mobile = isMobile(page)
  if (!page.url().includes('#/housenow')) await page.goto('/#/housenow/dang-tin')
  else if (mobile) await page.getByRole('button', { name: 'Đăng tin', exact: true }).click()
  else await page.getByRole('button', { name: 'Thêm BĐS' }).click()
  if (mobile) {
    await expect(page.getByTestId('hn-step-subtitle')).toHaveText('Bước 1: Đăng hình ảnh & video')
    await expect(page.getByTestId('hn-next')).toBeDisabled()
    await page.getByTestId('hn-photo-input').setInputFiles(PHOTOS)
    await page.getByTestId('hn-next').click()
    await expect(page.getByTestId('hn-step-subtitle')).toHaveText('Bước 2: Điền thông tin BĐS')
  } else {
    await expect(page.getByTestId('hn-desktop-posting')).toContainText('Thêm bất động sản')
    await page.getByTestId('hn-photo-input').setInputFiles(PHOTOS)
    await expect(page.getByTestId('hn-photo-grid').locator('img')).toHaveCount(4)
  }
  await page.getByLabel('Tiêu đề tin đăng').fill(TITLE)
  await page.getByLabel('Mô tả').fill('Căn góc tầng 12, view hồ Tây, sổ hồng chính chủ.')
  if (mobile) {
    await page.getByTestId('hn-row-project').click()
    await page.getByRole('button', { name: /Sun Grand City Thụy Khuê/ }).click()
  } else {
    await page.getByLabel('Dự án').selectOption('Sun Grand City Thụy Khuê')
    await expect(page.getByLabel('Địa chỉ')).toHaveValue('69B Thụy Khuê, Phường Tây Hồ, Hà Nội')
  }
  await page.getByLabel('Mã căn').fill('S2-12A')
  await page.getByLabel('Mã định danh BĐS').fill(npid)
  await page.getByRole('radiogroup', { name: 'Số phòng ngủ' }).getByRole('radio', { name: '3', exact: true }).click()
  for (const [row, label, option] of [['balconyDirection', 'Hướng ban công', 'Đông Nam'], ['handoverStatus', 'Tình trạng bất động sản', 'Đã bàn giao'], ['paperworkStatus', 'Giấy tờ pháp lý', 'Đã có sổ'], ['furnishedStatus', 'Nội thất', 'Đầy đủ']]) {
    if (mobile) {
      await page.getByTestId(`hn-row-${row}`).click()
      await page.getByRole('radio', { name: option, exact: true }).click()
    } else {
      await page.getByRole('combobox', { name: label, exact: true }).selectOption(option)
    }
  }
  await page.getByLabel('Giá bán').fill('8450000000')
  await page.getByLabel('Diện tích sử dụng').fill('96')
  await page.getByTestId('hn-next').click()
  if (mobile) await expect(page.getByTestId('hn-step-subtitle')).toHaveText('Bước 3: Xác nhận đăng tin')
  else await expect(page.getByTestId('hn-next')).toHaveText('Xác nhận đăng tin')
  await expect(page.getByTestId('hn-preview')).toContainText(TITLE)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
})

for (const layout of ['desktop', 'mobile']) {
  test(`tin đăng không có NPID giữ nguyên luồng HouseNow và không tạo hồ sơ HNRE (${layout})`, async ({ page }) => {
    if (layout === 'mobile') await page.setViewportSize(MOBILE)
    await fillPosting(page, '')
    await expect(page.getByTestId('hn-preview-rows')).not.toContainText('Mã định danh BĐS')
    await page.getByTestId('hn-next').click()
    await expect(page.getByTestId('hn-posting-result')).toContainText(layout === 'mobile' ? 'Đăng tin thành công!' : 'Thêm bất động sản thành công!')
    await expect(page.getByTestId('hn-sync-status')).toHaveCount(0)
    await page.getByTestId('hn-manage-listing').click()
    await expect(page.getByTestId('hn-detail-title')).toHaveText(TITLE)
    await expect(page.getByTestId('hn-verified-badge')).toHaveCount(0)
  })

  test(`NPID sai được sửa mà không mất nội dung, đồng bộ lại không tạo hồ sơ trùng (${layout})`, async ({ page }) => {
    if (layout === 'mobile') await page.setViewportSize(MOBILE)
    await fillPosting(page, 'NPID-HN-00000')
    await page.getByTestId('hn-next').click()
    await expect(page.getByTestId('hn-sync-status')).toContainText('Đang đồng bộ')
    await expect(page.getByTestId('hn-sync-status')).toContainText('Không tìm thấy Mã định danh BĐS')
    await page.getByTestId('hn-edit-npid').click()
    await expect(page.getByLabel('Tiêu đề tin đăng')).toHaveValue(TITLE)
    await expect(page.getByLabel('Giá bán')).toHaveValue('8.450.000.000')
    await page.getByLabel('Mã định danh BĐS').fill('npid-hn-09876')
    await page.getByTestId('hn-next').click()
    await page.getByTestId('hn-next').click()
    await expect(page.getByTestId('hn-sync-status')).toContainText('Đã đồng bộ với HNRE')
    await expect(page.getByTestId('hn-sync-status')).toContainText('HN-LST-79517')
    await expect(page.getByTestId('hn-representation-state')).toHaveText('Chờ xác nhận quyền đại diện')

    // Posting the same NPID again links to the existing dossier instead of creating a second one.
    await fillPosting(page, 'NPID-HN-09876')
    await page.getByTestId('hn-next').click()
    await expect(page.getByTestId('hn-sync-status')).toContainText('HNRE không tạo hồ sơ mới')
    const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem('hnre:property-cases:2026-12:v1') ?? '{}'))
    expect(Object.keys(stored)).toEqual(['hnre-case-09876'])
  })
}

test('Môi giới đăng HouseNow có NPID → Người bán xác nhận và sửa tin → badge xác thực → khai báo giao dịch có PTID', async ({ page }) => {
  await fillPosting(page, 'NPID-HN-09876')
  await expect(page.getByTestId('hn-preview-rows')).toContainText('NPID-HN-09876')
  await page.getByTestId('hn-next').click()
  await expect(page.getByTestId('hn-sync-status')).toContainText('Đã đồng bộ với HNRE')
  await expect(page.getByTestId('hn-sync-status')).toContainText('HNRE đã tự động gửi yêu cầu xác nhận quyền đại diện đến Người bán.')

  // The posting result offers no HNRE hand-off; the request already went to the Người bán.
  await expect(page.getByRole('button', { name: /Tiếp tục trên HNRE/ })).toHaveCount(0)

  // The Môi giới's photos stay with the listing after reloads and sign-ins, on HouseNow and HNRE.
  await page.goto('/')
  await signIn(page, 'agent')
  await page.goto('/#/vai-tro/agent/ho-so/NPID-HN-09876')
  const incoming = page.getByTestId('housenow-incoming-panel')
  await expect(incoming).toContainText(TITLE)
  await expect(page.getByTestId('housenow-incoming-photos').locator('img')).toHaveCount(4)
  await expect(page.getByTestId('housenow-incoming-ids')).toContainText('HN-LST-79517')
  await expect(page.getByTestId('housenow-incoming-ids')).toContainText('Phạm Q••• M•••')
  // The request already went out on sync; the Môi giới has nothing to send.
  await expect(page.getByTestId('housenow-incoming-statuses')).toContainText('Chờ xác nhận quyền đại diện')
  await expect(page.getByRole('button', { name: /Gửi yêu cầu đến Người bán/ })).toHaveCount(0)

  // Pending: the HouseNow listing shows no verification badge yet.
  await page.getByTestId('open-housenow-listing').click()
  await expect(page).toHaveURL(/#\/housenow\/tin\/HN-LST-79517$/)
  await expect(page.getByTestId('hn-detail-title')).toHaveText(TITLE)
  await expect(page.getByTestId('hn-verified-badge')).toHaveCount(0)
  await expect(page.getByTestId('hn-listing-detail').locator('.hn-gallery img')).toHaveAttribute('src', /^blob:/)

  await page.goto('/')
  await signIn(page, 'seller')
  await page.goto('/#/vai-tro/seller/cong-viec')
  await expect(page.getByRole('main')).toContainText('NPID-HN-09876')
  await expect(page.getByRole('main')).toContainText('Chờ Người bán xác nhận')
  await page.goto('/#/vai-tro/seller/ho-so/NPID-HN-09876')
  await expect(page.getByTestId('housenow-incoming-panel')).toContainText(TITLE)
  await page.getByRole('checkbox', { name: /Tôi đã kiểm tra Bất động sản, người đại diện, phạm vi và thời hạn/ }).check()
  await page.getByTestId('confirm-representation').click()
  await expect(page.getByTestId('object-plid')).toContainText('PLID-HN-00317')

  // After confirming, the Người bán edits the posting; the edited values are the ones shown.
  await page.getByTestId('edit-housenow-listing').click()
  const editForm = page.getByTestId('housenow-edit-form')
  await editForm.getByLabel('Tiêu đề', { exact: true }).fill(EDITED_TITLE)
  await editForm.getByLabel('Giá bán (VND)', { exact: true }).fill('8200000000')
  await editForm.getByLabel('Hướng ban công', { exact: true }).selectOption('Tây Nam')
  // The Người bán keeps the balcony direction off the public listing; photos have no switch.
  await editForm.getByRole('switch', { name: 'Công khai Hướng ban công' }).uncheck()
  await expect(editForm.getByTestId('public-balconyDirection').locator('..')).toContainText('Không công khai')
  await expect(editForm.getByRole('switch', { name: 'Công khai Tiêu đề' })).toBeChecked()
  await page.getByTestId('save-housenow-listing').click()
  await expect(page.getByTestId('housenow-edit-dialog')).toHaveCount(0)
  await expect(page.getByTestId('housenow-incoming-panel')).toContainText(EDITED_TITLE)
  await expect(page.getByTestId('housenow-incoming-panel')).toContainText('Tây Nam')
  await expect(page.getByTestId('housenow-incoming-ids')).toContainText('Hướng ban côngKhông công khai')
  await expect(page.getByTestId('housenow-content-source')).toContainText('Người bán đã chỉnh sửa')

  // Verified: the same HouseNow listing shows the badge and its verification drawer.
  await page.goto('/#/housenow/tin/HN-LST-79517')
  await expect(page.getByTestId('hn-detail-title')).toHaveText(EDITED_TITLE)
  await expect(page.getByTestId('hn-listing-detail')).toContainText('8,2 tỷ')
  await expect(page.getByTestId('hn-listing-detail')).not.toContainText('Tây Nam')
  await page.getByTestId('hn-verified-badge').click()
  const drawer = page.getByTestId('hn-verification-drawer')
  await expect(drawer).toContainText('Thông tin xác thực')
  await expect(drawer).toContainText('Mã rao bánPLID-HN-00317')
  await expect(drawer).not.toContainText('NPID-HN-09876')
  await expect(drawer).toContainText('HNRE')
  await expect(drawer).not.toContainText('Trần Văn An')
  await drawer.getByRole('button', { name: 'Đã hiểu!' }).click()
  await expect(drawer).toHaveCount(0)

  // Transaction: the original declaration, Khai báo giao dịch opens its popup.
  await page.goto('/')
  await signIn(page, 'agent')
  await page.goto('/#/vai-tro/agent/ho-so/NPID-HN-09876')
  await expect(page.getByText('Chuẩn bị công chứng')).toHaveCount(0)
  await openDeclaration(page)
  await page.getByLabel('Hợp đồng chuyển nhượng đã công chứng').setInputFiles({ name: 'hop-dong.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7 fixture') })
  await page.getByTestId('submit-transaction-declaration').click()
  await expect(page.getByTestId('object-ptid')).toContainText('PTID-HN-00117')
})

test('Đặt lại từ đầu xóa tin đăng HouseNow và hồ sơ đã liên kết', async ({ page }) => {
  await fillPosting(page, 'NPID-HN-09876')
  await page.getByTestId('hn-next').click()
  await expect(page.getByTestId('hn-sync-status')).toContainText('Đã đồng bộ với HNRE')
  await page.getByTestId('hn-reset').click()
  await expect(page).toHaveURL(/#\/housenow\/dang-tin$/)
  await expect(page.getByTestId('hn-posting-form')).toBeVisible()
  await expect(page.getByLabel('Tiêu đề tin đăng')).toHaveValue('')
  await expect(page.getByTestId('hn-photo-grid')).toHaveCount(0)
  await page.goto('/#/housenow')
  await expect(page.getByTestId('hn-my-listings')).toContainText('Bạn chưa có tin đăng nào.')
})
