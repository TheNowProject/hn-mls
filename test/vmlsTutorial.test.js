import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  buildVmlsTutorialSearch,
  getNextVmlsTutorialPosition,
  getPreviousVmlsTutorialPosition,
  getVmlsTutorialStep,
  isExpectedVmlsTutorialAction,
  parseVmlsTutorialLocation,
  resolveVmlsTutorialAction,
  VMLS_TUTORIAL_ACTIONS,
  VMLS_TUTORIAL_CHAPTER,
  VMLS_TUTORIAL_CHAPTERS,
  VMLS_TUTORIAL_DOCUMENT,
  VMLS_TUTORIAL_EXPECTED_PAYLOADS,
  VMLS_TUTORIAL_STEP_COUNT,
  VMLS_TUTORIAL_STEPS,
} from '../src/demos/vmls/tutorialConfig.js'
import {
  createVmlsTutorialSnapshot,
  createVmlsTutorialState,
  createVmlsTutorialView,
  getVmlsTutorialSnapshotActionCount,
} from '../src/demos/vmls/tutorialState.js'
import { V5_ACTIONS, v5Reducer } from '../src/demo/v5Journey.js'

const EXPECTED_ACTORS = [
  'agent',
  'seller',
  'seller',
  'agent',
  'agent',
  'vmls',
  'seller',
  'buyer',
  'buyer',
]

const EXPECTED_ACTION_TYPES = [
  V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
  V5_ACTIONS.CONFIRM_REPRESENTATION,
  V5_ACTIONS.CONFIRM_LISTING_SHARING,
  V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
  V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
  V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
  VMLS_TUTORIAL_ACTIONS.CONTINUE_TO_LAND_REGISTRY_RESULT,
  VMLS_TUTORIAL_ACTIONS.OPEN_PROPERTY_HISTORY,
  VMLS_TUTORIAL_ACTIONS.COMPLETE,
]

test('HNRE tutorial defines the approved nine-step actor journey', () => {
  assert.equal(VMLS_TUTORIAL_STEP_COUNT, 9)
  assert.equal(VMLS_TUTORIAL_STEPS.length, 9)
  assert.deepEqual(VMLS_TUTORIAL_STEPS.map(({ step }) => step), [1, 2, 3, 4, 5, 6, 7, 8, 9])
  assert.deepEqual(VMLS_TUTORIAL_STEPS.map(({ actor }) => actor), EXPECTED_ACTORS)
  assert.deepEqual(
    VMLS_TUTORIAL_STEPS.map(({ expectedAction }) => expectedAction.type),
    EXPECTED_ACTION_TYPES,
  )
  assert.deepEqual(VMLS_TUTORIAL_STEPS.map(({ cta }) => cta.mode), [
    'target',
    'target',
    'target',
    'target',
    'target',
    'target',
    'coachmark',
    'target',
    'coachmark',
  ])
  assert.equal(VMLS_TUTORIAL_CHAPTER.steps, VMLS_TUTORIAL_STEPS)
  assert.deepEqual(VMLS_TUTORIAL_CHAPTERS, [VMLS_TUTORIAL_CHAPTER])
})

test('every step exposes stable selectors, explanatory annotations and one CTA contract', () => {
  const ids = VMLS_TUTORIAL_STEPS.map(({ id }) => id)
  const targets = VMLS_TUTORIAL_STEPS.map(({ target }) => target)
  const annotationTargets = VMLS_TUTORIAL_STEPS.flatMap(({ annotations }) => (
    annotations.map(({ target }) => target)
  ))

  assert.equal(new Set(ids).size, VMLS_TUTORIAL_STEP_COUNT)
  assert.equal(new Set(targets).size, VMLS_TUTORIAL_STEP_COUNT)
  assert.equal(new Set(annotationTargets).size, annotationTargets.length)
  assert.ok(annotationTargets.every((target) => !targets.includes(target)))
  assert.ok(VMLS_TUTORIAL_STEPS.every(({ screen, prerequisiteActions, annotations, cta }) => (
    typeof screen === 'string'
    && screen.length > 0
    && Array.isArray(prerequisiteActions)
    && annotations.length >= 3
    && annotations.every(({ target, selector, title, body }) => (
      typeof target === 'string'
      && target.length > 0
      && typeof selector === 'string'
      && selector.length > 0
      && typeof title === 'string'
      && title.length > 0
      && typeof body === 'string'
      && body.length > 0
    ))
    && typeof cta.selector === 'string'
    && cta.selector.length > 0
    && typeof cta.title === 'string'
    && cta.title.length > 0
    && typeof cta.body === 'string'
    && cta.body.length > 0
    && typeof cta.next === 'string'
    && cta.next.length > 0
    && annotations.every(({ selector }) => selector !== cta.selector)
  )))
  assert.ok(VMLS_TUTORIAL_STEPS.filter(({ cta }) => cta.mode === 'target').every(
    ({ cta }) => !('actionLabel' in cta),
  ))
  assert.ok(VMLS_TUTORIAL_STEPS.filter(({ cta }) => cta.mode === 'coachmark').every(({ cta }) => (
    typeof cta.actionLabel === 'string' && cta.actionLabel.length > 0
  )))
})

test('consent steps gate the yellow CTA ring on the checkbox before confirmation', () => {
  const gatedSteps = VMLS_TUTORIAL_STEPS.filter(({ gate }) => Boolean(gate))

  assert.deepEqual(gatedSteps.map(({ step }) => step), [2, 3])
  assert.equal(new Set(gatedSteps.map(({ gate }) => gate.target)).size, gatedSteps.length)

  for (const { annotations, cta, gate } of gatedSteps) {
    assert.equal(gate.mode, 'target')
    assert.match(gate.selector, /input$/)
    assert.notEqual(gate.selector, cta.selector)
    assert.ok(annotations.some(({ target }) => target === gate.annotationTarget))
    assert.ok(gate.title.length > 0)
    assert.ok(gate.body.length > 0)
    assert.ok(gate.next.length > 0)
  }
})

test('step query strings round-trip and non-canonical input fails closed to step one', () => {
  for (let step = 1; step <= VMLS_TUTORIAL_STEP_COUNT; step += 1) {
    assert.equal(buildVmlsTutorialSearch(step), `?step=${step}`)
    assert.deepEqual(parseVmlsTutorialLocation(`?step=${step}`), { step })
  }

  for (const search of [
    '',
    '?',
    '?step=',
    '?step=0',
    '?step=10',
    '?step=-1',
    '?step=1.5',
    '?step=01',
    '?step=1.0',
    '?step=+1',
    '?step=not-a-number',
    '?chapter=vmls&step=1',
    '?step=1&extra=true',
    '?step=1&step=2',
  ]) {
    assert.deepEqual(parseVmlsTutorialLocation(search), { step: 1 }, search)
  }

  assert.equal(buildVmlsTutorialSearch(0), '?step=1')
  assert.equal(buildVmlsTutorialSearch(10), '?step=1')
  assert.equal(buildVmlsTutorialSearch(2.5), '?step=1')
})

test('navigation and target resolution advance linearly without wrapping', () => {
  for (let step = 1; step <= VMLS_TUTORIAL_STEP_COUNT; step += 1) {
    assert.deepEqual(
      getPreviousVmlsTutorialPosition(step),
      step === 1 ? null : { step: step - 1 },
    )
    assert.deepEqual(
      getNextVmlsTutorialPosition(step),
      step === VMLS_TUTORIAL_STEP_COUNT ? null : { step: step + 1 },
    )

    const stepConfig = getVmlsTutorialStep(step)
    assert.deepEqual(resolveVmlsTutorialAction(step, stepConfig.target), {
      completed: step === VMLS_TUTORIAL_STEP_COUNT,
      position: { step: Math.min(step + 1, VMLS_TUTORIAL_STEP_COUNT) },
    })
    assert.equal(resolveVmlsTutorialAction(step, `${stepConfig.target}-wrong`), null)
    for (const annotation of stepConfig.annotations) {
      assert.equal(resolveVmlsTutorialAction(step, annotation.target), null)
    }
  }

  assert.equal(getPreviousVmlsTutorialPosition(0), null)
  assert.equal(getNextVmlsTutorialPosition(10), null)
  assert.equal(resolveVmlsTutorialAction(0, VMLS_TUTORIAL_STEPS[0].target), null)
})

test('property history opens only from step eight and completion belongs only to step nine', () => {
  const step8 = getVmlsTutorialStep(8)
  const step9 = getVmlsTutorialStep(9)

  assert.equal(step8.expectedAction.type, VMLS_TUTORIAL_ACTIONS.OPEN_PROPERTY_HISTORY)
  assert.equal(step8.cta.selector, '[data-guide-slot="property-history-tab"]')
  assert.deepEqual(resolveVmlsTutorialAction(8, step8.target), {
    completed: false,
    position: { step: 9 },
  })
  assert.equal(resolveVmlsTutorialAction(8, step9.target), null)

  assert.equal(step9.expectedAction.type, VMLS_TUTORIAL_ACTIONS.COMPLETE)
  assert.equal(step9.workspaceView, 'property-history')
  assert.deepEqual(resolveVmlsTutorialAction(9, step9.target), {
    completed: true,
    position: { step: 9 },
  })
})

test('expected action matching is scoped to both action type and actor', () => {
  for (const stepConfig of VMLS_TUTORIAL_STEPS) {
    assert.equal(isExpectedVmlsTutorialAction(stepConfig.step, stepConfig.expectedAction), true)
    assert.equal(isExpectedVmlsTutorialAction(stepConfig.step, {
      ...stepConfig.expectedAction,
      actor: 'wrong-actor',
    }), false)
    assert.equal(isExpectedVmlsTutorialAction(stepConfig.step, {
      ...stepConfig.expectedAction,
      type: 'WRONG_ACTION',
    }), false)
  }
  assert.equal(isExpectedVmlsTutorialAction(1, null), false)
})

test('deterministic snapshots replay the approved prefix without 357 synchronization', () => {
  const expectedActionCounts = [0, 1, 2, 3, 4, 5, 9, 11, 11]
  const expectedExternalCounts = [0, 0, 0, 0, 0, 0, 4, 6, 6]

  for (let step = 1; step <= VMLS_TUTORIAL_STEP_COUNT; step += 1) {
    const state = createVmlsTutorialState(step)
    assert.equal(VMLS_TUTORIAL_STEPS[step - 1].prerequisiteActions.length, expectedActionCounts[step - 1])
    assert.equal(state.actionLog.length, expectedActionCounts[step - 1])
    assert.equal(getVmlsTutorialSnapshotActionCount(step), expectedActionCounts[step - 1])
    assert.equal(state.externalEvents.length, expectedExternalCounts[step - 1])
    assert.equal(state.records.transactionSource357, null)
    assert.equal(state.records.reconciliation, null)
    assert.equal(
      state.actionLog.some(({ type }) => type === V5_ACTIONS.SYNC_TRANSACTION_FROM_357),
      false,
    )
  }
})

test('the nine snapshots expose each approved lifecycle milestone', () => {
  const step1 = createVmlsTutorialSnapshot(1)
  assert.equal(step1.records.representation.status, 'Chưa gửi')
  assert.equal(step1.records.listing, null)

  const step2 = createVmlsTutorialSnapshot(2)
  assert.equal(step2.records.representation.status, 'Chờ xác nhận')
  assert.equal(step2.records.listing, null)

  const step3 = createVmlsTutorialSnapshot(3)
  assert.equal(step3.records.representation.status, 'Đã xác nhận')
  assert.equal(step3.records.listing.status, 'Đã khởi tạo')
  assert.equal(step3.records.listingSharing, null)

  const step4 = createVmlsTutorialSnapshot(4)
  assert.equal(step4.records.listingSharing.status, 'Đã xác nhận')
  assert.equal(step4.records.houseNowDistribution, null)

  const step5 = createVmlsTutorialSnapshot(5)
  assert.equal(step5.records.houseNowDistribution.status, 'Đã phát hành')
  assert.equal(step5.records.houseNowSnapshot.source, 'HouseNow')
  assert.equal(step5.records.declaration, null)

  const step6 = createVmlsTutorialSnapshot(6)
  assert.equal(step6.records.transaction.status, 'Đã khai báo giao dịch')
  assert.equal(step6.records.landRegistryCase.status, 'Đã chuyển hồ sơ')
  assert.equal(step6.records.taxCase, null)
  assert.equal(step6.externalEvents.length, 0)

  const step7 = createVmlsTutorialSnapshot(7)
  assert.equal(step7.records.taxCase.status, 'Cần thực hiện nghĩa vụ tài chính')
  assert.equal(step7.records.landRegistryCase.status, 'Chờ công dân thực hiện NVTC')
  assert.deepEqual(
    step7.financialObligations.map(({ status }) => status),
    ['Cần thực hiện', 'Cần thực hiện'],
  )
  assert.equal(
    step7.notifications.find(({ id }) => id === 'NOTIF-SELLER-TAX-DUE')?.readAt,
    null,
  )
  assert.equal(
    step7.workItems.find(({ id }) => id === 'WORK-SELLER-TAX-DUE')?.status,
    'open',
  )

  const step8 = createVmlsTutorialSnapshot(8)
  assert.equal(step8.records.transaction.status, 'Đã hoàn thành sang tên')
  assert.equal(step8.records.landRegistryCase.status, 'Đã hoàn thành')
  assert.deepEqual(
    step8.financialObligations.map(({ status }) => status),
    ['Đã hoàn thành', 'Đã hoàn thành'],
  )
  assert.equal(
    step8.notifications.find(({ id }) => id === 'NOTIF-BUYER-LAND-COMPLETE')?.readAt,
    null,
  )
  assert.equal(
    step8.workItems.find(({ id }) => id === 'WORK-BUYER-COLLECT-CERTIFICATE')?.status,
    'open',
  )

  const step9 = createVmlsTutorialSnapshot(9)
  assert.equal(step9.records.transaction.status, 'Đã hoàn thành sang tên')
  assert.equal(step9.records.landRegistryCase.status, 'Đã hoàn thành')
  assert.equal(step9.externalEvents.length, 6)
})

test('view models use the configured actor projection and preserve recipient boundaries', () => {
  for (let step = 1; step <= VMLS_TUTORIAL_STEP_COUNT; step += 1) {
    const view = createVmlsTutorialView(step)
    assert.equal(view.step, step)
    assert.equal(view.stepConfig, getVmlsTutorialStep(step))
    assert.equal(view.projection.roleId, EXPECTED_ACTORS[step - 1])
  }

  const opsView = createVmlsTutorialView(6)
  assert.equal(opsView.nextMilestone.sequence, 1)

  const sellerView = createVmlsTutorialView(7)
  assert.equal(sellerView.projection.unreadCount, 1)
  assert.equal(
    sellerView.projection.notifications.some(({ id }) => id === 'NOTIF-SELLER-TAX-DUE'),
    true,
  )
  assert.equal('declaration' in sellerView.projection, false)

  const buyerView = createVmlsTutorialView(8)
  assert.equal(buyerView.projection.unreadCount, 1)
  assert.deepEqual(
    buyerView.projection.notifications.map(({ id }) => id),
    ['NOTIF-BUYER-LAND-COMPLETE'],
  )
  assert.deepEqual(buyerView.projection.processing.financialObligations, [])
  assert.equal(buyerView.nextMilestone, null)

  const historyView = createVmlsTutorialView(9)
  assert.equal(historyView.projection.roleId, 'buyer')
  assert.equal(historyView.state.externalEvents.length, 6)
  assert.equal(historyView.stepConfig.workspaceView, 'property-history')
  assert.deepEqual(
    Object.fromEntries(Object.entries(historyView.projection.propertyHistory)
      .filter(([, records]) => Array.isArray(records))
      .map(([collection, records]) => [collection, records.length])),
    { transfers: 2, securityInterests: 1, loans: 1 },
  )
  assert.equal(historyView.nextMilestone, null)
})

test('step six represents one UI target while step seven restores the four updates up to step 12', () => {
  const step6 = createVmlsTutorialState(6)
  const oneClick = v5Reducer(step6, {
    ...getVmlsTutorialStep(6).expectedAction,
    payload: VMLS_TUTORIAL_EXPECTED_PAYLOADS[V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING],
  })
  const step7 = createVmlsTutorialState(7)

  assert.equal(oneClick.externalEvents.length, 1)
  assert.equal(step7.externalEvents.length, 4)
  assert.equal(step7.externalEvents[3].normalizedStatus, 'Cần thực hiện nghĩa vụ tài chính')
})

test('external milestones remain separate reducer events with ordered provenance', () => {
  const step7 = createVmlsTutorialState(7)
  const step8 = createVmlsTutorialState(8)
  const step9 = createVmlsTutorialState(9)

  assert.deepEqual(step7.externalEvents.map(({ sequence, source }) => [sequence, source]), [
    [1, 'landRegistry'],
    [2, 'landRegistry'],
    [3, 'landRegistry'],
    [4, 'tax'],
  ])
  assert.deepEqual(step8.externalEvents.map(({ sequence, source }) => [sequence, source]), [
    [1, 'landRegistry'],
    [2, 'landRegistry'],
    [3, 'landRegistry'],
    [4, 'tax'],
    [5, 'landRegistry'],
    [6, 'landRegistry'],
  ])
  assert.equal(new Set(step8.externalEvents.map(({ id }) => id)).size, 6)
  assert.deepEqual(step9.externalEvents, step8.externalEvents)
  assert.deepEqual(
    step8.actionLog.slice(5).map(({ type, actor }) => [type, actor]),
    Array.from({ length: 6 }, () => [V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING, 'vmls']),
  )
})

test('snapshot creation is independent and invalid steps fail closed to step one', () => {
  const first = createVmlsTutorialState(9)
  const second = createVmlsTutorialState(9)
  assert.notEqual(first, second)
  assert.notEqual(first.records, second.records)

  first.records.property.label = 'Changed only in this snapshot'
  assert.notEqual(second.records.property.label, first.records.property.label)

  assert.deepEqual(createVmlsTutorialState(0), createVmlsTutorialState(1))
  assert.deepEqual(createVmlsTutorialState(99), createVmlsTutorialState(1))
})

test('the bundled tutorial PDF matches its synthetic presentation metadata', () => {
  const assetUrl = new URL(`../public${VMLS_TUTORIAL_DOCUMENT.href}`, import.meta.url)
  const contents = readFileSync(assetUrl)

  assert.equal(VMLS_TUTORIAL_DOCUMENT.fileName, 'hop-dong-chuyen-nhuong-mau.pdf')
  assert.equal(VMLS_TUTORIAL_DOCUMENT.mimeType, 'application/pdf')
  assert.equal(VMLS_TUTORIAL_DOCUMENT.sizeBytes, contents.byteLength)
  assert.equal(contents.subarray(0, 5).toString(), '%PDF-')
  assert.equal(contents.includes(Buffer.from('/Encrypt')), false)

  const declaration = createVmlsTutorialState(6).records.declaration
  assert.deepEqual(declaration.documents.transferContract, {
    fileName: VMLS_TUTORIAL_DOCUMENT.fileName,
    mimeType: VMLS_TUTORIAL_DOCUMENT.mimeType,
    sizeBytes: VMLS_TUTORIAL_DOCUMENT.sizeBytes,
  })
})
