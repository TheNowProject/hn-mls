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
  { chapter: 'cma', step: 1 },
  { chapter: 'cma', step: 2 },
  { chapter: 'cma', step: 3 },
  { chapter: 'cma', step: 4 },
  { chapter: 'cma', step: 5 },
]

test('the US MLS tutorial defines the approved 5-4-5 chapter sequence', () => {
  assert.deepEqual(
    CHAPTERS.map(({ id, steps }) => ({ id, stepCount: steps.length })),
    [
      { id: 'listing', stepCount: 5 },
      { id: 'history', stepCount: 4 },
      { id: 'cma', stepCount: 5 },
    ],
  )
})

test('every tutorial step has a unique public id and spotlight target', () => {
  const steps = CHAPTERS.flatMap(({ steps: chapterSteps }) => chapterSteps)
  const ids = steps.map(({ id }) => id)
  const targets = steps.map(({ target }) => target)

  assert.equal(steps.length, 14)
  assert.ok(ids.every((id) => typeof id === 'string' && id.length > 0))
  assert.ok(targets.every((target) => typeof target === 'string' && target.length > 0))
  assert.equal(new Set(ids).size, steps.length)
  assert.equal(new Set(targets).size, steps.length)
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
    '?chapter=history&step=5',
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

    assert.equal(transition.completed, position.step === chapter.steps.length)
    assert.deepEqual(
      transition.position,
      position.step === chapter.steps.length
        ? position
        : { chapter: position.chapter, step: position.step + 1 },
    )
    assert.equal(resolveTutorialAction(position.chapter, position.step, `${target}-wrong`), null)
  }

  assert.equal(resolveTutorialAction('unknown', 1, 'anything'), null)
})
