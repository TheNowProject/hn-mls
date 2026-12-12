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

const VPCC = 'TH-357-HN-0701'
const VPDK = 'TH-VPDK-HN-0702'
const seller = findDemoAccount('nguoiban')
const buyer = findDemoAccount('nguoimua')

function run(...actions) {
  return actions.reduce((state, action, index) => ownerDeclarationReducer(state, { at: `2026-12-12T0${index}:00:00.000Z`, ...action }), createOwnerDeclarationState())
}

const received = (signalId) => ({ type: A.RECEIVE_SIGNAL, payload: { signalId } })
const declaration = {
  sellerConfirmed: true,
  transactionDate: '2026-12-08',
  transactionValue: 6_850_000_000,
  buyerName: 'Lê Minh Khôi',
  attested: true,
}

test('a synced signal only invites the seller; it creates no declared transaction', () => {
  const state = run(received(VPCC), received(VPCC))
  assert.equal(state.signals[VPCC].status, DECLARATION_STATUS.pending)
  assert.equal(state.signals[VPCC].declaration, null)
  const [notification, ...rest] = declarationNotifications(state, seller)
  assert.equal(rest.length, 0, 'a repeated sync must not notify twice')
  assert.match(notification.body, /được ghi nhận từ hệ thống 357\. Vui lòng xác nhận và bổ sung thông tin giao dịch\.$/)
  assert.equal(notification.actionLabel, 'Xác nhận và khai giao dịch')
  assert.equal(notification.readAt, null)
  assert.deepEqual(declarationNotifications(state, buyer), [], 'the new owner is not the recipient')
})

test('the VPĐKĐĐ result asks the seller to declare, with its own wording', () => {
  const [notification] = declarationNotifications(run(received(VPDK)), seller)
  assert.match(notification.body, /^HNRE đã nhận được kết quả sang tên liên quan đến bất động sản tại .+\. Vui lòng khai thông tin giao dịch để bổ sung hồ sơ\.$/)
  assert.equal(notification.actionLabel, 'Khai thông tin giao dịch')
  assert.equal(notification.sourceLabel, 'Kết quả sang tên từ VPĐKĐĐ')
})

test('opening without submitting keeps the notification waiting for a declaration', () => {
  const state = run(received(VPCC), { type: A.MARK_READ, payload: { signalId: VPCC } })
  const [notification] = declarationNotifications(state, seller)
  assert.ok(notification.readAt)
  assert.equal(notification.statusLabel, 'Chờ khai báo')
})

test('the broker question has no default and each branch validates its own fields', () => {
  const rejected = (payload) => run(received(VPCC), { type: A.SUBMIT_DECLARATION, payload: { signalId: VPCC, ...payload } }).signals[VPCC].status
  assert.equal(rejected(declaration), DECLARATION_STATUS.pending, 'unanswered broker question')
  assert.equal(rejected({ ...declaration, viaBroker: true }), DECLARATION_STATUS.pending, 'broker branch without a broker')
  assert.equal(rejected({ ...declaration, viaBroker: true, broker: { name: 'Ngô Văn Hải', phone: '12345' } }), DECLARATION_STATUS.pending, 'bad broker phone')
  assert.equal(rejected({ ...declaration, viaBroker: false, attested: false }), DECLARATION_STATUS.pending, 'missing attestation')
  assert.equal(rejected({ ...declaration, viaBroker: false, sellerConfirmed: false }), DECLARATION_STATUS.pending, 'seller did not confirm the transaction')
  assert.equal(rejected({ ...declaration, viaBroker: false, transactionDate: '2999-01-01' }), DECLARATION_STATUS.pending, 'future date')
})

test('a declaration without a broker stores no broker', () => {
  const state = run(received(VPCC), { type: A.SUBMIT_DECLARATION, payload: { signalId: VPCC, ...declaration, viaBroker: false, broker: { memberId: 'HV-MG-0208' } } })
  const record = state.signals[VPCC]
  assert.equal(record.status, DECLARATION_STATUS.declared)
  assert.equal(record.declaration.broker, null)
  assert.equal(declarationNotifications(state, seller)[0].statusLabel, 'Đã khai báo')
})

test('a broker the seller names stays unconfirmed, whether picked on HNRE or typed in', () => {
  const picked = run(received(VPCC), { type: A.SUBMIT_DECLARATION, payload: { signalId: VPCC, ...declaration, viaBroker: true, broker: { memberId: 'HV-MG-0315' } } })
  assert.deepEqual(picked.signals[VPCC].declaration.broker, { kind: 'hnre', memberId: 'HV-MG-0315', name: 'Lê Thu Trang', phone: '09•• ••• 315', brokerage: 'Sàn bất động sản Thăng Long Home' })
  assert.equal(picked.signals[VPCC].declaration.brokerConfirmed, false)

  const typed = run(received(VPDK), { type: A.SUBMIT_DECLARATION, payload: { signalId: VPDK, ...declaration, viaBroker: true, broker: { name: ' Ngô Văn Hải ', phone: '0912 345 678' } } })
  assert.deepEqual(typed.signals[VPDK].declaration.broker, { kind: 'manual', memberId: null, name: 'Ngô Văn Hải', phone: '0912345678', brokerage: null })
  assert.equal(typed.signals[VPDK].declaration.brokerConfirmed, false)
})

test('a submitted or disputed invitation accepts nothing further', () => {
  const declared = run(received(VPCC), { type: A.SUBMIT_DECLARATION, payload: { signalId: VPCC, ...declaration, viaBroker: false } })
  assert.equal(ownerDeclarationReducer(declared, { type: A.REPORT_MISMATCH, payload: { signalId: VPCC, reason: 'Sai' } }), declared)

  const disputed = run(received(VPDK), { type: A.REPORT_MISMATCH, payload: { signalId: VPDK, reason: 'Tôi không phải người bán trong giao dịch này' } })
  assert.equal(disputed.signals[VPDK].status, DECLARATION_STATUS.disputed)
  assert.equal(ownerDeclarationReducer(disputed, { type: A.SUBMIT_DECLARATION, payload: { signalId: VPDK, ...declaration, viaBroker: false } }), disputed)
})

test('state survives storage, and reset clears both scenarios', () => {
  const state = run(received(VPCC), received(VPDK), { type: A.SUBMIT_DECLARATION, payload: { signalId: VPDK, ...declaration, viaBroker: false } })
  assert.deepEqual(restoreOwnerDeclarationState(serializeOwnerDeclarationState(state)), state)
  assert.deepEqual(restoreOwnerDeclarationState('{"version":1,"signals":{"TH-UNKNOWN":{"status":"Chờ khai báo","receivedAt":"x"}}}').signals, {})
  assert.deepEqual(ownerDeclarationReducer(state, { type: A.RESET }), createOwnerDeclarationState())
})
