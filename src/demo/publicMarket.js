// @ts-check

// Public market helpers. Filters for the lookup page work on HNRE's own public Tin bán: only
// active, published Tin bán count as supply. The landing page's Hà Nội market figures come from
// the HouseNow snapshot in housenowMarketData.js instead.

import {
  HOUSENOW_DISTRICTS,
  HOUSENOW_PRICE_BANDS,
  HOUSENOW_ROWS,
  HOUSENOW_SITE,
  HOUSENOW_TYPES,
} from './housenowMarketData.js'

export const ACTIVE_LISTING_STATUS = 'Đang bán'

// Asking-price bands in VND; each band includes its lower bound and excludes its upper bound.
export const PRICE_BANDS = Object.freeze([
  { id: 'duoi-7-ty', label: 'Dưới 7 tỷ', min: 0, max: 7_000_000_000 },
  { id: '7-10-ty', label: '7–10 tỷ', min: 7_000_000_000, max: 10_000_000_000 },
  { id: '10-15-ty', label: '10–15 tỷ', min: 10_000_000_000, max: 15_000_000_000 },
  { id: '15-20-ty', label: '15–20 tỷ', min: 15_000_000_000, max: 20_000_000_000 },
  { id: 'tu-20-ty', label: 'Từ 20 tỷ', min: 20_000_000_000, max: Number.POSITIVE_INFINITY },
].map((band) => Object.freeze(band)))

/**
 * @typedef {{
 *   listingId?: string | null,
 *   status?: string | null,
 *   district?: string | null,
 *   ward?: string | null,
 *   propertyType?: string | null,
 *   askingPriceValue?: number | null,
 *   updatedAtIso?: string | null,
 * }} MarketListing
 * @typedef {{ district?: string, propertyType?: string, band?: string }} MarketFilter
 */

/** @param {MarketListing} listing */
export function isActivePublicListing(listing) {
  return Boolean(listing?.listingId) && listing.status === ACTIVE_LISTING_STATUS
}

/** @param {number | null | undefined} value */
export function priceBandFor(value) {
  if (!Number.isFinite(value) || value < 0) return null
  return PRICE_BANDS.find(({ min, max }) => value >= min && value < max) ?? null
}

/**
 * True when the item matches every set filter; 'all' or an empty value means no filter.
 * @param {MarketListing} item
 * @param {MarketFilter} filter
 */
export function matchesMarketFilter(item, { district = 'all', propertyType = 'all', band = 'all' } = {}) {
  if (district && district !== 'all' && item.district !== district) return false
  if (propertyType && propertyType !== 'all' && item.propertyType !== propertyType) return false
  if (band && band !== 'all' && priceBandFor(item.askingPriceValue)?.id !== band) return false
  return true
}

const BILLION = 1_000_000_000

/** HouseNow search page for one type, optionally narrowed to a district and a price band. */
export function housenowSearchUrl(typeSlug, districtSlug = null, band = null) {
  const path = `${HOUSENOW_SITE}/${typeSlug}/ha-noi${districtSlug ? `/${districtSlug}` : ''}`
  if (!band) return path
  const query = new URLSearchParams({ minPrice: String(band.min * BILLION) })
  if (band.max != null) query.set('maxPrice', String(band.max * BILLION - 1))
  return `${path}?${query}`
}

const byCountThenLabel = (left, right) => right.count - left.count || left.label.localeCompare(right.label, 'vi')

/**
 * Hà Nội market figures from the HouseNow snapshot. Across all districts the area chart groups by
 * Quận/Huyện; inside one district it groups by loại hình.
 * @param {{ district?: string, type?: string }} filter District and type slugs, or 'all'.
 */
export function summarizeHousenowMarket({ district = 'all', type = 'all' } = {}) {
  const rows = HOUSENOW_ROWS.filter(([rowType, rowDistrict]) => (type === 'all' || rowType === type)
    && (district === 'all' || rowDistrict === district))
  const sum = (items) => items.reduce((total, [, , count]) => total + count, 0)
  const typeLabel = (slug) => HOUSENOW_TYPES.find((item) => item.slug === slug)?.label ?? slug
  const districtLabel = (slug) => HOUSENOW_DISTRICTS.find((item) => item.slug === slug)?.label ?? slug

  const groupBy = district === 'all' ? 'district' : 'type'
  const groups = new Map()
  for (const row of rows) {
    const key = groupBy === 'district' ? row[1] : row[0]
    groups.set(key, (groups.get(key) ?? 0) + row[2])
  }
  const areaGroups = [...groups.entries()]
    .filter(([, count]) => count > 0)
    .map(([slug, count]) => ({ slug, label: groupBy === 'district' ? districtLabel(slug) : typeLabel(slug), count }))
    .sort(byCountThenLabel)

  const priceBands = HOUSENOW_PRICE_BANDS.map((band, index) => ({
    ...band,
    count: rows.reduce((total, row) => total + row[3][index], 0),
  }))
  const chartedCount = sum(rows)
  // Province totals also hold listings HouseNow has not tagged with a district.
  const total = district === 'all'
    ? HOUSENOW_TYPES.filter((item) => type === 'all' || item.slug === type).reduce((acc, item) => acc + item.total, 0)
    : chartedCount

  return {
    total,
    chartedCount,
    untaggedCount: total - chartedCount,
    districtCount: new Set(rows.filter((row) => row[2] > 0).map((row) => row[1])).size,
    typeCount: new Set(rows.filter((row) => row[2] > 0).map((row) => row[0])).size,
    groupBy,
    areaGroups,
    priceBands,
    topBand: priceBands.reduce((top, band) => (band.count > top.count ? band : top), priceBands[0]),
  }
}
