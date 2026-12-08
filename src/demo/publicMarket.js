// @ts-check

// Market figures for the public landing page, computed from the same public Tin bán the lookup
// page shows. Only active, published Tin bán count as supply: registrable properties without a
// PLID or asking price never reach this module, and any other status is excluded here.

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

function distinctSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((left, right) => left.localeCompare(right, 'vi'))
}

/**
 * @param {MarketListing[]} listings Public Tin bán, as shown on the lookup page.
 * @param {MarketFilter} filter Area (district) and property type; price band is not applied here.
 */
export function summarizeMarket(listings, { district = 'all', propertyType = 'all' } = {}) {
  const eligible = listings.filter(isActivePublicListing)
  const filtered = eligible.filter((item) => matchesMarketFilter(item, { district, propertyType }))
  // Across all areas the chart groups by Quận/Huyện; inside one area it groups by Phường/Xã.
  const areaGroupBy = district && district !== 'all' ? 'ward' : 'district'
  const areaCounts = new Map()
  for (const item of filtered) {
    const label = item[areaGroupBy] ?? 'Chưa rõ khu vực'
    areaCounts.set(label, (areaCounts.get(label) ?? 0) + 1)
  }
  const areaGroups = [...areaCounts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, 'vi'))
  const priced = filtered.filter(({ askingPriceValue }) => priceBandFor(askingPriceValue))
  const priceBands = PRICE_BANDS.map((band) => ({
    id: band.id,
    label: band.label,
    count: priced.filter(({ askingPriceValue }) => priceBandFor(askingPriceValue).id === band.id).length,
  }))
  const updates = filtered
    .map(({ updatedAtIso }) => updatedAtIso)
    .filter((value) => value && !Number.isNaN(new Date(value).getTime()))
    .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())

  return {
    total: filtered.length,
    districtCount: distinctSorted(filtered.map(({ district: value }) => value)).length,
    wardCount: distinctSorted(filtered.map(({ ward }) => ward)).length,
    typeCount: distinctSorted(filtered.map(({ propertyType: value }) => value)).length,
    latestUpdate: updates[0] ?? null,
    areaGroupBy,
    areaGroups,
    priceBands,
    pricedCount: priced.length,
    missingPriceCount: filtered.length - priced.length,
    districtOptions: distinctSorted(eligible.map(({ district: value }) => value)),
    typeOptions: distinctSorted(eligible.map(({ propertyType: value }) => value)),
  }
}
