// @ts-check
import { MARKET_DATA_AS_OF, wardCentroid } from './marketRecords.js'
import { PUBLIC_LISTINGS } from './v5Data.js'

// Báo cáo NCTT (nghiên cứu thị trường; Comparative Market Analysis) demo logic. Pure functions over a report object; the UI
// stores reports through cmaStore.js. The output is a reference analysis for an agent, not a
// valuation certificate, and the defaults below are demo configuration, not HNRE policy.

export const CMA_STEPS = Object.freeze([
  { id: 'tieu-chi', label: 'Tiêu chí' },
  { id: 'tin-so-sanh', label: 'Tin so sánh' },
  { id: 'tuy-chinh', label: 'Tùy chỉnh' },
  { id: 'xuat-ban', label: 'Xuất bản' },
])

export const COMPARABLE_STATUSES = Object.freeze(['Đang bán', 'Ngừng bán', 'Hết hạn', 'Đã giao dịch'])

export const CMA_THEMES = Object.freeze([
  { id: 'registry', label: 'Xanh HNRE', hint: 'Mặc định HNRE · tương đương Modern Slate' },
  { id: 'paper', label: 'Giấy trắng', hint: 'Tương đương Clean White' },
  { id: 'sand', label: 'Cát lưu trữ', hint: 'Tương đương Warm Sand' },
])

export const CMA_COVERS = Object.freeze([
  { id: 'photo', label: 'Ảnh Bất động sản' },
  { id: 'map', label: 'Sơ đồ vị trí' },
  { id: 'plain', label: 'Nền màu' },
])

export const CMA_FONTS = Object.freeze([
  { id: 'display', label: 'Be Vietnam Pro' },
  { id: 'interface', label: 'IBM Plex Sans' },
])

const TEMPLATE_NOTE = 'Nội dung soạn sẵn, cần Môi giới chỉnh sửa trước khi gửi.'

export const CMA_PAGE_DEFS = Object.freeze({
  cover: { title: 'Trang bìa', editable: true, defaultContent: 'Báo cáo nghiên cứu thị trường' },
  map: { title: 'Bản đồ các bất động sản so sánh' },
  summary: { title: 'Tổng hợp bất động sản so sánh' },
  listings: { title: 'Danh sách Tin bán/bản ghi so sánh' },
  subject: { title: 'Chi tiết bất động sản' },
  adjustments: { title: 'Các điều chỉnh' },
  statistics: { title: 'Thống kê so sánh' },
  'suggested-price': { title: 'Giá chào bán đề xuất' },
  'cover-letter': { title: 'Thư giới thiệu', editable: true, defaultContent: `Kính gửi Quý khách,\n\nCảm ơn Quý khách đã tin tưởng. Báo cáo này tổng hợp các Tin bán và kết quả giao dịch tương đồng để làm cơ sở thảo luận giá chào bán.\n\n${TEMPLATE_NOTE}` },
  'agent-profile': { title: 'Hồ sơ môi giới', editable: true, defaultContent: `Kinh nghiệm, khu vực hoạt động và cách làm việc của Môi giới.\n\n${TEMPLATE_NOTE}` },
  'recent-sales': { title: 'Các giao dịch gần đây', editable: true, defaultContent: `HNRE chưa có dữ liệu giao dịch của Môi giới để tự tổng hợp. Môi giới có thể liệt kê giao dịch đã được khách hàng đồng ý công bố.\n\n${TEMPLATE_NOTE}` },
  company: { title: 'Giới thiệu công ty/sàn', editable: true, defaultContent: `Giới thiệu sàn môi giới, phạm vi dịch vụ và cam kết với khách hàng.\n\n${TEMPLATE_NOTE}` },
  'online-valuation': { title: 'Phân tích định giá trực tuyến' },
  'net-sheet': { title: 'Bảng ước tính số tiền người bán nhận ròng', editable: true, defaultContent: 'Môi giới ghi các khoản đã trao đổi với Người bán (nếu có).' },
  'time-to-sell': { title: 'Thời gian bán' },
  'marketing-plan': { title: 'Kế hoạch tiếp thị', editable: true, defaultContent: `1. Chụp ảnh và chuẩn hóa thông tin Tin bán.\n2. Phát hành Tin bán lên kênh đã được Người bán đồng ý.\n3. Tổ chức lịch xem và tổng hợp phản hồi hằng tuần.\n\n${TEMPLATE_NOTE}` },
  'closing-prep': { title: 'Chuẩn bị hoàn tất giao dịch', editable: true, defaultContent: `Danh mục giấy tờ và các bước cần chuẩn bị trước khi công chứng.\n\n${TEMPLATE_NOTE}` },
  testimonials: { title: 'Nhận xét khách hàng', editable: true, defaultContent: `Nhận xét của khách hàng đã đồng ý cho trích dẫn.\n\n${TEMPLATE_NOTE}` },
})

export const DEFAULT_PAGE_KEYS = Object.freeze(['cover', 'map', 'summary', 'listings', 'subject', 'adjustments', 'statistics', 'suggested-price'])

export const PAGE_LIBRARY = Object.freeze([
  { id: 'agent', label: 'Môi giới', keys: ['cover-letter', 'agent-profile', 'recent-sales', 'company'] },
  { id: 'analysis', label: 'Phân tích', keys: ['online-valuation', 'net-sheet', 'time-to-sell'] },
  { id: 'closing', label: 'Hoàn tất', keys: ['marketing-plan', 'closing-prep', 'testimonials'] },
])

const DEFAULT_CRITERIA = Object.freeze({
  mode: 'quick',
  listingIdsText: '',
  desiredCount: 6,
  radiusKm: 5,
  lookbackMonths: 12,
  propertyType: 'same',
  minArea: '',
  maxArea: '',
  minPrice: '',
  maxPrice: '',
  minBedrooms: '',
  statuses: [...COMPARABLE_STATUSES],
})

const PLID_PATTERN = /^PLID-HN-\d{5}$/

// ---------- formatting ----------

/** @param {number | null | undefined} value */
export function formatVnd(value) {
  if (!Number.isFinite(value)) return 'Chưa có dữ liệu'
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value))
}

/** Short form for map labels, such as "17,6 tỷ". @param {number} value */
export function formatVndShort(value) {
  if (!Number.isFinite(value)) return '—'
  if (Math.abs(value) >= 1_000_000_000) return `${(value / 1_000_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`
  return `${Math.round(value / 1_000_000).toLocaleString('vi-VN')} triệu`
}

/** @param {number | null | undefined} value */
export function formatKm(value) {
  if (!Number.isFinite(value)) return 'Chưa xác định'
  return `${Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} km`
}

/** @param {string | null | undefined} value */
export function formatDate(value) {
  if (!value) return 'Chưa có dữ liệu'
  const date = new Date(value.length === 10 ? `${value}T00:00:00+07:00` : value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(date)
}

/** @param {string | null | undefined} value */
export function formatDateTime(value) {
  if (!value) return 'Chưa có dữ liệu'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(date)
}

/** @param {{ ward?: string, district?: string, city?: string } | null | undefined} location */
export function formatLocation(location) {
  return [location?.ward, location?.district, location?.city].filter(Boolean).join(', ')
}

// ---------- geometry ----------

/** Ward-to-ward great-circle distance in km, or null when either ward has no centroid. */
export function distanceKm(fromLocation, toLocation) {
  const a = wardCentroid(fromLocation)
  const b = wardCentroid(toLocation)
  if (!a || !b) return null
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

// ---------- subject and comparables ----------

/**
 * Resolves the subject from the property record, the Tin bán the agent can see for it (if any),
 * and an area the agent typed when no record provides one.
 */
export function resolveSubject({ property, listing = null, manualArea = null }) {
  const recordArea = listing?.area?.value ? { value: listing.area.value, unit: listing.area.unit ?? 'm²' } : null
  const manual = Number(manualArea) > 0 ? { value: Number(manualArea), unit: 'm²' } : null
  return {
    propertyId: property.id,
    listingId: listing?.id ?? null,
    title: property.label ?? property.title ?? listing?.title,
    propertyType: property.type ?? property.propertyType ?? listing?.propertyType ?? null,
    location: property.location ?? listing?.location ?? null,
    askingPrice: listing?.askingPrice?.value ?? null,
    listingStatus: listing?.status ?? null,
    bedrooms: listing?.bedrooms ?? null,
    certificateStatus: property.certificateStatus ?? null,
    area: recordArea ?? manual,
    areaSource: recordArea ? 'record' : manual ? 'manual' : null,
  }
}

/** The price a comparable is compared on: the transaction value when a usable result exists. */
export function comparisonPrice(record) {
  const result = record.transactionResult
  if (result?.permittedForComparison && Number.isFinite(result.transactionValue?.value)) {
    return { value: result.transactionValue.value, type: 'transaction', label: 'Giá giao dịch' }
  }
  if (Number.isFinite(record.askingPrice?.value)) {
    return { value: record.askingPrice.value, type: 'asking', label: record.status === 'Đang bán' ? 'Giá chào' : 'Giá chào cuối' }
  }
  return { value: null, type: 'missing', label: 'Chưa có giá' }
}

function eventDate(record) {
  return record.transactionResult?.contractDate ?? record.endedOn ?? null
}

function monthsBefore(isoDate, months) {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() - months)
  return date.toISOString().slice(0, 10)
}

/** Splits PLID input on commas, whitespace, semicolons, or new lines. */
export function parseListingIds(text) {
  return String(text ?? '').split(/[\s,;]+/).map((token) => token.trim().toUpperCase()).filter(Boolean)
}

/**
 * Exact search by PLID. Returns found ids in input order and one issue per rejected token.
 * @returns {{ ids: string[], issues: { id: string, reason: string }[], error: string | null }}
 */
export function findExactComparables(text, pool, subject) {
  const tokens = parseListingIds(text)
  if (!tokens.length) return { ids: [], issues: [], error: 'Nhập ít nhất một Mã rao bán, ví dụ PLID-HN-00182.' }
  const seen = new Set()
  const ids = []
  const issues = []
  for (const token of tokens) {
    if (seen.has(token)) { issues.push({ id: token, reason: 'Mã bị trùng, chỉ lấy một lần.' }); continue }
    seen.add(token)
    if (!PLID_PATTERN.test(token)) { issues.push({ id: token, reason: 'Không đúng định dạng PLID-HN-00000.' }); continue }
    const record = pool.find(({ id }) => id === token)
    // Checked before availability: the subject's own PLID may exist before it is published.
    const subjectListing = token === subject.listingId
      || PUBLIC_LISTINGS.some(({ id, propertyId }) => id === token && propertyId === subject.propertyId)
    if (subjectListing || record?.propertyId === subject.propertyId) {
      issues.push({ id: token, reason: 'Đây là Bất động sản chủ thể, không dùng làm tin so sánh.' })
      continue
    }
    if (!record) { issues.push({ id: token, reason: 'Không tìm thấy Tin bán với mã này trong dữ liệu được phép tra cứu.' }); continue }
    ids.push(record.id)
  }
  return { ids, issues, error: ids.length ? null : 'Không có Mã rao bán hợp lệ để so sánh.' }
}

function numberOrNull(value) {
  if (value === '' || value === null || value === undefined) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Proximity search around the subject. Active Tin bán always qualify on date; ended records and
 * transaction results qualify when their end or contract date falls inside the lookback window.
 * Keeps the nearest `desiredCount` matches.
 */
export function quickSearchComparables(criteria, pool, subject, asOf = MARKET_DATA_AS_OF) {
  const radius = numberOrNull(criteria.radiusKm)
  const desired = numberOrNull(criteria.desiredCount)
  const lookback = numberOrNull(criteria.lookbackMonths)
  if (!wardCentroid(subject.location)) {
    return { ids: [], matched: 0, error: 'Bất động sản chủ thể chưa có vị trí cấp phường nên không tìm theo bán kính được. Hãy nhập Mã rao bán cụ thể.', notice: null }
  }
  if (!(radius > 0) || !(desired > 0) || !(lookback >= 0)) {
    return { ids: [], matched: 0, error: 'Nhập số lượng, bán kính và khoảng thời gian lớn hơn 0.', notice: null }
  }
  if (!criteria.statuses?.length) {
    return { ids: [], matched: 0, error: 'Chọn ít nhất một trạng thái Tin bán.', notice: null }
  }
  const since = monthsBefore(asOf, lookback)
  const type = criteria.propertyType === 'same' ? subject.propertyType : criteria.propertyType === 'all' ? null : criteria.propertyType
  const minArea = numberOrNull(criteria.minArea)
  const maxArea = numberOrNull(criteria.maxArea)
  const minPrice = numberOrNull(criteria.minPrice)
  const maxPrice = numberOrNull(criteria.maxPrice)
  const minBedrooms = numberOrNull(criteria.minBedrooms)

  const matches = pool
    .filter((record) => record.propertyId !== subject.propertyId && record.id !== subject.listingId)
    .filter((record) => criteria.statuses.includes(record.status))
    .filter((record) => !type || record.propertyType === type)
    .filter((record) => record.status === 'Đang bán' || (eventDate(record) ?? '') >= since)
    .filter((record) => {
      const area = record.area?.value
      if (minArea !== null && !(area >= minArea)) return false
      if (maxArea !== null && !(area <= maxArea)) return false
      return true
    })
    .filter((record) => {
      const price = comparisonPrice(record).value
      if (minPrice !== null && !(price >= minPrice * 1_000_000_000)) return false
      if (maxPrice !== null && !(price <= maxPrice * 1_000_000_000)) return false
      return true
    })
    .filter((record) => minBedrooms === null || record.bedrooms >= minBedrooms)
    .map((record) => ({ record, distance: distanceKm(subject.location, record.location) }))
    .filter(({ distance }) => distance !== null && distance <= radius)
    .sort((a, b) => a.distance - b.distance)

  const ids = matches.slice(0, desired).map(({ record }) => record.id)
  if (!ids.length) {
    return { ids, matched: 0, error: 'Không có kết quả phù hợp. Hãy mở rộng bán kính, khoảng thời gian hoặc bớt tiêu chí.', notice: null }
  }
  const notice = matches.length < desired
    ? `Chỉ tìm thấy ${matches.length}/${desired} kết quả. Có thể mở rộng bán kính hoặc khoảng thời gian.`
    : matches.length > desired
      ? `Có ${matches.length} kết quả phù hợp; đã lấy ${desired} kết quả gần nhất.`
      : null
  return { ids, matched: matches.length, error: null, notice }
}

/** A comparable row: the source record plus this report's inclusion, notes, and adjustments. */
export function buildComparable(record, subject, report) {
  const price = comparisonPrice(record)
  const adjustments = report.adjustments?.[record.id] ?? []
  const adjustmentTotal = adjustments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  return {
    id: record.id,
    propertyId: record.propertyId,
    title: record.title,
    propertyType: record.propertyType,
    location: record.location,
    area: record.area ?? null,
    bedrooms: record.bedrooms ?? null,
    status: record.status,
    listedOn: record.listedOn ?? null,
    endedOn: record.endedOn ?? null,
    askingPrice: record.askingPrice?.value ?? null,
    transactionResult: record.transactionResult ?? null,
    price,
    distanceKm: distanceKm(subject.location, record.location),
    source: record.provenance?.source ?? 'Chưa rõ nguồn',
    sourceKey: record.provenance?.sourceKey ?? null,
    illustrative: Boolean(record.provenance?.illustrative),
    included: report.included?.[record.id] !== false,
    note: report.notes?.[record.id] ?? '',
    adjustments,
    adjustmentTotal,
    adjustedPrice: Number.isFinite(price.value) ? price.value + adjustmentTotal : null,
  }
}

export const SORT_OPTIONS = Object.freeze([
  { id: 'distance', label: 'Khoảng cách gần nhất' },
  { id: 'price-asc', label: 'Giá sau điều chỉnh tăng dần' },
  { id: 'price-desc', label: 'Giá sau điều chỉnh giảm dần' },
  { id: 'area-desc', label: 'Diện tích lớn nhất' },
  { id: 'status', label: 'Trạng thái' },
])

export function sortComparables(comps, sortId) {
  const byNull = (value, fallback) => (Number.isFinite(value) ? value : fallback)
  const sorted = [...comps]
  if (sortId === 'price-asc') sorted.sort((a, b) => byNull(a.adjustedPrice, Infinity) - byNull(b.adjustedPrice, Infinity))
  else if (sortId === 'price-desc') sorted.sort((a, b) => byNull(b.adjustedPrice, -Infinity) - byNull(a.adjustedPrice, -Infinity))
  else if (sortId === 'area-desc') sorted.sort((a, b) => byNull(b.area?.value, -Infinity) - byNull(a.area?.value, -Infinity))
  else if (sortId === 'status') sorted.sort((a, b) => COMPARABLE_STATUSES.indexOf(a.status) - COMPARABLE_STATUSES.indexOf(b.status))
  else sorted.sort((a, b) => byNull(a.distanceKm, Infinity) - byNull(b.distanceKm, Infinity))
  return sorted
}

// ---------- statistics ----------

/** Linear-interpolated percentile of a sorted array. */
function percentile(sorted, p) {
  if (!sorted.length) return null
  const index = (sorted.length - 1) * p
  const lower = Math.floor(index)
  const upper = Math.ceil(index)
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower)
}

function describe(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b)
  if (!sorted.length) return { count: 0, low: null, median: null, average: null, high: null }
  return {
    count: sorted.length,
    low: sorted[0],
    median: percentile(sorted, 0.5),
    average: sorted.reduce((sum, value) => sum + value, 0) / sorted.length,
    high: sorted[sorted.length - 1],
  }
}

/** Unit price applies only to comparables of the subject's type with a recorded area. */
export function unitPriceEligible(comp, subject) {
  return comp.propertyType === subject.propertyType && comp.area?.value > 0 && Number.isFinite(comp.adjustedPrice)
}

/**
 * Statistics in two scopes: `found` covers every search result, `selected` only the comparables
 * included in the report, on adjusted prices.
 */
export function summarizeComparables(comps, subject) {
  const statusCounts = Object.fromEntries(COMPARABLE_STATUSES.map((status) => [status, 0]))
  for (const comp of comps) statusCounts[comp.status] = (statusCounts[comp.status] ?? 0) + 1
  const selected = comps.filter(({ included }) => included)
  const eligible = selected.filter((comp) => unitPriceEligible(comp, subject))
  return {
    found: { total: comps.length, statusCounts },
    selected: {
      total: selected.length,
      excluded: comps.length - selected.length,
      transactionCount: selected.filter(({ price }) => price.type === 'transaction').length,
      askingCount: selected.filter(({ price }) => price.type === 'asking').length,
      missingPriceCount: selected.filter(({ price }) => price.type === 'missing').length,
      prices: describe(selected.map(({ adjustedPrice }) => adjustedPrice)),
      originalPrices: describe(selected.map(({ price }) => price.value)),
      unitPrices: describe(eligible.map((comp) => comp.adjustedPrice / comp.area.value)),
      unitPriceExcluded: selected.length - eligible.length,
      adjustedComparables: selected.filter(({ adjustments }) => adjustments.length).length,
      adjustmentLines: selected.reduce((sum, { adjustments }) => sum + adjustments.length, 0),
    },
  }
}

function roundTo10Million(value) {
  return Math.round(value / 10_000_000) * 10_000_000
}

/**
 * Computed range: the 25th–75th percentile of adjusted ₫/m² among eligible selected comparables,
 * times the subject's area, rounded to 10 million VND.
 */
export function computeSuggestedRange(comps, subject) {
  if (!(subject.area?.value > 0)) {
    return { low: null, high: null, basisCount: 0, reason: 'Chưa có diện tích của Bất động sản chủ thể.' }
  }
  const unitPrices = comps
    .filter((comp) => comp.included && unitPriceEligible(comp, subject))
    .map((comp) => comp.adjustedPrice / comp.area.value)
    .sort((a, b) => a - b)
  if (!unitPrices.length) {
    return { low: null, high: null, basisCount: 0, reason: `Chưa có tin được chọn cùng loại hình (${subject.propertyType}) có giá và diện tích.` }
  }
  return {
    low: roundTo10Million(percentile(unitPrices, 0.25) * subject.area.value),
    high: roundTo10Million(percentile(unitPrices, 0.75) * subject.area.value),
    lowUnit: percentile(unitPrices, 0.25),
    highUnit: percentile(unitPrices, 0.75),
    basisCount: unitPrices.length,
    reason: null,
  }
}

export const RANGE_METHOD = 'Lấy đơn giá/m² sau điều chỉnh của các tin được chọn cùng loại hình, chọn khoảng từ phân vị 25% đến 75%, nhân với diện tích của Bất động sản chủ thể và làm tròn đến 10 triệu đồng.'

/** The range shown in the report: the agent's own figures when set, otherwise the computed one. */
export function finalRange(report, computed) {
  const custom = report.range?.mode === 'custom'
  return {
    low: custom ? report.range.low : computed.low,
    high: custom ? report.range.high : computed.high,
    mode: custom ? 'custom' : 'computed',
    comment: report.range?.comment ?? '',
    confirmedAt: report.range?.confirmedAt ?? null,
  }
}

/** Days on market for ended records that carry both dates. */
export function timeToSell(comps) {
  const rows = comps
    .filter((comp) => comp.included && comp.listedOn && (comp.transactionResult?.contractDate ?? comp.endedOn))
    .map((comp) => {
      const end = comp.transactionResult?.contractDate ?? comp.endedOn
      const days = Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${comp.listedOn}T00:00:00Z`)) / 86_400_000)
      return { id: comp.id, title: comp.title, status: comp.status, days }
    })
  return { rows, days: describe(rows.filter(({ status }) => status === 'Đã giao dịch').map(({ days }) => days)) }
}

// ---------- report lifecycle ----------

export const reportTitle = (subject) => `Báo cáo NCTT · ${subject.title}`


export function createReport({ id, subject = null, reportFor = '', now = new Date().toISOString() }) {
  return {
    id,
    createdAt: now,
    updatedAt: now,
    subjectPropertyId: subject?.propertyId ?? null,
    subjectTitle: subject?.title ?? null,
    manualArea: '',
    reportFor,
    title: subject ? reportTitle(subject) : 'Báo cáo NCTT',
    criteria: { ...DEFAULT_CRITERIA, statuses: [...DEFAULT_CRITERIA.statuses] },
    resultIds: [],
    searchSummary: null,
    included: {},
    notes: {},
    adjustments: {},
    sort: 'distance',
    range: { mode: 'computed', low: null, high: null, comment: '', confirmedAt: null },
    design: { theme: 'registry', cover: 'photo', font: 'display' },
    pages: DEFAULT_PAGE_KEYS.map((key) => ({ key, content: null })),
    versions: [],
  }
}

// Pages whose content grows with the comparable count continue on extra sheets, so the
// preview, Live, and printed PDF share one pagination.
const CHUNK_SIZES = { summary: 10, listings: 3, adjustments: 4 }

/** @param {{ pages: any[], comps: any[] }} snapshot */
export function layoutPages(snapshot) {
  return snapshot.pages.flatMap((page, logicalIndex) => {
    const size = CHUNK_SIZES[page.key]
    if (!size || snapshot.comps.length <= size) return [{ ...page, logicalIndex }]
    const sheets = []
    for (let offset = 0; offset < snapshot.comps.length; offset += size) {
      sheets.push({ ...page, logicalIndex, offset, items: snapshot.comps.slice(offset, offset + size), continued: offset > 0 })
    }
    return sheets
  })
}

export function pageContent(page) {
  return page.content ?? CMA_PAGE_DEFS[page.key]?.defaultContent ?? ''
}

/** Library entries not yet in the report: the ten optional pages plus removed default pages. */
export function availablePages(pages) {
  const used = new Set(pages.map(({ key }) => key))
  const groups = PAGE_LIBRARY.map((group) => ({ ...group, keys: group.keys.filter((key) => !used.has(key)) }))
  const removedDefaults = DEFAULT_PAGE_KEYS.filter((key) => !used.has(key))
  return removedDefaults.length ? [{ id: 'core', label: 'Trang phân tích NCTT', keys: removedDefaults }, ...groups] : groups
}

export function reportStatus(report) {
  const latest = report.versions.at(-1)
  if (!latest) return { label: 'Bản nháp', tone: 'warning' }
  if (report.updatedAt > latest.publishedAt) return { label: `Có thay đổi sau bản v${latest.version}`, tone: 'warning' }
  return { label: `Đã xuất bản v${latest.version}`, tone: 'success' }
}

/**
 * Freezes what the client sees. Holds shareable listing fields and agent work only: no seller,
 * buyer, loan, or other party data from the source dossier.
 */
export function buildSnapshot({ report, subject, comps, agent, version, publishedAt }) {
  const selected = comps.filter(({ included }) => included)
  const computed = computeSuggestedRange(comps, subject)
  return {
    reportId: report.id,
    version,
    publishedAt,
    dataAsOf: MARKET_DATA_AS_OF,
    title: report.title,
    reportFor: report.reportFor,
    agent,
    subject: {
      propertyId: subject.propertyId,
      listingId: subject.listingId,
      title: subject.title,
      propertyType: subject.propertyType,
      location: subject.location,
      area: subject.area,
      areaSource: subject.areaSource,
      bedrooms: subject.bedrooms,
      askingPrice: subject.askingPrice,
      listingStatus: subject.listingStatus,
      certificateStatus: subject.certificateStatus,
    },
    found: summarizeComparables(comps, subject).found,
    stats: summarizeComparables(selected, subject).selected,
    comps: selected.map((comp) => ({ ...comp, transactionResult: comp.transactionResult ? { ...comp.transactionResult } : null })),
    range: { computed, final: finalRange(report, computed), method: RANGE_METHOD },
    timeToSell: timeToSell(selected),
    design: { ...report.design },
    pages: report.pages.map((page) => ({ key: page.key, title: CMA_PAGE_DEFS[page.key].title, content: pageContent(page), isTemplate: page.content === null && Boolean(CMA_PAGE_DEFS[page.key].editable) })),
  }
}

export function publishReport(report, context, now = new Date().toISOString()) {
  const version = report.versions.length + 1
  const snapshot = buildSnapshot({ ...context, report, version, publishedAt: now })
  return { ...report, updatedAt: now, versions: [...report.versions, { version, publishedAt: now, snapshot, liveViews: 0 }] }
}
