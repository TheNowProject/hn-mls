import test from 'node:test'
import assert from 'node:assert/strict'
import { PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, PUBLIC_LISTINGS } from '../src/demo/v5Data.js'
import { V5_CASES } from '../src/demo/v5Cases.js'
import { V5_ACTIONS, journeyForCase } from '../src/demo/v5Journey.js'
import {
  CORRECTION_PENDING,
  accountData,
  buyerInventory,
  emptyDashboardStore,
  newMatches,
  requestListingCorrection,
  restoreDashboardStore,
  sellerCases,
  setNeeds,
  toggleCompare,
} from '../src/demo/personalDashboard.js'

const NOW = '2026-12-08T09:00:00.000Z'
const [primaryListing, apartment, longBien] = PUBLIC_LISTINGS

test('buyer inventory keeps only offered Tin bán with a PLID and an asking price', () => {
  const unlisted = { id: null, propertyId: 'NPID-HN-10501', status: 'Đang bán', askingPrice: { value: 1, currency: 'VND' } }
  const unpriced = { ...longBien, id: 'PLID-HN-09999', askingPrice: null }
  const ended = { ...longBien, id: 'PLID-HN-09998', status: 'Ngừng bán' }
  assert.deepEqual(buyerInventory([longBien, unlisted, unpriced, ended]).map(({ id }) => id), [longBien.id])
})

test('needs reject unknown districts and inverted budgets; matches count only unseen Tin bán', () => {
  const store = emptyDashboardStore()
  assert.equal(setNeeds(store, 'nguoimua', { districts: ['Quận 1'], types: [] }), store)
  assert.equal(setNeeds(store, 'nguoimua', { districts: [], types: [], budgetMin: 9e9, budgetMax: 8e9 }), store)
  assert.equal(setNeeds(store, 'nguoimua', { districts: [], types: [] }), store)

  const withNeeds = setNeeds(store, 'nguoimua', { districts: ['Long Biên', 'Bắc Từ Liêm'], types: [], budgetMin: null, budgetMax: 10_000_000_000 })
  const data = accountData(withNeeds, 'nguoimua')
  // Bắc Từ Liêm (8.95 tỷ) fits; Long Biên (15.2 tỷ) is over budget.
  assert.deepEqual(newMatches(PUBLIC_LISTINGS, data).map(({ id }) => id), [apartment.id])
  assert.deepEqual(accountData(withNeeds, 'nguoiban').needs, null)
})

test('comparison holds at most four Tin bán', () => {
  let store = emptyDashboardStore()
  for (const listing of PUBLIC_LISTINGS) store = toggleCompare(store, 'nguoimua', listing.id)
  assert.equal(accountData(store, 'nguoimua').compare.length, 4)
})

test('a correction request stays pending and never changes the Tin bán', () => {
  const store = emptyDashboardStore()
  const input = { username: 'nguoiban', listing: primaryListing, reason: 'Điều chỉnh giá', now: NOW }
  assert.equal(requestListingCorrection(store, { ...input, proposedValue: primaryListing.askingPrice.value }), store)
  assert.equal(requestListingCorrection(store, { ...input, proposedValue: 18_200_000_000, reason: 'ok' }), store)

  const next = requestListingCorrection(store, { ...input, proposedValue: 18_200_000_000 })
  assert.equal(next.correctionRequests[0].status, CORRECTION_PENDING)
  assert.equal(next.correctionRequests[0].currentValue, 18_600_000_000)
  assert.equal(primaryListing.askingPrice.value, 18_600_000_000)
  assert.equal(requestListingCorrection(next, { ...input, proposedValue: 18_000_000_000 }), next)
})

test('seller scope matches Danh sách BĐS: only properties an Agent has requested', () => {
  const project = (state, caseId) => journeyForCase(caseId).projectV5StateForRole(state, 'seller')
  const initial = V5_CASES.map(({ caseId }, index) => ({ caseId, isPrimary: index === 0, projection: project(journeyForCase(caseId).createV5InitialState(), caseId) }))
  assert.deepEqual(sellerCases(initial), [])

  const primary = journeyForCase(V5_CASES[0].caseId)
  const requested = primary.v5Reducer(primary.createV5InitialState(), { type: V5_ACTIONS.REQUEST_SELLER_CONFIRMATION, actor: 'agent', payload: PRIMARY_REPRESENTATION_REQUEST_PAYLOAD })
  const projections = [{ ...initial[0], projection: project(requested, V5_CASES[0].caseId) }, ...initial.slice(1)]
  assert.deepEqual(sellerCases(projections).map(({ projection }) => projection.property.id), ['NPID-HN-10421'])
})

test('a malformed store is reported instead of silently replaced', () => {
  assert.equal(restoreDashboardStore('{"version":2}').error !== null, true)
  assert.equal(restoreDashboardStore(null).error, null)
})
