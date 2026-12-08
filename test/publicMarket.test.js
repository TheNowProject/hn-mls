import test from 'node:test'
import assert from 'node:assert/strict'
import { priceBandFor, summarizeMarket } from '../src/demo/publicMarket.js'

const listing = (overrides) => ({
  listingId: 'PLID-HN-1',
  status: 'Đang bán',
  district: 'Tây Hồ',
  ward: 'Phú Thượng',
  propertyType: 'Nhà ở riêng lẻ',
  askingPriceValue: 8_000_000_000,
  updatedAtIso: '2026-08-20T08:30:00+07:00',
  ...overrides,
})

test('khoảng giá gồm cận dưới và loại cận trên', () => {
  assert.equal(priceBandFor(6_999_999_999).id, 'duoi-7-ty')
  assert.equal(priceBandFor(7_000_000_000).id, '7-10-ty')
  assert.equal(priceBandFor(15_000_000_000).id, '15-20-ty')
  assert.equal(priceBandFor(20_000_000_000).id, 'tu-20-ty')
  assert.equal(priceBandFor(null), null)
  assert.equal(priceBandFor(Number.NaN), null)
})

test('chỉ Tin bán có PLID và đang bán được tính vào nguồn cung', () => {
  const summary = summarizeMarket([
    listing({ listingId: 'PLID-A', ward: 'Phú Thượng' }),
    listing({ listingId: 'PLID-B', ward: 'Nhật Tân', propertyType: 'Căn hộ chung cư', askingPriceValue: 15_000_000_000 }),
    listing({ listingId: 'PLID-C', district: 'Long Biên', ward: 'Việt Hưng', askingPriceValue: null, updatedAtIso: '2026-08-21T09:00:00+07:00' }),
    listing({ listingId: 'PLID-D', status: 'Ngừng bán', district: 'Hà Đông', updatedAtIso: '2026-09-01T00:00:00+07:00' }),
    listing({ listingId: null, district: 'Cầu Giấy' }),
  ])

  assert.equal(summary.total, 3)
  assert.deepEqual(summary.areaGroups, [{ label: 'Tây Hồ', count: 2 }, { label: 'Long Biên', count: 1 }])
  assert.equal(summary.typeCount, 2)
  assert.equal(summary.latestUpdate, '2026-08-21T09:00:00+07:00')
  assert.equal(summary.pricedCount, 2)
  assert.equal(summary.missingPriceCount, 1)
  assert.deepEqual(summary.priceBands.filter(({ count }) => count).map(({ id }) => id), ['7-10-ty', '15-20-ty'])
  assert.deepEqual(summary.districtOptions, ['Long Biên', 'Tây Hồ'])
})

test('lọc theo Quận/Huyện chuyển biểu đồ sang Phường/Xã và áp dụng loại hình', () => {
  const listings = [
    listing({ listingId: 'PLID-A', ward: 'Phú Thượng' }),
    listing({ listingId: 'PLID-B', ward: 'Nhật Tân', propertyType: 'Căn hộ chung cư' }),
    listing({ listingId: 'PLID-C', ward: 'Nhật Tân' }),
    listing({ listingId: 'PLID-D', district: 'Long Biên', ward: 'Việt Hưng' }),
  ]

  const byDistrict = summarizeMarket(listings, { district: 'Tây Hồ' })
  assert.equal(byDistrict.areaGroupBy, 'ward')
  assert.deepEqual(byDistrict.areaGroups, [{ label: 'Nhật Tân', count: 2 }, { label: 'Phú Thượng', count: 1 }])
  // Filter options still list every area so the visitor can switch back.
  assert.deepEqual(byDistrict.districtOptions, ['Long Biên', 'Tây Hồ'])

  const byType = summarizeMarket(listings, { district: 'Tây Hồ', propertyType: 'Nhà ở riêng lẻ' })
  assert.equal(byType.total, 2)
  assert.deepEqual(byType.areaGroups, [{ label: 'Nhật Tân', count: 1 }, { label: 'Phú Thượng', count: 1 }])

  const empty = summarizeMarket(listings, { district: 'Long Biên', propertyType: 'Căn hộ chung cư' })
  assert.equal(empty.total, 0)
  assert.equal(empty.latestUpdate, null)
})
