import { expect, test } from '@playwright/test'
import {
  VMLS_TUTORIAL_DOCUMENT,
  VMLS_TUTORIAL_STEPS,
} from '../src/demos/vmls/tutorialConfig.js'

const ACTORS = ['agent', 'seller', 'seller', 'agent', 'agent', 'vmls', 'seller', 'buyer', 'buyer']
const ACTOR_LABELS = { agent: 'Môi giới', seller: 'Người bán', vmls: 'Vận hành HNRE', buyer: 'Người mua' }
const V5_STORAGE_KEY = 'vmls:phu-thuong:2026-08:v8'

function root(page) {
  return page.locator('[data-tutorial-root]')
}

function stepConfig(step) {
  return VMLS_TUTORIAL_STEPS[step - 1]
}

function stepTarget(page, step) {
  return page.locator(stepConfig(step).cta.selector)
}

function gateTarget(page, step) {
  return page.locator(stepConfig(step).gate.selector)
}

async function expectCtaRingAround(page, selector) {
  await expect.poll(async () => page.evaluate((targetSelector) => {
    const target = document.querySelector(targetSelector)
    const ring = document.querySelector('[data-tutorial-highlight="cta"]')
    const header = document.querySelector('[data-guide-slot="workspace-header"]')
    if (!target || !ring || !header || getComputedStyle(ring).visibility === 'hidden') return false

    const targetRect = target.getBoundingClientRect()
    const ringRect = ring.getBoundingClientRect()
    const viewportTop = header.getBoundingClientRect().bottom
    const expected = {
      left: Math.max(0, targetRect.left - 11),
      top: Math.max(viewportTop, targetRect.top - 11),
      right: Math.min(window.innerWidth, targetRect.right + 11),
      bottom: Math.min(window.innerHeight, targetRect.bottom + 11),
    }

    return Math.abs(ringRect.left - expected.left) < 2
      && Math.abs(ringRect.top - expected.top) < 2
      && Math.abs(ringRect.width - Math.max(0, expected.right - expected.left)) < 2
      && Math.abs(ringRect.height - Math.max(0, expected.bottom - expected.top)) < 2
  }, selector)).toBe(true)
}

async function expectPosition(page, step) {
  await expect(root(page)).toHaveAttribute('data-step', String(step))
  await expect(root(page)).toHaveAttribute('data-actor', ACTORS[step - 1])
  await expect.poll(() => new URL(page.url()).search).toBe(`?step=${step}`)

  await expect(page.getByTestId('workspace-account')).toContainText(ACTOR_LABELS[ACTORS[step - 1]])
  await expect(page.getByTestId('logout')).toHaveCount(0)
  await expect(stepTarget(page, step)).toHaveCount(1)
  await expect(page.locator('[data-tutorial-highlight="cta"]')).toHaveCount(1)
  const gate = stepConfig(step).gate
  const gateSatisfied = gate ? await gateTarget(page, step).isChecked() : true
  await expect(page.locator('[data-tutorial-highlight="info"]')).toHaveCount(
    stepConfig(step).annotations.length - (gate && !gateSatisfied ? 1 : 0),
  )
}

async function openCtaGuide(page, step) {
  const target = stepTarget(page, step)
  await target.focus()
  await expect(page.locator('[data-tutorial-guide]')).toBeVisible()
  await expect(page.locator('[data-tutorial-guide]')).toHaveAttribute(
    'data-tutorial-guide-kind',
    'cta',
  )
}

async function clickGuideControl(page, step, selector) {
  await openCtaGuide(page, step)
  await page.locator(selector).click()
}

function boxesOverlap(first, second) {
  return first.x < second.x + second.width
    && first.x + first.width > second.x
    && first.y < second.y + second.height
    && first.y + first.height > second.y
}

test('the full nine-step journey preserves consent gates, events, history and local-only state', async ({ page }) => {
  const requestedUrls = []
  page.on('request', (request) => requestedUrls.push(request.url()))

  await page.addInitScript(({ storageKey }) => {
    window.localStorage.setItem(storageKey, 'keep-v5-state-unchanged')
    window.localStorage.setItem('tutorial:sentinel', 'keep-tutorial-sentinel')
  }, { storageKey: V5_STORAGE_KEY })

  await page.goto('/demo/vmls/')
  await expectPosition(page, 1)
  await expect(page.locator('[data-tutorial-guide]')).toBeHidden()
  await expect(page.locator('.tutorial-controller, .spotlight-blocker')).toHaveCount(0)
  await expect(page.locator('.tutorial-layer')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(page.locator('.vmls-tutorial-complete-backdrop')).toHaveCount(0)
  await expect(page.getByTestId('reset-data')).toBeDisabled()
  await expect(page.getByTestId('notification-bell')).toBeDisabled()
  await expect(page.getByRole('link', { name: 'Bỏ qua điều hướng' })).not.toHaveAttribute(
    'aria-disabled',
    'true',
  )
  expect(await page.getByTestId('representation-request-form').locator('input, select').evaluateAll(
    (controls) => controls.every((control) => control.disabled),
  )).toBe(true)

  await stepTarget(page, 1).click()
  await expectPosition(page, 2)

  const representationConsent = page.locator(
    '[data-guide-slot="representation-confirmation-consent"] input',
  )
  await expect(representationConsent).toHaveAttribute('required', '')
  await expect(representationConsent).not.toBeChecked()
  await expect(stepTarget(page, 2)).toBeDisabled()
  await representationConsent.scrollIntoViewIfNeeded()
  await expectCtaRingAround(page, stepConfig(2).gate.selector)
  await representationConsent.check()
  await expect(stepTarget(page, 2)).toBeEnabled()
  await expectCtaRingAround(page, stepConfig(2).cta.selector)
  await stepTarget(page, 2).click()
  await expectPosition(page, 3)
  await expect(page.getByTestId('object-plid')).not.toContainText('Chưa cấp')

  const sharingConsent = page.locator('[data-guide-slot="listing-sharing-consent"] input')
  await expect(stepTarget(page, 3)).toBeDisabled()
  expect(await page.locator('[data-guide-slot="listing-sharing-groups"] input').evaluateAll(
    (controls) => controls.every((control) => control.disabled),
  )).toBe(true)
  await sharingConsent.scrollIntoViewIfNeeded()
  await expectCtaRingAround(page, stepConfig(3).gate.selector)
  await sharingConsent.check()
  await expect(stepTarget(page, 3)).toBeEnabled()
  await expectCtaRingAround(page, stepConfig(3).cta.selector)
  await stepTarget(page, 3).click()
  await expectPosition(page, 4)

  await stepTarget(page, 4).click()
  await expectPosition(page, 5)
  await expect(page.getByTestId('house-now-snapshot')).toBeVisible()
  await expect(page.locator('input[type="file"]')).toHaveCount(0)
  expect(await page.locator('[data-guide-slot="transaction-declaration-details"] input').evaluateAll(
    (controls) => controls.every((control) => control.disabled || control.readOnly),
  )).toBe(true)

  const pdfLink = page.getByRole('link', { name: 'Mở PDF hợp đồng' })
  await expect(pdfLink).toHaveAttribute('href', VMLS_TUTORIAL_DOCUMENT.href)
  await pdfLink.click({ trial: true })
  await expect(page.getByText(VMLS_TUTORIAL_DOCUMENT.fileName, { exact: true })).toBeVisible()
  await expect(page.locator('[data-guide-slot="transaction-declaration-documents"]')).not.toContainText('0 MB')
  const pdfResponse = await page.request.get(new URL(VMLS_TUTORIAL_DOCUMENT.href, page.url()).href)
  expect(pdfResponse.ok()).toBe(true)
  expect(pdfResponse.headers()['content-type']).toContain('application/pdf')
  expect((await pdfResponse.body()).byteLength).toBe(VMLS_TUTORIAL_DOCUMENT.sizeBytes)

  await stepTarget(page, 5).click()
  await expectPosition(page, 6)
  await expect(page.getByTestId('object-ptid')).not.toContainText('Chưa cấp')
  await expect(page.getByTestId('sync-357')).toBeDisabled()
  await expect(page.getByTestId('sync-357')).toContainText('Không cần thao tác')
  await expect(page.getByTestId('app-shell')).not.toContainText('Nguồn 357')
  await expect(page.getByTestId('advance-processing')).toContainText(
    'Đồng bộ đến bước 12 · Chờ thực hiện NVTC',
  )
  await expect(page.locator('[data-guide-slot="processing-timeline"] li.is-done')).toHaveCount(0)

  await stepTarget(page, 6).click()
  await expectPosition(page, 7)
  await expect(page.locator('[data-guide-slot="processing-timeline"] li.is-done')).toHaveCount(11)
  await expect(page.locator('[data-guide-slot="processing-timeline"] li.is-current')).toContainText('Hồ sơ đang ở bước 12')
  await expect(page.locator('[data-guide-slot="processing-tax"]')).toContainText(
    'Cần thực hiện nghĩa vụ tài chính',
  )

  const sellerNotification = page.locator(
    '[data-guide-slot="role-inbox-notifications"] .v5-inbox-item.is-unread',
  )
  await expect(sellerNotification).toBeDisabled()
  await expect(sellerNotification).toContainText('Có thông báo nghĩa vụ tài chính')
  await expect(sellerNotification).toContainText(
    'Cơ quan Thuế đã phát hành Thông báo thuế. Hồ sơ đang chờ công dân thực hiện nghĩa vụ tài chính.',
  )
  const sellerMessage = await sellerNotification.innerText()
  expect(sellerMessage).not.toMatch(/18[.,\s]?400|VND|₫|đồng|phải chịu|người chịu/iu)

  await openCtaGuide(page, 7)
  await expect(page.locator('[data-chapter-select]')).toHaveCount(0)
  await expect(page.locator('[data-tutorial-coachmark-action]')).toHaveText(
    'Tiếp tục xử lý liên cơ quan',
  )
  await page.locator('[data-tutorial-coachmark-action]').click()
  await expectPosition(page, 8)
  await expect(page.locator('[data-guide-slot="processing-timeline"] li.is-done')).toHaveCount(17)

  const buyerNotification = page.locator(
    '[data-guide-slot="role-inbox-notifications"] .v5-inbox-item.is-unread',
  )
  await expect(buyerNotification).toContainText('Hồ sơ sang tên đã hoàn thành')
  await expect(buyerNotification).toContainText(
    'Kết quả đã sẵn sàng. Vui lòng đến VPĐKĐĐ để nhận Giấy chứng nhận.',
  )
  await expect(buyerNotification).not.toContainText('đã nhận Giấy chứng nhận')
  await expect(page.getByTestId('listing-created-panel')).toContainText('Đã phát hành')
  await expect(page.getByTestId('listing-created-panel')).not.toContainText('Chưa phát hành')
  await expect(page.getByTestId('listing-created-panel')).not.toContainText('Quyền đại diện')

  await expect(stepTarget(page, 8)).toHaveAttribute('aria-selected', 'false')
  await stepTarget(page, 8).click()
  await expectPosition(page, 9)
  await expect(page.locator('[data-guide-slot="property-history-panel"]')).toBeVisible()
  await expect(page.locator('[data-guide-slot="property-history-transfers"]')).toBeVisible()
  await expect(page.locator('[data-guide-slot="property-history-security-interests"]')).toBeVisible()
  await expect(page.locator('[data-guide-slot="property-history-loans"]')).toBeVisible()
  await expect(page.locator('[data-guide-slot="property-history-provenance"]')).toBeVisible()
  await expect(page.locator('[data-guide-slot="property-history-tab"]')).toHaveAttribute(
    'aria-selected',
    'true',
  )

  await openCtaGuide(page, 9)
  await page.locator('[data-tutorial-coachmark-action]').click()
  const completeDialog = page.locator('[data-tutorial-complete]')
  await expect(completeDialog).toBeVisible()
  await expect(completeDialog).toContainText('Hoàn tất tutorial HNRE')
  await expect(page.locator('.vmls-tutorial-complete-backdrop')).toBeVisible()
  await expect(completeDialog.getByRole('button').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(completeDialog).toHaveCount(0)
  await expect(stepTarget(page, 9)).toBeFocused()
  await expect(page.locator('[data-tutorial-guide]')).toBeVisible()

  expect(await page.evaluate((storageKey) => window.localStorage.getItem(storageKey), V5_STORAGE_KEY))
    .toBe('keep-v5-state-unchanged')
  expect(await page.evaluate(() => window.localStorage.getItem('tutorial:sentinel')))
    .toBe('keep-tutorial-sentinel')
  const origin = new URL(page.url()).origin
  const crossOriginRequests = requestedUrls.filter((rawUrl) => {
    const url = new URL(rawUrl)
    return ['http:', 'https:'].includes(url.protocol) && url.origin !== origin
  })
  expect(crossOriginRequests).toEqual([])
})

test('all deep links restore their independent actor snapshot and invalid queries fail closed', async ({ page }) => {
  test.setTimeout(120_000)

  for (let step = 1; step <= VMLS_TUTORIAL_STEPS.length; step += 1) {
    await page.goto(`/demo/vmls/?step=${step}`)
    await expectPosition(page, step)
    await expect(page.locator('[data-tutorial-guide]')).toBeHidden()

    if (step === 3) await expect(page.getByTestId('object-plid')).not.toContainText('Chưa cấp')
    if (step === 5) await expect(page.getByTestId('house-now-snapshot')).toBeVisible()
    if (step === 6) await expect(page.getByTestId('object-ptid')).not.toContainText('Chưa cấp')
    if (step === 7) await expect(page.locator('[data-guide-slot="processing-timeline"] li.is-done')).toHaveCount(11)
    if (step === 8) await expect(page.locator('[data-guide-slot="processing-timeline"] li.is-done')).toHaveCount(17)
    if (step === 9) {
      await expect(page.locator('[data-guide-slot="property-history-panel"]')).toBeVisible()
      await expect(page.locator('[data-guide-slot="property-history-tab"]')).toHaveAttribute(
        'aria-selected',
        'true',
      )
    }
  }

  for (const query of [
    '',
    '?step=',
    '?step=0',
    '?step=10',
    '?step=1.5',
    '?step=01',
    '?step=2&step=3',
    '?step=2&extra=true',
    '?chapter=vmls&step=2',
  ]) {
    await page.goto(`/demo/vmls/${query}`)
    await expectPosition(page, 1)
    await expect(page.locator('[data-tutorial-guide]')).toBeHidden()
  }
})

test('guide Back, Reset and browser navigation are URL-driven', async ({ page }) => {
  await page.goto('/demo/vmls/?step=1')
  await stepTarget(page, 1).click()
  await expectPosition(page, 2)

  await page.goBack()
  await expectPosition(page, 1)
  await page.goForward()
  await expectPosition(page, 2)

  await page.locator('[data-guide-slot="representation-confirmation-consent"] input').check()
  await clickGuideControl(page, 2, '[data-tutorial-back]')
  await expectPosition(page, 1)

  await stepTarget(page, 1).click()
  await expectPosition(page, 2)
  await page.locator('[data-guide-slot="representation-confirmation-consent"] input').check()
  await clickGuideControl(page, 2, '[data-tutorial-reset]')
  await expectPosition(page, 1)

  await page.goto('/demo/vmls/?step=7')
  await expectPosition(page, 7)
  await page.reload()
  await expectPosition(page, 7)

  await page.goto('/demo/vmls/?step=8')
  await stepTarget(page, 8).click()
  await expectPosition(page, 9)
  await page.goBack()
  await expectPosition(page, 8)
  await expect(page.locator('[data-guide-slot="property-history-tab"]')).toHaveAttribute(
    'aria-selected',
    'false',
  )
  await page.goForward()
  await expectPosition(page, 9)
  await expect(page.locator('[data-guide-slot="property-history-panel"]')).toBeVisible()
  await clickGuideControl(page, 9, '[data-tutorial-back]')
  await expectPosition(page, 8)
  await expect(page.locator('[data-guide-slot="property-history-tab"]')).toHaveAttribute(
    'aria-selected',
    'false',
  )

  await page.goto('/demo/vmls/?step=9')
  await clickGuideControl(page, 9, '[data-tutorial-reset]')
  await expectPosition(page, 1)
})

test('keyboard operation reaches domain CTAs and coachmark actions without exposing a controller', async ({ page }) => {
  await page.goto('/demo/vmls/?step=1')
  await stepTarget(page, 1).focus()
  await stepTarget(page, 1).press('Enter')
  await expectPosition(page, 2)

  const representationConsent = page.locator(
    '[data-guide-slot="representation-confirmation-consent"] input',
  )
  await representationConsent.focus()
  await representationConsent.press('Space')
  await expect(representationConsent).toBeChecked()
  await stepTarget(page, 2).focus()
  await stepTarget(page, 2).press('Space')
  await expectPosition(page, 3)

  const sharingConsent = page.locator('[data-guide-slot="listing-sharing-consent"] input')
  await sharingConsent.focus()
  await sharingConsent.press('Space')
  await expect(sharingConsent).toBeChecked()
  await stepTarget(page, 3).focus()
  await stepTarget(page, 3).press('Enter')
  await expectPosition(page, 4)

  await stepTarget(page, 4).focus()
  await stepTarget(page, 4).press('Space')
  await expectPosition(page, 5)

  await stepTarget(page, 5).focus()
  await stepTarget(page, 5).press('Enter')
  await expectPosition(page, 6)

  await stepTarget(page, 6).focus()
  await stepTarget(page, 6).press('Space')
  await expectPosition(page, 7)

  await openCtaGuide(page, 7)
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-tutorial-guide]')).toBeHidden()
  await expect(stepTarget(page, 7)).toBeFocused()

  await stepTarget(page, 7).press('Tab')
  await expect(page.locator('[data-tutorial-coachmark-action]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expectPosition(page, 8)

  await stepTarget(page, 8).focus()
  await stepTarget(page, 8).press('Enter')
  await expectPosition(page, 9)

  await openCtaGuide(page, 9)
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-tutorial-coachmark-action]')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.locator('[data-tutorial-complete]')).toBeVisible()
})

test('rejected tutorial tab changes keep focus aligned with the selected workspace view', async ({ page }) => {
  await page.goto('/demo/vmls/?step=1')
  const overviewTab = page.getByTestId('workspace-overview-tab')
  const historyTab = page.getByTestId('workspace-property-history-tab')

  await overviewTab.focus()
  await overviewTab.press('ArrowRight')
  await expectPosition(page, 1)
  await expect(overviewTab).toBeFocused()
  await expect(overviewTab).toHaveAttribute('aria-selected', 'true')
  await expect(historyTab).toHaveAttribute('aria-selected', 'false')

  await page.goto('/demo/vmls/?step=9')
  await expect(historyTab).toHaveAttribute('aria-selected', 'true')
  await historyTab.focus()
  await historyTab.press('ArrowLeft')
  await expectPosition(page, 9)
  await expect(historyTab).toBeFocused()
  await expect(historyTab).toHaveAttribute('aria-selected', 'true')
  await expect(overviewTab).toHaveAttribute('aria-selected', 'false')
})

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
]) {
  test(`coachmarks stay in-view and do not cover highlighted targets at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize(viewport)

    for (let step = 1; step <= VMLS_TUTORIAL_STEPS.length; step += 1) {
      await page.goto(`/demo/vmls/?step=${step}`)
      await expectPosition(page, step)

      if (stepConfig(step).gate) {
        await gateTarget(page, step).check()
      }

      const target = stepTarget(page, step)
      const guide = page.locator('[data-tutorial-guide]')

      for (const annotation of stepConfig(step).annotations) {
        await page.locator(annotation.selector).evaluate((element) => {
          element.scrollIntoView({ block: 'center', inline: 'nearest' })
        })
        await page.mouse.move(1, 1)
        const highlight = page.locator(
          `[data-tutorial-highlight-key="${annotation.target}"]`,
        )
        await expect.poll(async () => (await highlight.boundingBox())?.height ?? 0).toBeGreaterThan(0)
        await highlight.focus()
        await expect(guide).toBeVisible()
        await expect(guide).toHaveAttribute('data-tutorial-guide-kind', 'info')
        await expect(guide).toContainText(annotation.title)

        const highlightBox = await highlight.boundingBox()
        const guideBox = await guide.boundingBox()
        expect(highlightBox).not.toBeNull()
        expect(guideBox).not.toBeNull()
        expect(boxesOverlap(highlightBox, guideBox)).toBe(false)
        expect(guideBox.x).toBeGreaterThanOrEqual(0)
        const headerBottom = await page.locator('[data-guide-slot="workspace-header"]').evaluate(
          (header) => header.getBoundingClientRect().bottom,
        )
        expect(highlightBox.y).toBeGreaterThanOrEqual(headerBottom - 1)
        expect(guideBox.y).toBeGreaterThanOrEqual(headerBottom)
        expect(guideBox.x + guideBox.width).toBeLessThanOrEqual(viewport.width + 1)
        expect(guideBox.y + guideBox.height).toBeLessThanOrEqual(viewport.height + 1)

        await page.keyboard.press('Escape')
        await expect(guide).toBeHidden()
        await highlight.evaluate((element) => element.blur())
      }

      await target.evaluate((element) => {
        element.scrollIntoView({ block: 'center', inline: 'nearest' })
      })
      await expectCtaRingAround(page, stepConfig(step).cta.selector)
      const ctaHighlightBox = await page.locator('[data-tutorial-highlight="cta"]').boundingBox()
      expect(ctaHighlightBox).not.toBeNull()
      const headerBottom = await page.locator('[data-guide-slot="workspace-header"]').evaluate(
        (header) => header.getBoundingClientRect().bottom,
      )
      expect(ctaHighlightBox.y).toBeGreaterThanOrEqual(headerBottom - 1)
      const visibleInfoBoxes = await page.locator('[data-tutorial-highlight="info"]').evaluateAll(
        (highlights) => highlights.flatMap((highlight) => {
          const rect = highlight.getBoundingClientRect()
          const style = getComputedStyle(highlight)
          if (style.visibility === 'hidden' || rect.width <= 0 || rect.height <= 0) return []
          return [{ x: rect.x, y: rect.y, width: rect.width, height: rect.height }]
        }),
      )
      for (const infoBox of visibleInfoBoxes) {
        expect(
          boxesOverlap(infoBox, ctaHighlightBox),
          `info ring overlaps the CTA ring at step ${step} (${viewport.width}px)`,
        ).toBe(false)
      }
      await target.hover()
      await expect(guide).toBeVisible()
      await expect(guide).toHaveAttribute('data-tutorial-guide-kind', 'cta')

      const targetBox = await target.boundingBox()
      const guideBox = await guide.boundingBox()
      expect(targetBox).not.toBeNull()
      expect(guideBox).not.toBeNull()
      expect(boxesOverlap(targetBox, guideBox)).toBe(false)
      expect(guideBox.x).toBeGreaterThanOrEqual(0)
      expect(guideBox.y).toBeGreaterThanOrEqual(0)
      expect(guideBox.x + guideBox.width).toBeLessThanOrEqual(viewport.width + 1)
      expect(guideBox.y + guideBox.height).toBeLessThanOrEqual(viewport.height + 1)

      await page.keyboard.press('Escape')
      await expect(guide).toBeHidden()
    }
  })
}

test('HNRE uses directional scroll cues and hands keyboard focus to the revealed CTA', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('/demo/vmls/?step=6')
  await expectPosition(page, 6)

  const target = stepTarget(page, 6)
  const downCue = page.locator('[data-tutorial-scroll-cue="down"]')
  await expect(downCue).toBeVisible()
  await expect(downCue).toContainText('Cuộn xuống để đến thao tác tiếp theo')
  await expect(page.locator('[data-tutorial-highlight="cta"]')).toHaveCSS('visibility', 'hidden')
  await downCue.click()
  await expect(page.locator('[data-tutorial-scroll-cue]')).toHaveCount(0)
  await expect(target).toBeFocused()
  await expectCtaRingAround(page, stepConfig(6).cta.selector)

  await page.keyboard.press('Escape')
  await page.evaluate((selector) => {
    const element = document.querySelector(selector)
    const documentTop = element.getBoundingClientRect().top + window.scrollY
    window.scrollTo({
      top: documentTop + element.getBoundingClientRect().height + 96,
      behavior: 'instant',
    })
  }, stepConfig(6).cta.selector)

  const upCue = page.locator('[data-tutorial-scroll-cue="up"]')
  await expect(upCue).toBeVisible()
  await expect(upCue).toContainText('Cuộn lên để đến thao tác tiếp theo')
  await expect(page.locator('[data-tutorial-highlight="cta"]')).toHaveCSS('visibility', 'hidden')
  await upCue.click()
  await expect(page.locator('[data-tutorial-scroll-cue]')).toHaveCount(0)
  await expect(target).toBeFocused()
  await expectCtaRingAround(page, stepConfig(6).cta.selector)
})

test('highlight paint is clipped below the sticky HNRE header', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/demo/vmls/?step=3')
  await expectPosition(page, 3)

  const annotation = stepConfig(3).annotations[0]
  await page.evaluate((selector) => {
    const target = document.querySelector(selector)
    const header = document.querySelector('[data-guide-slot="workspace-header"]')
    const targetRect = target.getBoundingClientRect()
    const headerBottom = header.getBoundingClientRect().bottom
    window.scrollBy({ top: targetRect.top - headerBottom + 24, behavior: 'instant' })
  }, annotation.selector)

  const highlight = page.locator(`[data-tutorial-highlight-key="${annotation.target}"]`)
  await expect.poll(async () => page.evaluate(({ selector, target }) => {
    const source = document.querySelector(selector).getBoundingClientRect()
    const ring = document.querySelector(
      `[data-tutorial-highlight-key="${CSS.escape(target)}"]`,
    ).getBoundingClientRect()
    const headerBottom = document.querySelector(
      '[data-guide-slot="workspace-header"]',
    ).getBoundingClientRect().bottom
    return source.top < headerBottom
      && source.bottom > headerBottom
      && ring.top >= headerBottom - 1
      && ring.height > 4
  }, { selector: annotation.selector, target: annotation.target })).toBe(true)
  await expect(highlight).toBeVisible()
  await expect(page.locator('.tutorial-highlights-viewport')).toHaveCSS('overflow', 'hidden')
})

test('an explanatory highlight opens only on hover or focus and Escape restores focus', async ({ page }) => {
  await page.goto('/demo/vmls/?step=1')
  await expectPosition(page, 1)

  const guide = page.locator('[data-tutorial-guide]')
  const highlight = page.locator('[data-tutorial-highlight="info"]').first()
  await expect(guide).toBeHidden()
  await highlight.hover()
  await expect(guide).toBeVisible()
  await expect(guide).toHaveAttribute('data-tutorial-guide-kind', 'info')
  await page.keyboard.press('Escape')
  await expect(guide).toBeHidden()

  await highlight.focus()
  await expect(guide).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(guide).toBeHidden()
  await expect(highlight).toBeFocused()
})

test('tutorial assets are complete, local and free of loading placeholders', async ({ page }) => {
  const requestedUrls = []
  page.on('request', (request) => requestedUrls.push(request.url()))
  await page.goto('/demo/vmls/?step=5')
  await expectPosition(page, 5)

  await expect(page.locator('video, [aria-busy="true"], [class*="spinner" i]')).toHaveCount(0)
  const brokenImages = await page.locator('img').evaluateAll((images) => images
    .filter((image) => image.naturalWidth === 0)
    .map((image) => image.currentSrc || image.src))
  expect(brokenImages).toEqual([])

  const origin = new URL(page.url()).origin
  const external = requestedUrls.filter((rawUrl) => {
    const url = new URL(rawUrl)
    return ['http:', 'https:'].includes(url.protocol) && url.origin !== origin
  })
  expect(external).toEqual([])
})
