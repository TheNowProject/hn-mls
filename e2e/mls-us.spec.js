import { expect, test } from '@playwright/test'

const CHAPTER_STEP_COUNTS = {
  listing: 5,
  history: 4,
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

async function finishCurrentChapter(page, chapter) {
  const stepCount = CHAPTER_STEP_COUNTS[chapter]
  for (let step = 1; step <= stepCount; step += 1) {
    await expectPosition(page, chapter, step)
    await currentTarget(page).click()

    if (step < stepCount) {
      await expectPosition(page, chapter, step + 1)
    }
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
  await expect(currentTarget(page)).toHaveAttribute('aria-describedby', /tutorial-step-description/u)
  const blockerAlpha = await page.locator('.spotlight-blocker').first().evaluate((element) => {
    const channels = getComputedStyle(element).backgroundColor.match(/[\d.]+/gu)?.map(Number) ?? []
    return channels.length === 4 ? channels[3] : 1
  })
  expect(blockerAlpha).toBe(0)

  await currentTarget(page).hover()
  await expect(guide).toBeVisible()
  await expect(guide).not.toHaveAttribute('inert', '')
  await expect(guide.locator('[data-tutorial-guide-controls]')).toBeVisible()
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

test('the guided journey completes all 14 actions in Listing, History, and CMA', async ({ page }) => {
  await page.goto('/demo/mls-us/')

  await finishCurrentChapter(page, 'listing')
  await page.locator('[data-tutorial-next-chapter]').click()
  await expectPosition(page, 'history', 1)

  await finishCurrentChapter(page, 'history')
  await page.locator('[data-tutorial-next-chapter]').click()
  await expectPosition(page, 'cma', 1)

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

    if (step === CHAPTER_STEP_COUNTS[chapter]) {
      await expect(page.locator('[data-tutorial-complete]')).toBeVisible()
      if (chapter === 'history') {
        await expect(page.locator('.rl-experience')).toBeVisible()
        await page.getByRole('button', { name: 'Xem kết quả Realist' }).click()
        await expect(page.locator('[data-tutorial-result]')).toBeVisible()
        await expect(page.locator('.vendor-experience-host')).not.toHaveAttribute('inert', '')
        await expect(page.locator('.rl-record-layout')).toBeVisible()
      }
    } else {
      await expectPosition(page, chapter, step + 1)
    }
  }

  await page.goto('/demo/mls-us/?chapter=unknown&step=99')
  await expectPosition(page, 'listing', 1)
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

test('the contextual guide and its controls stay inside the viewport and never cover the target', async ({ page }) => {
  test.setTimeout(180_000)

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(viewport)

    for (const { chapter, step } of ORDERED_POSITIONS) {
      await page.goto(`/demo/mls-us/?chapter=${chapter}&step=${step}`)
      await expectPosition(page, chapter, step)

      const coachmark = page.locator('[data-tutorial-guide]')
      await currentTarget(page).hover()
      await expect(coachmark).toBeVisible()
      await expect(coachmark.locator('[data-tutorial-guide-controls]')).toBeVisible()
      await expect(page.locator('.tutorial-controller')).toHaveCount(0)

      const targetBox = await currentTarget(page).boundingBox()
      const coachmarkBox = await coachmark.boundingBox()
      expect(targetBox).not.toBeNull()
      expect(coachmarkBox).not.toBeNull()

      const guideIsBelow = await coachmark.evaluate((element) => element.classList.contains('is-below'))
      const bridgeY = guideIsBelow
        ? (targetBox.y + targetBox.height + coachmarkBox.y) / 2
        : (coachmarkBox.y + coachmarkBox.height + targetBox.y) / 2
      await page.mouse.move(targetBox.x + targetBox.width / 2, bridgeY)
      await page.waitForTimeout(550)
      await expect(coachmark).toBeVisible()

      const overlaps = (first, second) => !(
        first.x + first.width <= second.x
        || second.x + second.width <= first.x
        || first.y + first.height <= second.y
        || second.y + second.height <= first.y
      )

      expect(overlaps(coachmarkBox, targetBox), `guide ${chapter}/${step} at ${viewport.width}px`).toBe(false)
      expect(coachmarkBox.x).toBeGreaterThanOrEqual(0)
      expect(coachmarkBox.y).toBeGreaterThanOrEqual(0)
      expect(coachmarkBox.x + coachmarkBox.width).toBeLessThanOrEqual(viewport.width)
      expect(coachmarkBox.y + coachmarkBox.height).toBeLessThanOrEqual(viewport.height)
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
