import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PRIMARY_DECLARATION_PAYLOAD,
  PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  PRIMARY_LISTING_SHARING_PAYLOAD,
  PRIMARY_PROPERTY_HISTORY,
  PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  TRANSACTION_357_FIXTURE,
  V5_SCHEMA,
  V5_SCHEMA_VERSION,
} from '../src/demo/v5Data.js'
import {
  V5_ACTIONS,
  createV5InitialState,
  projectV5Public,
  projectV5StateForRole,
  restoreV5State,
  serializeV5State,
  v5Reducer,
} from '../src/demo/v5Journey.js'

function reduceAccepted(state, type, actor, payload) {
  const next = v5Reducer(state, { type, actor, payload })
  assert.notStrictEqual(next, state, `${type} should be accepted`)
  return next
}

function createSubmittedState() {
  let state = createV5InitialState()
  state = reduceAccepted(
    state,
    V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
    'agent',
    PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  )
  state = reduceAccepted(state, V5_ACTIONS.CONFIRM_REPRESENTATION, 'seller', { accepted: true })
  state = reduceAccepted(
    state,
    V5_ACTIONS.CONFIRM_LISTING_SHARING,
    'seller',
    PRIMARY_LISTING_SHARING_PAYLOAD,
  )
  state = reduceAccepted(
    state,
    V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
    'agent',
    PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  )
  return reduceAccepted(
    state,
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  )
}

function allHistoryRecords(history) {
  return [
    ...history.transfers,
    ...history.securityInterests,
    ...history.loans,
  ]
}

test('Property History fixture keeps transfer, security-interest and loan records separate and cross-linked', () => {
  const state = createV5InitialState()
  const history = state.records.propertyHistory

  assert.equal(Object.isFrozen(PRIMARY_PROPERTY_HISTORY), true)
  assert.equal(history.propertyId, state.records.property.id)
  assert.equal(history.transfers.length, 2)
  assert.equal(history.securityInterests.length, 2)
  assert.equal(history.loans.length, 2)

  const records = allHistoryRecords(history)
  assert.equal(records.every(({ propertyId }) => propertyId === history.propertyId), true)
  assert.equal(new Set(records.map(({ id }) => id)).size, records.length)
  assert.equal(new Set(records.map(({ source }) => source.sourceKey)).size, records.length)
  for (const record of records) {
    assert.deepEqual(Object.keys(record.source).sort(), [
      'name',
      'receivedAt',
      'sourceKey',
      'sourceUpdatedAt',
    ])
    assert.equal(record.source.name, 'Bộ dữ liệu mẫu')
    assert.equal(Date.parse(record.source.receivedAt) >= Date.parse(record.source.sourceUpdatedAt), true)
  }

  assert.equal(history.transfers[0].buyer, history.transfers[1].seller)
  assert.equal(history.transfers[1].buyer, 'Trần V••• A•••')
  assert.equal(history.transfers[0].contractDate < history.transfers[1].contractDate, true)

  const purchaseLoan = history.loans.find(({ purpose }) => purpose === 'Mua nhà')
  const refinanceLoan = history.loans.find(({ purpose }) => purpose === 'Tái cấp vốn')
  assert.ok(purchaseLoan)
  assert.ok(refinanceLoan)
  assert.equal(purchaseLoan.status, 'Đã tất toán')
  assert.equal(purchaseLoan.outstandingBalance.value, 0)
  assert.equal(refinanceLoan.status, 'Đang hiệu lực')
  assert.equal(refinanceLoan.refinancesLoanId, purchaseLoan.id)
  assert.equal(refinanceLoan.disbursedOn, purchaseLoan.closedOn)

  const releasedSecurity = history.securityInterests.find(({ loanId }) => loanId === purchaseLoan.id)
  const activeSecurity = history.securityInterests.find(({ loanId }) => loanId === refinanceLoan.id)
  assert.equal(releasedSecurity.status, 'Đã xóa đăng ký')
  assert.equal(releasedSecurity.releasedOn, purchaseLoan.closedOn)
  assert.equal(activeSecurity.status, 'Đang hiệu lực')
  assert.equal(activeSecurity.releasedOn, null)
  assert.equal(activeSecurity.securedAmount.value, refinanceLoan.originalPrincipal.value)

  const serializedHistory = JSON.stringify(history)
  for (const forbidden of [
    'PTID-HN-00062',
    'HDCN-2026-0819-PT',
    'Closing Record',
    'ClosingRecord',
    '357-GD-2026-000812',
  ]) {
    assert.equal(serializedHistory.includes(forbidden), false, `${forbidden} is not Property History`)
  }
})

test('role projections expose one identical read-only history only after dossier access', () => {
  const initial = createV5InitialState()
  const expected = initial.records.propertyHistory

  for (const roleId of ['agent', 'brokerage', 'seller', 'vmls']) {
    const projected = projectV5StateForRole(initial, roleId)
    assert.deepEqual(projected.propertyHistory, expected)
    assert.notStrictEqual(projected.propertyHistory, expected)
  }

  const buyerBeforeAssignment = projectV5StateForRole(initial, 'buyer')
  assert.equal(buyerBeforeAssignment.propertyHistory, null)
  assert.equal(JSON.stringify(buyerBeforeAssignment).includes('SAMPLE-TRANSFER-2014-0918'), false)

  const submitted = createSubmittedState()
  const buyerAfterAssignment = projectV5StateForRole(submitted, 'buyer')
  assert.deepEqual(buyerAfterAssignment.propertyHistory, expected)
  assert.notStrictEqual(buyerAfterAssignment.propertyHistory, submitted.records.propertyHistory)

  const publicProjection = projectV5Public(submitted)
  assert.equal(Object.hasOwn(publicProjection, 'propertyHistory'), false)
  assert.equal(JSON.stringify(publicProjection).includes('SAMPLE-TRANSFER-2014-0918'), false)
  assert.equal(JSON.stringify(publicProjection).includes('LOAN-HISTORY-PT-2024-002'), false)
})

test('all domain actions preserve Property History and action-log restore rebuilds the fixture', () => {
  let state = createV5InitialState()
  const expected = structuredClone(state.records.propertyHistory)
  const actions = [
    [V5_ACTIONS.REQUEST_SELLER_CONFIRMATION, 'agent', PRIMARY_REPRESENTATION_REQUEST_PAYLOAD],
    [V5_ACTIONS.CONFIRM_REPRESENTATION, 'seller', { accepted: true }],
    [V5_ACTIONS.CONFIRM_LISTING_SHARING, 'seller', PRIMARY_LISTING_SHARING_PAYLOAD],
    [V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW, 'agent', PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD],
    [V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION, 'agent', PRIMARY_DECLARATION_PAYLOAD],
    [V5_ACTIONS.SYNC_TRANSACTION_FROM_357, 'vmls', TRANSACTION_357_FIXTURE],
    ...Array.from({ length: 6 }, () => [V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING, 'vmls', {}]),
  ]

  for (const [type, actor, payload] of actions) {
    const previousHistory = state.records.propertyHistory
    state = reduceAccepted(state, type, actor, payload)
    assert.strictEqual(state.records.propertyHistory, previousHistory)
    assert.deepEqual(state.records.propertyHistory, expected)
  }

  const historyBeforeNotificationRead = state.records.propertyHistory
  state = reduceAccepted(
    state,
    V5_ACTIONS.MARK_NOTIFICATION_READ,
    'seller',
    { notificationId: 'NOTIF-SELLER-TAX-DUE' },
  )
  assert.strictEqual(state.records.propertyHistory, historyBeforeNotificationRead)
  assert.deepEqual(state.records.propertyHistory, expected)

  const rejected = v5Reducer(state, {
    type: V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
    actor: 'buyer',
    payload: PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  })
  assert.strictEqual(rejected, state)
  assert.strictEqual(rejected.records.propertyHistory, state.records.propertyHistory)

  const serialized = serializeV5State(state)
  const envelope = JSON.parse(serialized)
  assert.equal(envelope.version, V5_SCHEMA_VERSION)
  assert.equal(envelope.schema, V5_SCHEMA)
  assert.equal(Object.hasOwn(envelope, 'propertyHistory'), false)
  assert.equal(serialized.includes('LOAN-HISTORY-PT-2024-002'), false)

  const restored = restoreV5State(serialized)
  assert.deepEqual(restored, state)
  assert.deepEqual(restored.records.propertyHistory, expected)
  assert.notStrictEqual(restored.records.propertyHistory, state.records.propertyHistory)
})

test('malformed Property History links, chronology and provenance fail closed before a command runs', () => {
  const invalidStates = [
    (() => {
      const state = createV5InitialState()
      state.records.propertyHistory.securityInterests[0].loanId = 'LOAN-HISTORY-MISSING'
      return state
    })(),
    (() => {
      const state = createV5InitialState()
      state.records.propertyHistory.loans[1].refinancesLoanId = state.records.propertyHistory.loans[1].id
      return state
    })(),
    (() => {
      const state = createV5InitialState()
      state.records.propertyHistory.transfers[0].source.unexpected = true
      return state
    })(),
    (() => {
      const state = createV5InitialState()
      state.records.propertyHistory.loans[0].milestones[2].amount.value -= 1
      return state
    })(),
    (() => {
      const state = createV5InitialState()
      state.records.propertyHistory.transfers[0].source.sourceUpdatedAt = '2010-01-01T09:10:00+07:00'
      state.records.propertyHistory.transfers[0].source.receivedAt = '2010-01-01T09:12:00+07:00'
      return state
    })(),
    (() => {
      const state = createV5InitialState()
      state.records.propertyHistory.securityInterests[0].source.sourceUpdatedAt = '2024-03-14T09:10:00+07:00'
      state.records.propertyHistory.securityInterests[0].source.receivedAt = '2024-03-14T09:12:00+07:00'
      return state
    })(),
    (() => {
      const state = createV5InitialState()
      state.records.propertyHistory.loans[1].milestones[1].occurredOn = '2026-08-21'
      return state
    })(),
    (() => {
      const state = createV5InitialState()
      state.records.propertyHistory.loans[1].source.sourceUpdatedAt = '2026-08-19T08:00:00+07:00'
      state.records.propertyHistory.loans[1].source.receivedAt = '2026-08-19T08:02:00+07:00'
      return state
    })(),
  ]

  for (const state of invalidStates) {
    const result = v5Reducer(state, {
      type: V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
      actor: 'agent',
      payload: PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
    })
    assert.deepEqual(result, createV5InitialState())
  }
})
