import test from 'node:test'
import assert from 'node:assert/strict'
import { housenowSearchUrl, priceBandFor, summarizeHousenowMarket } from '../src/demo/publicMarket.js'
import { HOUSENOW_PRICE_BANDS, HOUSENOW_ROWS, HOUSENOW_TYPES } from '../src/demo/housenowMarketData.js'

test('khoảng giá gồm cận dưới và loại cận trên', () => {
  assert.equal(priceBandFor(6_999_999_999).id, 'duoi-7-ty')
  assert.equal(priceBandFor(7_000_000_000).id, '7-10-ty')
  assert.equal(priceBandFor(15_000_000_000).id, '15-20-ty')
  assert.equal(priceBandFor(20_000_000_000).id, 'tu-20-ty')
  assert.equal(priceBandFor(null), null)
  assert.equal(priceBandFor(Number.NaN), null)
})

test('mỗi ô HouseNow có tổng khoảng giá bằng số tin của ô', () => {
  for (const [type, district, total, bands] of HOUSENOW_ROWS) {
    assert.equal(bands.length, HOUSENOW_PRICE_BANDS.length, `${type}/${district}`)
    assert.equal(bands.reduce((sum, count) => sum + count, 0), total, `${type}/${district}`)
  }
})

test('toàn Hà Nội lấy tổng cấp tỉnh, biểu đồ chỉ gồm tin có Quận/Huyện', () => {
  const all = summarizeHousenowMarket()
  const provinceTotal = HOUSENOW_TYPES.reduce((sum, { total }) => sum + total, 0)
  const charted = HOUSENOW_ROWS.reduce((sum, [, , total]) => sum + total, 0)
  assert.equal(all.total, provinceTotal)
  assert.equal(all.chartedCount, charted)
  assert.equal(all.untaggedCount, provinceTotal - charted)
  assert.equal(all.groupBy, 'district')
  assert.equal(all.areaGroups.reduce((sum, { count }) => sum + count, 0), charted)
  assert.equal(all.priceBands.reduce((sum, { count }) => sum + count, 0), charted)
  // Sorted largest first.
  assert.ok(all.areaGroups.every((group, index) => index === 0 || all.areaGroups[index - 1].count >= group.count))
})

test('chọn một Quận/Huyện chuyển biểu đồ sang loại hình và áp dụng bộ lọc loại hình', () => {
  const rows = HOUSENOW_ROWS.filter(([, district]) => district === 'cau-giay')
  const byDistrict = summarizeHousenowMarket({ district: 'cau-giay' })
  assert.equal(byDistrict.groupBy, 'type')
  assert.equal(byDistrict.total, rows.reduce((sum, [, , total]) => sum + total, 0))
  assert.equal(byDistrict.untaggedCount, 0)
  assert.deepEqual(byDistrict.areaGroups.map(({ slug }) => slug).sort(), rows.map(([type]) => type).sort())

  const apartments = rows.find(([type]) => type === 'can-ho-chung-cu')
  const filtered = summarizeHousenowMarket({ district: 'cau-giay', type: 'can-ho-chung-cu' })
  assert.equal(filtered.total, apartments[2])
  assert.deepEqual(filtered.priceBands.map(({ count }) => count), apartments[3])
  assert.equal(filtered.typeCount, 1)

  const empty = summarizeHousenowMarket({ district: 'son-tay', type: 'ban-shophouse-nha-pho-thuong-mai' })
  assert.equal(empty.total, 0)
  assert.deepEqual(empty.areaGroups, [])
})

test('liên kết HouseNow đặt cận trên khoảng giá nhỏ hơn mốc 1 đồng', () => {
  const band = HOUSENOW_PRICE_BANDS.find(({ id }) => id === '3-5-ty')
  assert.equal(
    housenowSearchUrl('can-ho-chung-cu', 'cau-giay', band),
    'https://www.housenow.com.vn/can-ho-chung-cu/ha-noi/cau-giay?minPrice=3000000000&maxPrice=4999999999',
  )
  const top = HOUSENOW_PRICE_BANDS.at(-1)
  assert.equal(housenowSearchUrl('can-ho-chung-cu', null, top), 'https://www.housenow.com.vn/can-ho-chung-cu/ha-noi?minPrice=30000000000')
  assert.equal(housenowSearchUrl('ban-nha-dat'), 'https://www.housenow.com.vn/ban-nha-dat/ha-noi')
})
