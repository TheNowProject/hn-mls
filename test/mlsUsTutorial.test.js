import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildTutorialSearch,
  CHAPTERS,
  getNextPosition,
  getPreviousPosition,
  parseTutorialLocation,
  resolveTutorialAction,
} from '../src/demos/mls-us/tutorialConfig.js'
import {
  FORECLOSURE_HISTORY_FIXTURES,
  LISTING_HISTORY_FIXTURES,
  MORTGAGE_HISTORY_FIXTURES,
  SALE_HISTORY_FIXTURES,
} from '../src/demos/mls-us/fixture.js'

const ORDERED_POSITIONS = [
  { chapter: 'listing', step: 1 },
  { chapter: 'listing', step: 2 },
  { chapter: 'listing', step: 3 },
  { chapter: 'listing', step: 4 },
  { chapter: 'listing', step: 5 },
  { chapter: 'history', step: 1 },
  { chapter: 'history', step: 2 },
  { chapter: 'history', step: 3 },
  { chapter: 'history', step: 4 },
  { chapter: 'history', step: 5 },
  { chapter: 'cma', step: 1 },
  { chapter: 'cma', step: 2 },
  { chapter: 'cma', step: 3 },
  { chapter: 'cma', step: 4 },
  { chapter: 'cma', step: 5 },
]

test('the US MLS tutorial defines the approved 5-5-5 chapter sequence', () => {
  assert.deepEqual(
    CHAPTERS.map(({ id, steps }) => ({ id, stepCount: steps.length })),
    [
      { id: 'listing', stepCount: 5 },
      { id: 'history', stepCount: 5 },
      { id: 'cma', stepCount: 5 },
    ],
  )
})

test('every tutorial step defines explanatory annotations and one narrative CTA', () => {
  const steps = CHAPTERS.flatMap(({ steps: chapterSteps }) => chapterSteps)
  const ids = steps.map(({ id }) => id)
  const targets = steps.map(({ target }) => target)
  const annotationTargets = steps.flatMap(({ annotations }) => annotations.map(({ target }) => target))

  assert.equal(steps.length, 15)
  assert.ok(ids.every((id) => typeof id === 'string' && id.length > 0))
  assert.ok(targets.every((target) => typeof target === 'string' && target.length > 0))
  assert.ok(steps.every(({ screen }) => typeof screen === 'string' && screen.length > 0))
  assert.ok(steps.every(({ annotations }) => annotations.length >= 2))
  assert.ok(steps.every(({ annotations }) => annotations.every(({ target, title, body }) => (
    typeof target === 'string' && target.length > 0
    && typeof title === 'string' && title.length > 0
    && typeof body === 'string' && body.length > 0
  ))))
  assert.ok(steps.every(({ cta }) => (
    typeof cta.title === 'string' && cta.title.length > 0
    && typeof cta.body === 'string' && cta.body.length > 0
    && typeof cta.next === 'string' && cta.next.length > 0
  )))
  assert.equal(new Set(ids).size, steps.length)
  assert.equal(new Set(targets).size, steps.length)
  assert.equal(new Set(annotationTargets).size, annotationTargets.length)
  assert.ok(annotationTargets.every((target) => !targets.includes(target)))
})

test('valid deep links round-trip through the public query-string interface', () => {
  for (const position of ORDERED_POSITIONS) {
    const search = buildTutorialSearch(position.chapter, position.step)
    assert.equal(search, `?chapter=${position.chapter}&step=${position.step}`)
    assert.deepEqual(parseTutorialLocation(search), position)
  }
})

test('missing or invalid deep links fall back to Listing step 1', () => {
  const invalidSearches = [
    '',
    '?chapter=unknown&step=1',
    '?chapter=listing&step=0',
    '?chapter=listing&step=6',
    '?chapter=history&step=6',
    '?chapter=cma&step=1.5',
    '?chapter=cma&step=not-a-number',
  ]

  for (const search of invalidSearches) {
    assert.deepEqual(parseTutorialLocation(search), { chapter: 'listing', step: 1 })
  }

  assert.equal(buildTutorialSearch('unknown', 1), '?chapter=listing&step=1')
  assert.equal(buildTutorialSearch('listing', 6), '?chapter=listing&step=1')
  assert.equal(buildTutorialSearch('cma', 1.5), '?chapter=listing&step=1')
})

test('next and previous navigation crosses chapter boundaries without wrapping', () => {
  for (let index = 0; index < ORDERED_POSITIONS.length; index += 1) {
    const position = ORDERED_POSITIONS[index]
    assert.deepEqual(
      getPreviousPosition(position.chapter, position.step),
      ORDERED_POSITIONS[index - 1] ?? null,
    )
    assert.deepEqual(
      getNextPosition(position.chapter, position.step),
      ORDERED_POSITIONS[index + 1] ?? null,
    )
  }

  assert.equal(getNextPosition('unknown', 1), null)
  assert.equal(getPreviousPosition('unknown', 1), null)
})

test('a step transitions only when its configured tutorial action is used', () => {
  for (const position of ORDERED_POSITIONS) {
    const chapter = CHAPTERS.find(({ id }) => id === position.chapter)
    const target = chapter.steps[position.step - 1].target
    const transition = resolveTutorialAction(position.chapter, position.step, target)
    const advancesDirectlyToCma = position.chapter === 'history' && position.step === 5

    assert.equal(transition.completed, position.step === chapter.steps.length && !advancesDirectlyToCma)
    assert.deepEqual(
      transition.position,
      advancesDirectlyToCma
        ? { chapter: 'cma', step: 1 }
        : position.step === chapter.steps.length
        ? position
        : { chapter: position.chapter, step: position.step + 1 },
    )
    assert.equal(transition.notice, advancesDirectlyToCma ? 'History complete' : undefined)
    for (const annotation of chapter.steps[position.step - 1].annotations) {
      assert.equal(resolveTutorialAction(position.chapter, position.step, annotation.target), null)
    }
    assert.equal(resolveTutorialAction(position.chapter, position.step, `${target}-wrong`), null)
  }

  assert.equal(resolveTutorialAction('unknown', 1, 'anything'), null)
})

test('History completes inline and advances directly to CMA without a completion dialog', () => {
  const history = CHAPTERS.find(({ id }) => id === 'history')

  assert.deepEqual(history.completion, {
    mode: 'next-chapter',
    notice: 'History complete',
  })
  assert.deepEqual(resolveTutorialAction('history', 5, 'history-open-cma'), {
    completed: false,
    position: { chapter: 'cma', step: 1 },
    notice: 'History complete',
  })
})

test('Property History keeps MLS, sale, mortgage, and foreclosure records separate', () => {
  assert.ok(LISTING_HISTORY_FIXTURES.length > 0)
  assert.ok(SALE_HISTORY_FIXTURES.length > 0)
  assert.ok(MORTGAGE_HISTORY_FIXTURES.length > 0)
  assert.ok(FORECLOSURE_HISTORY_FIXTURES.length > 0)

  assert.ok(LISTING_HISTORY_FIXTURES.every(({ mlsId, daysOnMarket, events }) => (
    typeof mlsId === 'string'
    && mlsId.length > 0
    && Array.isArray(events)
    && events.length > 0
    && events.every(({ dom }) => Number.isInteger(dom) && dom >= 0 && dom <= daysOnMarket)
  )))
  assert.ok(LISTING_HISTORY_FIXTURES.every(({ events }) => (
    events
      .filter(({ previousValue, newValue }) => previousValue === 'Incoming' && newValue === 'ACT')
      .every(({ dom }) => dom === 0)
  )))
  assert.ok(SALE_HISTORY_FIXTURES.every(({ recordingDate, documentType }) => (
    typeof recordingDate === 'string'
    && recordingDate.length > 0
    && typeof documentType === 'string'
    && documentType.length > 0
  )))

  const mortgageCodes = new Set(MORTGAGE_HISTORY_FIXTURES.map(({ code }) => code))
  assert.deepEqual(mortgageCodes, new Set(['RESALE', 'REFI']))
  assert.ok(MORTGAGE_HISTORY_FIXTURES.some(({ code, relatedSaleRecordingDate }) => (
    code === 'REFI' && relatedSaleRecordingDate === null
  )))

  assert.ok(FORECLOSURE_HISTORY_FIXTURES.every(({ status, resolutionDate, resolution }) => (
    status === 'Closed'
    && typeof resolutionDate === 'string'
    && resolutionDate.length > 0
    && typeof resolution === 'string'
    && resolution.length > 0
  )))
  assert.ok([
    ...LISTING_HISTORY_FIXTURES,
    ...SALE_HISTORY_FIXTURES,
    ...MORTGAGE_HISTORY_FIXTURES,
    ...FORECLOSURE_HISTORY_FIXTURES,
  ].every((record) => !Object.hasOwn(record, 'closingRecordId')))
})
