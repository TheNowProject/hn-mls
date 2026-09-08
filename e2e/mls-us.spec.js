import { expect, test } from '@playwright/test'
import { CHAPTERS as TUTORIAL_CHAPTERS } from '../src/demos/mls-us/tutorialConfig.js'

const CHAPTER_STEP_COUNTS = {
  listing: 5,
  history: 5,
  cma: 5,
}

const ORDERED_POSITIONS = Object.entries(CHAPTER_STEP_COUNTS).flatMap(([chapter, count]) => (
  Array.from({ length: count }, (_, index) => ({ chapter, step: index + 1 }))
))

function tutorialRoot(page) {
  return page.locator('[data-tutorial-root]')
}

function currentTarget(page) {
  return page.locator('[data-tutorial-target="true"]')
}

function getStepConfig(chapter, step) {
  return TUTORIAL_CHAPTERS.find(({ id }) => id === chapter).steps[step - 1]
}

async function expectPosition(page, chapter, step) {
  const root = tutorialRoot(page)
  await expect(root).toHaveAttribute('data-chapter', chapter)
  await expect(root).toHaveAttribute('data-step', String(step))
  await expect.poll(() => {
    const url = new URL(page.url())
    return {
      chapter: url.searchParams.get('chapter'),
      step: url.searchParams.get('step'),
    }
  }).toEqual({ chapter, step: String(step) })
  await expect(currentTarget(page)).toHaveCount(1)
  await expect(currentTarget(page)).toBeVisible()
  const stepConfig = getStepConfig(chapter, step)
  await expect(page.locator('[data-tutorial-highlight="cta"]')).toHaveCount(1)
  await expect(page.locator('[data-tutorial-highlight="info"]')).toHaveCount(stepConfig.annotations.length)
  for (const annotation of stepConfig.annotations) {
    await expect(page.locator(`[data-tutorial-annotation="${annotation.target}"]`)).toHaveCount(1)
  }
}

async function openGuide(page) {
  await currentTarget(page).focus()
  await expect(page.locator('[data-tutorial-guide]')).toBeVisible()
}

async function clickGuideControl(page, selector) {
  await openGuide(page)
  await page.locator(selector).click()
}

async function chooseChapter(page, chapter) {
  await openGuide(page)
  await page.locator('[data-chapter-select]').selectOption(chapter)
  await expectPosition(page, chapter, 1)
}

async function expectHistoryAdvance(page) {
  await expectPosition(page, 'cma', 1)

  const toast = page.locator('[data-tutorial-toast][role="status"]')
  await expect(toast).toHaveText('History complete')
  await expect(toast).toHaveAttribute('aria-live', 'polite')
  await expect(toast).toHaveAttribute('aria-atomic', 'true')
  await expect(page.locator('[data-tutorial-complete], [data-tutorial-result]')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.rl-experience, .rl-record-layout')).toHaveCount(0)
  await expect(page.locator('.vendor-experience-host')).not.toHaveAttribute('inert', '')
}

async function finishCurrentChapter(page, chapter) {
  const stepCount = CHAPTER_STEP_COUNTS[chapter]
  for (let step = 1; step <= stepCount; step += 1) {
    await expectPosition(page, chapter, step)
    await currentTarget(page).click()

    if (step < stepCount) {
      await expectPosition(page, chapter, step + 1)
    }
  }

  if (chapter === 'history') {
    await expectHistoryAdvance(page)
    return
  }

  await expect(page.locator('[data-tutorial-complete]')).toBeVisible()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText(/Hoàn tất/u)
  const firstDialogButton = dialog.getByRole('button').first()
  const lastDialogButton = dialog.getByRole('button').last()
  await expect(firstDialogButton).toBeFocused()
  await firstDialogButton.press('Shift+Tab')
  await expect(lastDialogButton).toBeFocused()
  await lastDialogButton.press('Tab')
  await expect(firstDialogButton).toBeFocused()
  await expect(page.locator('.vendor-experience-host')).toHaveAttribute('inert', '')
}

test('tutorial starts at Listing and its controls navigate, go back, and reset', async ({ page }) => {
  await page.goto('/demo/mls-us/')
  await expectPosition(page, 'listing', 1)
  const guide = page.locator('[data-tutorial-guide]')
  await expect(guide).toBeHidden()
  await expect(guide).toHaveAttribute('inert', '')
  await expect(page.locator('.tutorial-controller')).toHaveCount(0)
  await expect(guide.locator('[data-tutorial-guide-controls]')).toHaveCount(1)
  await expect(page.locator('[data-tutorial-back]')).toBeDisabled()
  await expect(currentTarget(page)).toHaveAttribute('aria-describedby', /tutorial-cta-description/u)
  await expect(page.locator('.spotlight-blocker')).toHaveCount(0)

  const listingStep = getStepConfig('listing', 1)
  const firstInfo = page.locator('[data-tutorial-highlight="info"]').first()
  await firstInfo.hover()
  await expect(guide).toBeVisible()
  await expect(guide).toHaveAttribute('data-tutorial-guide-kind', 'info')
  await expect(guide).toContainText(listingStep.annotations[0].title)
  await expect(guide).toContainText(listingStep.annotations[0].body)
  await expect(guide.locator('[data-tutorial-guide-controls]')).toHaveCount(0)
  await firstInfo.click()
  await expectPosition(page, 'listing', 1)
  await page.keyboard.press('Escape')
  await expect(guide).toBeHidden()
  await firstInfo.evaluate((element) => element.blur())

  await firstInfo.focus()
  await expect(guide).toBeVisible()
  await expect(guide).toHaveAttribute('data-tutorial-guide-kind', 'info')
  await page.keyboard.press('Escape')
  await expect(guide).toBeHidden()
  await expect(firstInfo).toBeFocused()

  await currentTarget(page).hover()
  await expect(guide).toBeVisible()
  await expect(guide).toHaveAttribute('data-tutorial-guide-kind', 'cta')
  await expect(guide).toContainText(listingStep.cta.title)
  await expect(guide).toContainText(`Tiếp theo: ${listingStep.cta.next}`)
  await expect(guide).not.toHaveAttribute('inert', '')
  await expect(guide.locator('[data-tutorial-guide-controls]')).toBeVisible()
  const ctaHighlightBox = await page.locator('[data-tutorial-highlight="cta"]').boundingBox()
  const ctaTargetBox = await currentTarget(page).boundingBox()
  expect(ctaHighlightBox.width).toBeGreaterThan(ctaTargetBox.width)
  expect(ctaHighlightBox.height).toBeGreaterThan(ctaTargetBox.height)
  const ringStyles = await page.locator('.tutorial-highlight').evaluateAll((elements) => elements.map((element) => ({
    kind: element.dataset.tutorialHighlight,
    borderColor: getComputedStyle(element).borderTopColor,
    borderWidth: getComputedStyle(element).borderTopWidth,
  })))
  const infoRing = ringStyles.find(({ kind }) => kind === 'info')
  const ctaRing = ringStyles.find(({ kind }) => kind === 'cta')
  expect(ctaRing.borderColor).not.toBe(infoRing.borderColor)
  expect(Number.parseFloat(ctaRing.borderWidth)).toBeGreaterThan(Number.parseFloat(infoRing.borderWidth))
  const targetBox = await currentTarget(page).boundingBox()
  const guideBox = await guide.boundingBox()
  await page.mouse.move(
    (targetBox.x + targetBox.width / 2 + guideBox.x + guideBox.width / 2) / 2,
    (targetBox.y + targetBox.height / 2 + guideBox.y + guideBox.height / 2) / 2,
  )
  await page.waitForTimeout(550)
  await expect(guide).toBeVisible()
  await guide.hover()
  await expect(guide).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(guide).toBeHidden()

  await currentTarget(page).focus()
  await expect(guide).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-chapter-select]')).toBeFocused()
  await expect(guide).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(guide).toBeHidden()
  await expect(currentTarget(page)).toBeFocused()
  await currentTarget(page).evaluate((target) => target.blur())

  await expect(page.locator('[data-tutorial-help]')).toHaveCount(0)
  await currentTarget(page).click()
  await expectPosition(page, 'listing', 2)
  await expect(guide).toBeHidden()
  await clickGuideControl(page, '[data-tutorial-back]')
  await expectPosition(page, 'listing', 1)
  await expect(guide).toBeHidden()

  await currentTarget(page).focus()
  await currentTarget(page).press('Enter')
  await expectPosition(page, 'listing', 2)
  await openGuide(page)
  await expect(page.locator('[data-tutorial-back]')).toBeEnabled()

  await clickGuideControl(page, '[data-tutorial-back]')
  await expectPosition(page, 'listing', 1)

  await currentTarget(page).click()
  await expectPosition(page, 'listing', 2)
  await clickGuideControl(page, '[data-tutorial-reset]')
  await expectPosition(page, 'listing', 1)

  await page.getByRole('button', { name: 'MY MATRIX' }).evaluate((button) => button.click())
  await expectPosition(page, 'listing', 1)

  await currentTarget(page).focus()
  await expect(guide).toBeVisible()
  await currentTarget(page).press('Space')
  await expectPosition(page, 'listing', 2)
  await clickGuideControl(page, '[data-tutorial-reset]')
  await expectPosition(page, 'listing', 1)

  await chooseChapter(page, 'history')
  await chooseChapter(page, 'cma')
  await chooseChapter(page, 'listing')
})

test('moving directly to another highlight after Escape opens its explanation', async ({ page }) => {
  await page.goto('/demo/mls-us/?chapter=listing&step=2')
  await expectPosition(page, 'listing', 2)

  const guide = page.locator('[data-tutorial-guide]')
  const sourceHighlight = page.locator('[data-tutorial-highlight-key="listing-tax-source"]')
  const nextHighlight = page.locator('[data-tutorial-highlight-key="listing-property-type"]')

  await sourceHighlight.hover()
  await expect(guide).toBeVisible()
  await guide.hover()
  await page.keyboard.press('Escape')
  await expect(guide).toBeHidden()

  await nextHighlight.hover({ position: { x: 8, y: 8 } })
  await expect(guide).toBeVisible()
  await expect(guide).toHaveAttribute('data-tutorial-guide-kind', 'info')
  await expect(guide).toContainText('Loại Property')
})

test('the guided journey completes all 15 actions in Listing, History, and CMA', async ({ page }) => {
  await page.goto('/demo/mls-us/')

  await finishCurrentChapter(page, 'listing')
  await page.locator('[data-tutorial-next-chapter]').click()
  await expectPosition(page, 'history', 1)

  await finishCurrentChapter(page, 'history')
  await finishCurrentChapter(page, 'cma')
  await expect(page.locator('[data-restart-all]')).toBeVisible()
  await page.locator('[data-restart-all]').click()
  await expectPosition(page, 'listing', 1)
})

test('every tutorial step is directly addressable without replaying earlier actions', async ({ page }) => {
  test.setTimeout(180_000)

  for (const [index, { chapter, step }] of ORDERED_POSITIONS.entries()) {
    await page.goto(`/demo/mls-us/?chapter=${chapter}&step=${step}`)
    await expectPosition(page, chapter, step)
    await expect(page.locator('[data-tutorial-guide]')).toBeHidden()
    await currentTarget(page).focus()
    await expect(page.locator('[data-tutorial-guide]')).toBeVisible()
    await currentTarget(page).press(index % 2 === 0 ? 'Enter' : 'Space')

    if (chapter === 'history' && step === CHAPTER_STEP_COUNTS.history) {
      await expectHistoryAdvance(page)
    } else if (step === CHAPTER_STEP_COUNTS[chapter]) {
      await expect(page.locator('[data-tutorial-complete]')).toBeVisible()
    } else {
      await expectPosition(page, chapter, step + 1)
    }
  }

  await page.goto('/demo/mls-us/?chapter=unknown&step=99')
  await expectPosition(page, 'listing', 1)

  await page.goto('/demo/mls-us/?chapter=history&step=6')
  await expectPosition(page, 'listing', 1)
})

test('History deep links restore the upper and lower Matrix record positions deterministically', async ({ page }) => {
  const listingSection = page.locator('[data-history-section="listing"]')
  const publicSection = page.locator('[data-history-section="public-records"]')
  const readPosition = () => page.evaluate(() => {
    const canvas = document.querySelector('.mx-canvas')
    const listing = document.querySelector('[data-history-section="listing"]')
    const publicRecords = document.querySelector('[data-history-section="public-records"]')
    const target = document.querySelector('[data-tutorial-target="true"]')

    return {
      canvasScroll: canvas.scrollTop,
      windowScroll: window.scrollY,
      listingTop: listing.getBoundingClientRect().top,
      publicTop: publicRecords.getBoundingClientRect().top,
      publicBottom: publicRecords.getBoundingClientRect().bottom,
      targetTop: target.getBoundingClientRect().top,
      targetBottom: target.getBoundingClientRect().bottom,
      viewportHeight: window.innerHeight,
    }
  })

  await page.goto('/demo/mls-us/?chapter=history&step=4')
  await expectPosition(page, 'history', 4)
  await expect(page.locator('[data-history-view="listing"]')).toBeVisible()
  await expect(listingSection).toBeVisible()
  await expect(publicSection).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Listing History from MLS', exact: true })).toBeVisible()
  await expect(currentTarget(page)).toContainText('Sale History from Public Records')
  await expect(currentTarget(page)).toHaveAttribute('data-step-target', 'history-open-public-records')

  const stepFourPosition = await readPosition()
  expect(stepFourPosition.canvasScroll).toBeGreaterThanOrEqual(0)
  expect(stepFourPosition.windowScroll).toBe(0)
  expect(stepFourPosition.listingTop).toBeLessThan(stepFourPosition.publicTop)
  expect(stepFourPosition.targetTop).toBeGreaterThanOrEqual(0)
  expect(stepFourPosition.targetBottom).toBeLessThanOrEqual(stepFourPosition.viewportHeight + 1)

  await page.goto('/demo/mls-us/?chapter=history&step=5')
  await expectPosition(page, 'history', 5)
  await expect(page.locator('[data-history-view="public-records"]')).toBeVisible()
  await expect(listingSection).toBeVisible()
  await expect(publicSection).toBeVisible()
  await expect(currentTarget(page)).toHaveAccessibleName('CMA')
  await expect(currentTarget(page)).toHaveAttribute('data-step-target', 'history-open-cma')
  await expect(page.locator('.mx-bottom-tools [data-tutorial-target="true"]')).toHaveCount(1)

  const stepFivePosition = await readPosition()
  expect(stepFivePosition.canvasScroll).toBeGreaterThan(stepFourPosition.canvasScroll)
  expect(stepFivePosition.windowScroll).toBe(0)
  expect(stepFivePosition.publicTop).toBeLessThan(stepFourPosition.publicTop)
  expect(stepFivePosition.publicTop).toBeLessThan(stepFivePosition.viewportHeight)
  expect(stepFivePosition.publicBottom).toBeGreaterThan(0)
  expect(stepFivePosition.targetTop).toBeGreaterThanOrEqual(0)
  expect(stepFivePosition.targetBottom).toBeLessThanOrEqual(stepFivePosition.viewportHeight + 1)

  await page.reload()
  await expectPosition(page, 'history', 5)
  const reloadedStepFivePosition = await readPosition()
  expect(reloadedStepFivePosition.canvasScroll).toBeGreaterThan(0)
  expect(Math.abs(reloadedStepFivePosition.publicTop - stepFivePosition.publicTop)).toBeLessThanOrEqual(5)

  await clickGuideControl(page, '[data-tutorial-back]')
  await expectPosition(page, 'history', 4)
  const backAtStepFourPosition = await readPosition()
  expect(Math.abs(backAtStepFourPosition.canvasScroll - stepFourPosition.canvasScroll)).toBeLessThanOrEqual(5)

  await currentTarget(page).click()
  await expectPosition(page, 'history', 5)
  const forwardAtStepFivePosition = await readPosition()
  expect(forwardAtStepFivePosition.canvasScroll).toBeGreaterThan(backAtStepFourPosition.canvasScroll)
  expect(Math.abs(forwardAtStepFivePosition.canvasScroll - reloadedStepFivePosition.canvasScroll)).toBeLessThanOrEqual(5)

  await currentTarget(page).click()
  await expectHistoryAdvance(page)
  await clickGuideControl(page, '[data-tutorial-back]')
  await expectPosition(page, 'history', 5)
  const returnedStepFivePosition = await readPosition()
  expect(returnedStepFivePosition.canvasScroll).toBeGreaterThan(backAtStepFourPosition.canvasScroll)
  expect(Math.abs(returnedStepFivePosition.canvasScroll - forwardAtStepFivePosition.canvasScroll)).toBeLessThanOrEqual(5)

  await clickGuideControl(page, '[data-tutorial-reset]')
  await expectPosition(page, 'listing', 1)
})

test('Matrix Property History exposes separate sale, mortgage, and closed foreclosure records', async ({ page }) => {
  await page.goto('/demo/mls-us/?chapter=history&step=5')
  await expectPosition(page, 'history', 5)

  await expect(page.getByLabel('NTREIS Matrix')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Matrix navigation' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sale History from Public Records', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Mortgage History', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Foreclosure History', exact: true })).toBeVisible()

  const saleRecords = page.locator('[data-history-records="sale"]')
  const mortgageRecords = page.locator('[data-history-records="mortgage"]')
  const foreclosureRecords = page.locator('[data-history-records="foreclosure"]')
  await expect(saleRecords).toBeVisible()
  await expect(mortgageRecords).toContainText('RESALE')
  await expect(mortgageRecords).toContainText('REFI')
  await expect(foreclosureRecords).toContainText('Closed')
  await expect(foreclosureRecords).toContainText('This is not an active notice.')

  await expect(page.locator('.rl-experience, .rl-record-layout')).toHaveCount(0)
  await expect(page.getByText('Open in Realist', { exact: false })).toHaveCount(0)
  await expect(page.getByText('Realist record open', { exact: false })).toHaveCount(0)
})

test('all tutorial media is local, fully loaded, and contains no video', async ({ page }) => {
  test.setTimeout(180_000)

  let imageCount = 0
  const requestUrls = []

  page.on('request', (request) => requestUrls.push(request.url()))

  for (const { chapter, step } of ORDERED_POSITIONS) {
    await page.goto(`/demo/mls-us/?chapter=${chapter}&step=${step}`)
    await expectPosition(page, chapter, step)
    await expect(page.locator('video')).toHaveCount(0)
    await expect(page.locator('[aria-busy="true"], [class*="spinner" i]')).toHaveCount(0)

    const images = page.locator('img')
    imageCount += await images.count()
    await expect.poll(async () => images.evaluateAll((nodes) => nodes.every((image) => (
      image.complete && image.naturalWidth > 0
    )))).toBe(true)

    const imageSources = await images.evaluateAll((nodes) => nodes.map((image) => image.currentSrc || image.src))
    const runtimeOrigin = new URL(page.url()).origin
    expect(imageSources.every((source) => new URL(source).origin === runtimeOrigin)).toBe(true)
  }

  expect(imageCount).toBeGreaterThan(0)
  const runtimeOrigin = new URL(page.url()).origin
  const externalRequests = requestUrls.filter((url) => {
    const parsed = new URL(url)
    return /^https?:$/.test(parsed.protocol) && parsed.origin !== runtimeOrigin
  })
  expect(externalRequests).toEqual([])
})

test('every explanatory point and CTA stays usable without covering its highlighted region', async ({ page }) => {
  test.setTimeout(240_000)

  const overlaps = (first, second) => !(
    first.x + first.width <= second.x
    || second.x + second.width <= first.x
    || first.y + first.height <= second.y
    || second.y + second.height <= first.y
  )

  const checkPoint = async ({ anchor, chapter, step, viewport, kind, expectedText }) => {
    const coachmark = page.locator('[data-tutorial-guide]')
    await page.mouse.move(1, 1)
    await anchor.hover()
    await expect(
      coachmark,
      `${kind} guide for ${chapter}/${step}: ${expectedText}`,
    ).toBeVisible()
    await expect(coachmark).toHaveAttribute('data-tutorial-guide-kind', kind)
    await expect(coachmark).toContainText(expectedText)

    if (kind === 'cta') {
      await expect(coachmark.locator('[data-tutorial-guide-controls]')).toBeVisible()
      await expect(coachmark).toContainText('Tiếp theo:')
    } else {
      await expect(coachmark.locator('[data-tutorial-guide-controls]')).toHaveCount(0)
    }

    const anchorBox = await anchor.boundingBox()
    const coachmarkBox = await coachmark.boundingBox()
    expect(anchorBox).not.toBeNull()
    expect(coachmarkBox).not.toBeNull()

    const guideIsBelow = await coachmark.evaluate((element) => element.classList.contains('is-below'))
    const bridgeY = guideIsBelow
      ? (anchorBox.y + anchorBox.height + coachmarkBox.y) / 2
      : (coachmarkBox.y + coachmarkBox.height + anchorBox.y) / 2
    await page.mouse.move(anchorBox.x + anchorBox.width / 2, bridgeY)
    await page.waitForTimeout(450)
    await expect(coachmark).toBeVisible()

    expect(
      overlaps(coachmarkBox, anchorBox),
      `${kind} guide ${chapter}/${step} at ${viewport.width}px`,
    ).toBe(false)
    expect(coachmarkBox.x).toBeGreaterThanOrEqual(0)
    expect(coachmarkBox.y).toBeGreaterThanOrEqual(0)
    expect(coachmarkBox.x + coachmarkBox.width).toBeLessThanOrEqual(viewport.width)
    expect(coachmarkBox.y + coachmarkBox.height).toBeLessThanOrEqual(viewport.height)

    await page.keyboard.press('Escape')
    await expect(coachmark).toBeHidden()
  }

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(viewport)

    for (const { chapter, step } of ORDERED_POSITIONS) {
      await page.goto(`/demo/mls-us/?chapter=${chapter}&step=${step}`)
      await expectPosition(page, chapter, step)
      await expect(page.locator('.tutorial-controller')).toHaveCount(0)
      const stepConfig = getStepConfig(chapter, step)
      const ctaTargetBox = await currentTarget(page).boundingBox()
      const infoHighlights = page.locator('[data-tutorial-highlight="info"]')

      for (let index = 0; index < await infoHighlights.count(); index += 1) {
        const infoBox = await infoHighlights.nth(index).boundingBox()
        expect(
          overlaps(infoBox, ctaTargetBox),
          `info highlight ${stepConfig.annotations[index].target} overlaps CTA at ${chapter}/${step} (${viewport.width}px)`,
        ).toBe(false)
      }

      for (const [index, annotation] of stepConfig.annotations.entries()) {
        await checkPoint({
          anchor: page.locator('[data-tutorial-highlight="info"]').nth(index),
          chapter,
          step,
          viewport,
          kind: 'info',
          expectedText: annotation.title,
        })
      }

      await checkPoint({
        anchor: currentTarget(page),
        chapter,
        step,
        viewport,
        kind: 'cta',
        expectedText: stepConfig.cta.title,
      })
    }
  }
})

test('the existing VMLS root and an agent V5 action still work outside the US MLS entry', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
  await expect(page.getByTestId('landing-page')).toBeVisible()
  await expect(page.getByRole('heading', {
    name: 'Một định danh. Mọi nguồn dữ liệu. Một hành trình có thể truy vết.',
  })).toBeVisible()
  await expect(tutorialRoot(page)).toHaveCount(0)

  await page.goto('/#/vai-tro/agent/cong-viec')
  await expect(page.getByTestId('app-shell')).toBeVisible()
  await expect(page.getByTestId('representation-request-form')).toBeVisible()
  await page.getByTestId('request-seller-confirmation').click()
  await expect(page.getByTestId('representation-pending-summary')).toContainText('Đang chờ Người bán xác nhận')
})
