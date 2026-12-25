import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DECLARATION_STATUS,
  OWNER_DECLARATION_ACTIONS as A,
  createOwnerDeclarationState,
  declarationNotifications,
  ownerDeclarationReducer,
  restoreOwnerDeclarationState,
  serializeOwnerDeclarationState,
} from '../src/demo/ownerDeclaration.js'
import { findDemoAccount } from '../src/demo/demoAccounts.js'
import { V5_ACTIONS, journeyForCase } from '../src/demo/v5Journey.js'

const VPCC = 'TH-357-HN-0701'
const VPDK = 'TH-VPDK-HN-0702'
const seller = findDemoAccount('nguoiban')
const buyer = findDemoAccount('nguoimua')

function run(...actions) {
  return actions.reduce((state, action, index) => ownerDeclarationReducer(state, { at: `2026-12-12T0${index}:00:00.000Z`, ...action }), createOwnerDeclarationState())
}

const declaration = {
  sellerConfirmed: true,
  transactionDate: '2026-11-17',
  transactionValue: 6_850_000_000,
  buyerName: 'Lê Minh Khôi',
  attested: true,
}

test('the seller starts with both invitations waiting; neither creates a declared transaction', () => {
  const state = run()
  assert.deepEqual(Object.values(state.signals).map((record) => [record.status, record.declaration]), [[DECLARATION_STATUS.pending, null], [DECLARATION_STATUS.pending, null]])
  const notifications = declarationNotifications(state, seller)
  assert.deepEqual(notifications.map((item) => item.declarationSignalId), [VPCC, VPDK])
  const [notification] = notifications
  assert.match(notification.body, /được đồng bộ từ Hệ thống thông tin về Nhà ở và Thị trường BĐS\. Vui lòng xác nhận và bổ sung thông tin giao dịch\.$/)
  assert.equal(notification.sourceLabel, 'Đồng bộ từ Hệ thống thông tin về Nhà ở và Thị trường BĐS')
  assert.equal(notification.actionLabel, 'Xác nhận và khai giao dịch')
  assert.equal(notification.readAt, null)
  assert.deepEqual(declarationNotifications(state, buyer), [], 'the new owner is not the recipient')
})

test('the VPĐKĐĐ result asks the seller to declare, with its own wording', () => {
  const notification = declarationNotifications(run(), seller).find((item) => item.declarationSignalId === VPDK)
  assert.match(notification.body, /^HNRE đã nhận được kết quả sang tên liên quan đến bất động sản tại .+\. Vui lòng khai thông tin giao dịch để bổ sung hồ sơ\.$/)
  assert.equal(notification.actionLabel, 'Khai thông tin giao dịch')
  assert.equal(notification.sourceLabel, 'Kết quả sang tên từ Cổng dịch vụ công quốc gia')
})

test('opening without submitting keeps the notification waiting for a declaration', () => {
  const state = run({ type: A.MARK_READ, payload: { signalId: VPCC } })
  const notification = declarationNotifications(state, seller).find((item) => item.declarationSignalId === VPCC)
  assert.ok(notification.readAt)
  assert.equal(notification.statusLabel, 'Chờ khai báo')
})

test('the broker question has no default and each branch validates its own fields', () => {
  const rejected = (payload) => run({ type: A.SUBMIT_DECLARATION, payload: { signalId: VPCC, ...payload } }).signals[VPCC].status
  assert.equal(rejected(declaration), DECLARATION_STATUS.pending, 'unanswered broker question')
  assert.equal(rejected({ ...declaration, viaBroker: true }), DECLARATION_STATUS.pending, 'broker branch without a broker')
  assert.equal(rejected({ ...declaration, viaBroker: true, broker: { name: 'Ngô Văn Hải', phone: '12345' } }), DECLARATION_STATUS.pending, 'bad broker phone')
  assert.equal(rejected({ ...declaration, viaBroker: false, attested: false }), DECLARATION_STATUS.pending, 'missing attestation')
  assert.equal(rejected({ ...declaration, viaBroker: false, sellerConfirmed: false }), DECLARATION_STATUS.pending, 'seller did not confirm the transaction')
})

test('a declaration without a broker stores no broker', () => {
  const state = run({ type: A.SUBMIT_DECLARATION, payload: { signalId: VPCC, ...declaration, viaBroker: false, broker: { memberId: 'HV-MG-0208' } } })
  const record = state.signals[VPCC]
  assert.equal(record.status, DECLARATION_STATUS.declared)
  assert.equal(record.declaration.broker, null)
  assert.equal(declarationNotifications(state, seller)[0].statusLabel, 'Đã khai báo')
})

test('a broker the seller names stays unconfirmed, whether picked on HNRE or typed in', () => {
  const picked = run({ type: A.SUBMIT_DECLARATION, payload: { signalId: VPCC, ...declaration, viaBroker: true, broker: { memberId: 'HV-MG-0315' } } })
  assert.deepEqual(picked.signals[VPCC].declaration.broker, { kind: 'hnre', memberId: 'HV-MG-0315', name: 'Lê Thu Trang', phone: '09•• ••• 315', brokerage: 'Sàn bất động sản Thăng Long Home' })
  assert.equal(picked.signals[VPCC].declaration.brokerConfirmed, false)

  const typed = run({ type: A.SUBMIT_DECLARATION, payload: { signalId: VPDK, ...declaration, viaBroker: true, broker: { name: ' Ngô Văn Hải ', phone: '0912 345 678' } } })
  assert.deepEqual(typed.signals[VPDK].declaration.broker, { kind: 'manual', memberId: null, name: 'Ngô Văn Hải', phone: '0912345678', brokerage: null })
  assert.equal(typed.signals[VPDK].declaration.brokerConfirmed, false)
})

test('both sources keep their own transaction values; the seller only adds the broker', () => {
  const tampered = { ...declaration, transactionDate: '2026-10-01', transactionValue: 1_000_000_000, buyerName: 'Người khác', viaBroker: false }
  const state = run(
    { type: A.SUBMIT_DECLARATION, payload: { signalId: VPCC, ...tampered } },
    { type: A.SUBMIT_DECLARATION, payload: { signalId: VPDK, ...tampered } },
  )
  const pick = ({ transactionDate, transactionValue, buyerName }) => ({ transactionDate, transactionValue, buyerName })
  assert.deepEqual(pick(state.signals[VPCC].declaration), { transactionDate: '2026-11-17', transactionValue: 6_850_000_000, buyerName: 'Lê Minh Khôi' })
  assert.deepEqual(pick(state.signals[VPDK].declaration), { transactionDate: '2026-11-06', transactionValue: 5_200_000_000, buyerName: 'Đặng Thu Phương' })
})

test('a submitted or disputed invitation accepts nothing further', () => {
  const declared = run({ type: A.SUBMIT_DECLARATION, payload: { signalId: VPCC, ...declaration, viaBroker: false } })
  assert.equal(ownerDeclarationReducer(declared, { type: A.REPORT_MISMATCH, payload: { signalId: VPCC, reason: 'Sai' } }), declared)

  const disputed = run({ type: A.REPORT_MISMATCH, payload: { signalId: VPDK, reason: 'Tôi không phải người bán trong giao dịch này' } })
  assert.equal(disputed.signals[VPDK].status, DECLARATION_STATUS.disputed)
  assert.equal(ownerDeclarationReducer(disputed, { type: A.SUBMIT_DECLARATION, payload: { signalId: VPDK, ...declaration, viaBroker: false } }), disputed)
})

test('state survives storage, and reset returns both invitations to waiting', () => {
  const state = run({ type: A.SUBMIT_DECLARATION, payload: { signalId: VPDK, ...declaration, viaBroker: false } })
  assert.deepEqual(restoreOwnerDeclarationState(serializeOwnerDeclarationState(state)), state)
  assert.deepEqual(restoreOwnerDeclarationState('{"version":1,"signals":{"TH-UNKNOWN":{"status":"Chờ khai báo","receivedAt":"x"}}}').signals, {})
  assert.deepEqual(ownerDeclarationReducer(state, { type: A.RESET }), createOwnerDeclarationState())
  assert.deepEqual(restoreOwnerDeclarationState(null), createOwnerDeclarationState(), 'a new browser starts with both invitations')
})

function declareCase(caseId, signalId, broker) {
  const journey = journeyForCase(caseId)
  const state = journey.v5Reducer(journey.createV5InitialState(), {
    type: V5_ACTIONS.RECORD_OWNER_DECLARATION,
    actor: 'seller',
    payload: { signalId, declaredAt: '2026-12-14T03:00:00Z', transactionDate: '2026-11-17', transactionValue: 6_850_000_000, buyerName: 'Lê Minh Khôi', broker },
  })
  return { journey, state }
}

const MINH = { memberId: 'HV-MG-0208', name: 'Phạm Quang Minh', brokerage: 'Sàn giao dịch bất động sản Hưng Thịnh Phát' }

test('a declared signal becomes an ordinary transaction with NPID, PLID and PTID, handed to VPĐKĐĐ', () => {
  const journey = journeyForCase('hnre-case-710382')
  const unborn = journey.createV5InitialState()
  assert.equal(journey.projectV5StateForRole(unborn, 'seller'), null, 'nobody sees the case before the seller declares')
  assert.equal(journey.projectV5StateForRole(unborn, 'vmls'), null)

  const { state } = declareCase('hnre-case-710382', VPCC, MINH)
  const seller = journey.projectV5StateForRole(state, 'seller')
  assert.deepEqual([seller.property.id, seller.listing.id, seller.transaction.id], ['CH2629710382', 'PLID-HN-00701', 'PTID-HN-00701'])
  assert.equal(seller.processing.landRegistry.status, 'Đã chuyển hồ sơ')
  assert.equal(seller.processing.tax, null, 'Thuế opens only at the step-10 information transfer')
  assert.deepEqual([seller.declaration.submittedBy, seller.declaration.transactionValue], ['seller', 6_850_000_000], 'the seller sees his own declaration')
  assert.ok(journey.allowedV5ActionsFor(state, 'vmls').includes(V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING))
  assert.equal(journey.restoreV5State(journey.serializeV5State(state)).records.transaction.id, 'PTID-HN-00701', 'replays from storage')
})

test('only the Môi giới the seller named receives the transaction and can confirm taking part', () => {
  const { journey, state } = declareCase('hnre-case-710382', VPCC, MINH)
  const agent = journey.projectV5StateForRole(state, 'agent')
  assert.deepEqual([agent.listing.id, agent.transaction.id], ['PLID-HN-00701', 'PTID-HN-00701'])
  assert.equal(agent.ownerDeclaration.brokerStatus, 'Chờ Môi giới xác nhận')
  assert.equal(agent.notifications[0].transactionId, 'PTID-HN-00701')
  assert.equal(journey.v5Reducer(state, { type: V5_ACTIONS.CONFIRM_BROKER_PARTICIPATION, actor: 'seller', payload: { confirmedAt: '2026-12-14T04:00:00Z' } }), state, 'the seller cannot confirm for the broker')

  const confirmed = journey.v5Reducer(state, { type: V5_ACTIONS.CONFIRM_BROKER_PARTICIPATION, actor: 'agent', payload: { confirmedAt: '2026-12-14T04:00:00Z' } })
  assert.equal(journey.projectV5StateForRole(confirmed, 'seller').ownerDeclaration.brokerStatus, 'Môi giới đã xác nhận')
  assert.ok(journey.projectV5StateForRole(confirmed, 'seller').notifications.some(({ title }) => title === 'Môi giới đã xác nhận tham gia giao dịch'))

  const other = declareCase('hnre-case-829717', VPDK, { memberId: 'HV-MG-0315', name: 'Lê Thu Trang', brokerage: null })
  assert.equal(other.journey.projectV5StateForRole(other.state, 'agent'), null, 'another Môi giới does not see it')
  assert.equal(other.journey.projectV5StateForRole(other.state, 'seller').transaction.id, 'PTID-HN-00702')
  const unbrokered = declareCase('hnre-case-829717', VPDK, null)
  assert.equal(unbrokered.journey.projectV5StateForRole(unbrokered.state, 'seller').ownerDeclaration.brokerStatus, 'Không qua môi giới')
})
