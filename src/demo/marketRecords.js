// @ts-check
import { PUBLIC_LISTINGS } from './v5Data.js'

// Shared market pool for comparison features such as CMA.
// Active Tin bán come from PUBLIC_LISTINGS through the public projection; the records below add
// ended Tin bán and transaction results so a comparison can show every status. They are
// illustrative demo data, each with its own NPID/PLID, and never replace the public listings.

export const MARKET_DATA_AS_OF = '2026-08-20'
export const ILLUSTRATIVE_SOURCE = 'HNRE'

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}

// Approximate ward centroids (WGS84). They place a record at ward level only; the demo holds no
// parcel or street coordinates, so maps and distances are ward-to-ward estimates.
export const WARD_CENTROIDS = deepFreeze({
  'Phú Thượng|Tây Hồ': { lat: 21.088, lng: 105.8085 },
  'Nhật Tân|Tây Hồ': { lat: 21.079, lng: 105.821 },
  'Xuân La|Tây Hồ': { lat: 21.0665, lng: 105.807 },
  'Quảng An|Tây Hồ': { lat: 21.064, lng: 105.827 },
  'Thụy Khuê|Tây Hồ': { lat: 21.0455, lng: 105.8195 },
  'Tứ Liên|Tây Hồ': { lat: 21.066, lng: 105.84 },
  'Xuân Đỉnh|Bắc Từ Liêm': { lat: 21.072, lng: 105.793 },
  'Xuân Tảo|Bắc Từ Liêm': { lat: 21.0625, lng: 105.7905 },
  'Mỹ Đình 1|Nam Từ Liêm': { lat: 21.029, lng: 105.769 },
  'Mỹ Đình 2|Nam Từ Liêm': { lat: 21.034, lng: 105.765 },
  'Việt Hưng|Long Biên': { lat: 21.0575, lng: 105.901 },
  'Văn Quán|Hà Đông': { lat: 20.977, lng: 105.79 },
})

/** @param {{ ward?: string, district?: string } | null | undefined} location */
export function wardCentroid(location) {
  if (!location?.ward || !location?.district) return null
  return WARD_CENTROIDS[`${location.ward}|${location.district}`] ?? null
}

const illustrativeProvenance = (sourceKey) => ({
  source: ILLUSTRATIVE_SOURCE,
  sourceKey,
  sourceVersion: '2026.08',
  retrievedAt: '2026-08-20T08:30:00+07:00',
  illustrative: true,
})

const transactionResult = (id, value, contractDate, recordedOn) => ({
  id,
  transactionValue: { value, currency: 'VND' },
  contractDate,
  recordedOn,
  source: ILLUSTRATIVE_SOURCE,
  permittedForComparison: true,
})

// Ended Tin bán. Status names follow the listing vocabulary; none of these is an active listing
// turned into a sale. A transaction price exists only where a transaction result is attached.
export const ILLUSTRATIVE_MARKET_RECORDS = deepFreeze([
  {
    id: 'PLID-HN-00196',
    propertyId: 'NPID-HN-10453',
    title: 'Nhà phố Xuân La · Tây Hồ',
    propertyType: 'Nhà ở riêng lẻ',
    location: { ward: 'Xuân La', district: 'Tây Hồ', city: 'Hà Nội' },
    askingPrice: { value: 16_900_000_000, currency: 'VND' },
    area: { value: 65, unit: 'm²' },
    bedrooms: 4,
    status: 'Ngừng bán',
    listedOn: '2026-03-02',
    endedOn: '2026-06-14',
    provenance: illustrativeProvenance('HNRE-LST-00196'),
    transactionResult: null,
  },
  {
    id: 'PLID-HN-00191',
    propertyId: 'NPID-HN-10454',
    title: 'Nhà phố ngõ Nhật Chiêu · Tây Hồ',
    propertyType: 'Nhà ở riêng lẻ',
    location: { ward: 'Nhật Tân', district: 'Tây Hồ', city: 'Hà Nội' },
    askingPrice: { value: 21_500_000_000, currency: 'VND' },
    area: { value: 80, unit: 'm²' },
    bedrooms: 5,
    status: 'Hết hạn',
    listedOn: '2026-01-10',
    endedOn: '2026-07-10',
    provenance: illustrativeProvenance('HNRE-LST-00191'),
    transactionResult: null,
  },
  {
    id: 'PLID-HN-00182',
    propertyId: 'NPID-HN-10451',
    title: 'Nhà phố Phú Gia · Phú Thượng',
    propertyType: 'Nhà ở riêng lẻ',
    location: { ward: 'Phú Thượng', district: 'Tây Hồ', city: 'Hà Nội' },
    askingPrice: { value: 18_200_000_000, currency: 'VND' },
    area: { value: 70, unit: 'm²' },
    bedrooms: 4,
    status: 'Đã giao dịch',
    listedOn: '2026-02-05',
    endedOn: '2026-05-12',
    provenance: illustrativeProvenance('HNRE-LST-00182'),
    transactionResult: transactionResult('KQGD-HN-2026-0141', 17_600_000_000, '2026-05-12', '2026-05-22'),
  },
  {
    id: 'PLID-HN-00178',
    propertyId: 'NPID-HN-10452',
    title: 'Nhà phố ngõ Quảng Bá · Tây Hồ',
    propertyType: 'Nhà ở riêng lẻ',
    location: { ward: 'Quảng An', district: 'Tây Hồ', city: 'Hà Nội' },
    askingPrice: { value: 20_800_000_000, currency: 'VND' },
    area: { value: 75, unit: 'm²' },
    bedrooms: 4,
    status: 'Đã giao dịch',
    listedOn: '2025-12-01',
    endedOn: '2026-03-18',
    provenance: illustrativeProvenance('HNRE-LST-00178'),
    transactionResult: transactionResult('KQGD-HN-2026-0087', 19_900_000_000, '2026-03-18', '2026-03-27'),
  },
  {
    id: 'PLID-HN-00169',
    propertyId: 'NPID-HN-10455',
    title: 'Nhà phố Thụy Khuê · Tây Hồ',
    propertyType: 'Nhà ở riêng lẻ',
    location: { ward: 'Thụy Khuê', district: 'Tây Hồ', city: 'Hà Nội' },
    askingPrice: { value: 15_900_000_000, currency: 'VND' },
    area: { value: 62, unit: 'm²' },
    bedrooms: 4,
    status: 'Đã giao dịch',
    listedOn: '2025-09-08',
    endedOn: '2025-11-20',
    provenance: illustrativeProvenance('HNRE-LST-00169'),
    transactionResult: transactionResult('KQGD-HN-2025-0412', 15_200_000_000, '2025-11-20', '2025-12-01'),
  },
  {
    id: 'PLID-HN-00184',
    propertyId: 'NPID-HN-10456',
    title: 'Nhà phố Xuân Đỉnh · Bắc Từ Liêm',
    propertyType: 'Nhà ở riêng lẻ',
    location: { ward: 'Xuân Đỉnh', district: 'Bắc Từ Liêm', city: 'Hà Nội' },
    askingPrice: { value: 14_600_000_000, currency: 'VND' },
    area: { value: 68, unit: 'm²' },
    bedrooms: 4,
    status: 'Đã giao dịch',
    listedOn: '2026-01-15',
    endedOn: '2026-04-09',
    provenance: illustrativeProvenance('HNRE-LST-00184'),
    transactionResult: transactionResult('KQGD-HN-2026-0112', 14_100_000_000, '2026-04-09', '2026-04-17'),
  },
  {
    id: 'PLID-HN-00151',
    propertyId: 'NPID-HN-10457',
    title: 'Nhà phố Tứ Liên · Tây Hồ',
    propertyType: 'Nhà ở riêng lẻ',
    location: { ward: 'Tứ Liên', district: 'Tây Hồ', city: 'Hà Nội' },
    askingPrice: { value: 16_800_000_000, currency: 'VND' },
    area: { value: 74, unit: 'm²' },
    bedrooms: 5,
    status: 'Đã giao dịch',
    listedOn: '2024-12-20',
    endedOn: '2025-04-02',
    provenance: illustrativeProvenance('HNRE-LST-00151'),
    transactionResult: transactionResult('KQGD-HN-2025-0096', 16_200_000_000, '2025-04-02', '2025-04-11'),
  },
  {
    id: 'PLID-HN-00188',
    propertyId: 'NPID-HN-10458',
    title: 'Căn hộ phố Lê Đức Thọ · Nam Từ Liêm',
    propertyType: 'Căn hộ chung cư',
    location: { ward: 'Mỹ Đình 2', district: 'Nam Từ Liêm', city: 'Hà Nội' },
    askingPrice: { value: 6_600_000_000, currency: 'VND' },
    area: { value: 92, unit: 'm²' },
    bedrooms: 3,
    status: 'Đã giao dịch',
    listedOn: '2026-03-01',
    endedOn: '2026-05-30',
    provenance: illustrativeProvenance('HNRE-LST-00188'),
    transactionResult: transactionResult('KQGD-HN-2026-0163', 6_450_000_000, '2026-05-30', '2026-06-06'),
  },
])

/**
 * The comparison pool: the Tin bán the public projection currently exposes, plus ended
 * illustrative records. Pass the projection's listings so an unpublished Tin bán never appears.
 * @param {readonly any[]} publicListings
 */
export function buildMarketPool(publicListings = PUBLIC_LISTINGS) {
  const publicIds = new Set(publicListings.map(({ id }) => id))
  return [
    ...publicListings.map((listing) => ({ listedOn: null, endedOn: null, transactionResult: null, ...listing })),
    ...ILLUSTRATIVE_MARKET_RECORDS.filter(({ id }) => !publicIds.has(id)),
  ]
}
