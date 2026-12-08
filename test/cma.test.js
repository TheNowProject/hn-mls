import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildComparable,
  computeSuggestedRange,
  createReport,
  findExactComparables,
  quickSearchComparables,
  resolveSubject,
  summarizeComparables,
} from '../src/demo/cma.js'
import { buildMarketPool } from '../src/demo/marketRecords.js'
import { PRIMARY_PROPERTY } from '../src/demo/v5Data.js'
import { createV5InitialState, projectV5Public } from '../src/demo/v5Journey.js'

// The agent's view before the primary Tin bán is published: no PLID, area typed by the agent.
const pool = buildMarketPool(projectV5Public(createV5InitialState()).listings)
const subject = resolveSubject({ property: PRIMARY_PROPERTY, listing: null, manualArea: 72 })

test('exact PLID search names the subject, duplicates, bad and unknown codes', () => {
  const result = findExactComparables('plid-hn-00182, PLID-HN-00182\nPLID-HN-00208 PLID-HN-99999 abc PLID-HN-00211', pool, subject)
  assert.deepEqual(result.ids, ['PLID-HN-00182', 'PLID-HN-00211'])
  assert.deepEqual(result.issues.map(({ id, reason }) => [id, reason.split(' ')[0]]), [
    ['PLID-HN-00182', 'Mã'],
    ['PLID-HN-00208', 'Đây'],
    ['PLID-HN-99999', 'Không'],
    ['ABC', 'Không'],
  ])
  assert.ok(!pool.some(({ id }) => id === 'PLID-HN-00208'), 'unpublished subject Tin bán stays out of the pool')
})

test('quick search keeps same-type records within radius and lookback', () => {
  const report = createReport({ id: 'NCTT-HN-0001', subject })
  const result = quickSearchComparables(report.criteria, pool, subject)
  // Tứ Liên ended 2025-04-02, before the 12-month window; apartments differ in type;
  // Việt Hưng and Văn Quán are farther than 5 km.
  assert.deepEqual([...result.ids].sort(), [
    'PLID-HN-00169', 'PLID-HN-00178', 'PLID-HN-00182', 'PLID-HN-00184', 'PLID-HN-00191', 'PLID-HN-00196',
  ])
})

test('statistics and the suggested range use only included comparables, on adjusted prices', () => {
  const report = {
    ...createReport({ id: 'NCTT-HN-0001', subject }),
    included: { 'PLID-HN-00191': false },
    adjustments: { 'PLID-HN-00182': [{ id: 'A1', amount: 400_000_000, reason: 'Mặt tiền rộng hơn' }] },
  }
  const ids = ['PLID-HN-00182', 'PLID-HN-00191', 'PLID-HN-00196', 'PLID-HN-00178', 'PLID-HN-00184', 'PLID-HN-00169']
  const comps = ids.map((id) => buildComparable(pool.find((record) => record.id === id), subject, report))

  const phuGia = comps[0]
  assert.equal(phuGia.price.type, 'transaction')
  assert.equal(phuGia.adjustedPrice, 18_000_000_000)

  const { found, selected } = summarizeComparables(comps, subject)
  assert.equal(found.total, 6)
  assert.equal(found.statusCounts['Hết hạn'], 1)
  assert.equal(selected.total, 5)
  // Adjusted prices 14.1, 15.2, 16.9, 18.0, 19.9 tỷ; the excluded 21.5 tỷ must not count.
  assert.equal(selected.prices.high, 19_900_000_000)
  assert.equal(selected.prices.median, 16_900_000_000)

  // ₫/m² sorted: 14.1/68, 15.2/62, 18.0/70, 16.9/65, 19.9/75 → Q25 = 15.2/62, Q75 = 16.9/65.
  const range = computeSuggestedRange(comps, subject)
  assert.equal(range.low, 17_650_000_000)
  assert.equal(range.high, 18_720_000_000)
})
