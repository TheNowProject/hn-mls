// @ts-check

import { LISTING_SHARING_GROUPS, PUBLIC_LISTINGS, REGISTRABLE_PROPERTIES } from './v5Data.js'
import { V5_CASES } from './v5Cases.js'

// Personal data behind “Tổng quan của tôi” for Người mua and Người bán accounts: buyer needs,
// saved and compared Tin bán, viewing appointments, and the Người bán's listing correction
// requests. It is kept beside the V5 journey state, never inside it: nothing here changes a
// Property, Listing, Representation or Transaction. Listings, properties and transactions are
// always read from the journey projections passed in.

export const DASHBOARD_STORAGE_KEY = 'hnre:personal-dashboard:2026-12:v1'
export const COMPARE_LIMIT = 4
export const PROPERTY_TYPES = Object.freeze(['Căn hộ chung cư', 'Nhà ở riêng lẻ'])
export const APPOINTMENT_STATUSES = Object.freeze({
  requested: 'Đề nghị',
  confirmed: 'Đã xác nhận',
  declined: 'Đã từ chối',
  cancelled: 'Đã hủy',
})
export const CORRECTION_PENDING = 'Chờ Sàn xử lý'

const BILLION = 1_000_000_000

// Asking-price buckets for the buyer distribution chart, in VND. `max` is exclusive.
export const PRICE_BUCKETS = Object.freeze([
  { id: 'duoi-7', label: 'Dưới 7 tỷ', min: 0, max: 7 * BILLION },
  { id: '7-10', label: '7–10 tỷ', min: 7 * BILLION, max: 10 * BILLION },
  { id: '10-15', label: '10–15 tỷ', min: 10 * BILLION, max: 15 * BILLION },
  { id: '15-20', label: '15–20 tỷ', min: 15 * BILLION, max: 20 * BILLION },
  { id: 'tu-20', label: 'Từ 20 tỷ', min: 20 * BILLION, max: Number.POSITIVE_INFINITY },
].map((bucket) => Object.freeze(bucket)))

/** Every district a demo Property or Tin bán is in, for the needs form. */
export const KNOWN_DISTRICTS = Object.freeze([...new Set([
  ...PUBLIC_LISTINGS.map(({ location }) => location.district),
  ...REGISTRABLE_PROPERTIES.map(({ location }) => location.district),
])].sort((left, right) => left.localeCompare(right, 'vi')))

/** @returns {{ version: 1, accounts: Record<string, any>, appointments: any[], correctionRequests: any[] }} */
export function emptyDashboardStore() {
  return { version: 1, accounts: {}, appointments: [], correctionRequests: [] }
}

/**
 * Restores the store. A malformed value is reported as `error` so the page can say the saved
 * personal data could not be read instead of silently showing an empty account.
 * @param {string | null} raw
 */
export function restoreDashboardStore(raw) {
  if (!raw) return { store: emptyDashboardStore(), error: null }
  try {
    const value = JSON.parse(raw)
    if (value?.version !== 1
      || !value.accounts || typeof value.accounts !== 'object'
      || !Array.isArray(value.appointments)
      || !Array.isArray(value.correctionRequests)) throw new Error('shape')
    return { store: value, error: null }
  } catch {
    return { store: emptyDashboardStore(), error: 'Không đọc được dữ liệu cá nhân đã lưu trên trình duyệt; trang đang dùng dữ liệu trống.' }
  }
}

export function accountData(store, username) {
  const stored = store.accounts[username] ?? {}
  return {
    needs: stored.needs ?? null,
    saved: stored.saved ?? [],
    compare: stored.compare ?? [],
    seenMatches: stored.seenMatches ?? [],
    selectedPropertyId: stored.selectedPropertyId ?? null,
  }
}

function withAccount(store, username, patch) {
  return { ...store, accounts: { ...store.accounts, [username]: { ...accountData(store, username), ...patch } } }
}

/**
 * Saves the buyer's needs. Districts and types must come from the known lists; budget bounds are
 * whole VND, optional, and min ≤ max. Returns the same store when the needs are invalid.
 */
export function setNeeds(store, username, needs) {
  const districts = [...new Set(needs?.districts ?? [])]
  const types = [...new Set(needs?.types ?? [])]
  const min = needs?.budgetMin ?? null
  const max = needs?.budgetMax ?? null
  const validBound = (value) => value === null || (Number.isSafeInteger(value) && value > 0)
  if (!districts.every((district) => KNOWN_DISTRICTS.includes(district))
    || !types.every((type) => PROPERTY_TYPES.includes(type))
    || !validBound(min) || !validBound(max)
    || (min !== null && max !== null && min > max)
    || (!districts.length && !types.length && min === null && max === null)) return store
  return withAccount(store, username, { needs: { districts, types, budgetMin: min, budgetMax: max } })
}

/** Saves or unsaves one Tin bán, keeping the price and status seen when it was saved. */
export function toggleSaved(store, username, listing, now) {
  const { saved } = accountData(store, username)
  if (saved.some(({ listingId }) => listingId === listing.id)) {
    return withAccount(store, username, { saved: saved.filter(({ listingId }) => listingId !== listing.id) })
  }
  return withAccount(store, username, {
    saved: [...saved, {
      listingId: listing.id,
      title: listing.title,
      askingPrice: listing.askingPrice?.value ?? null,
      status: listing.status ?? null,
      savedAt: now,
    }],
  })
}

/** Adds or removes a Tin bán from the comparison; refuses a fifth one. */
export function toggleCompare(store, username, listingId) {
  const { compare } = accountData(store, username)
  if (compare.includes(listingId)) return withAccount(store, username, { compare: compare.filter((id) => id !== listingId) })
  if (compare.length >= COMPARE_LIMIT) return store
  return withAccount(store, username, { compare: [...compare, listingId] })
}

export function markMatchesSeen(store, username, listingIds) {
  const { seenMatches } = accountData(store, username)
  const next = [...new Set([...seenMatches, ...listingIds])]
  return next.length === seenMatches.length ? store : withAccount(store, username, { seenMatches: next })
}

export function selectProperty(store, username, propertyId) {
  return withAccount(store, username, { selectedPropertyId: propertyId })
}

function nextId(prefix, items) {
  return `${prefix}-${String(items.length + 1).padStart(4, '0')}`
}

const isOpenAppointment = ({ status }) => status === APPOINTMENT_STATUSES.requested || status === APPOINTMENT_STATUSES.confirmed

/**
 * A Người mua proposes a viewing for a public Tin bán. One open request per buyer and Tin bán;
 * the time must be in the future.
 */
export function requestViewing(store, { username, buyerName, listing, scheduledAt, note = '', now }) {
  if (!listing?.id || !scheduledAt || Number.isNaN(Date.parse(scheduledAt)) || Date.parse(scheduledAt) <= Date.parse(now)) return store
  if (store.appointments.some((item) => item.buyer === username && item.listingId === listing.id && isOpenAppointment(item))) return store
  return {
    ...store,
    appointments: [...store.appointments, {
      id: nextId('LX-HN', store.appointments),
      listingId: listing.id,
      propertyId: listing.propertyId,
      title: listing.title,
      buyer: username,
      buyerName,
      scheduledAt,
      note: String(note).trim().slice(0, 200),
      status: APPOINTMENT_STATUSES.requested,
      requestedAt: now,
      history: [{ status: APPOINTMENT_STATUSES.requested, by: 'buyer', at: now }],
    }],
  }
}

function updateAppointment(store, id, guard, status, by, now) {
  const target = store.appointments.find((item) => item.id === id)
  if (!target || !guard(target)) return store
  return {
    ...store,
    appointments: store.appointments.map((item) => (item.id !== id ? item : {
      ...item,
      status,
      history: [...item.history, { status, by, at: now }],
    })),
  }
}

/** The requesting Người mua cancels an open viewing. */
export function cancelViewing(store, { id, username, now }) {
  return updateAppointment(store, id, (item) => item.buyer === username && isOpenAppointment(item), APPOINTMENT_STATUSES.cancelled, 'buyer', now)
}

/** The Người bán answers a requested viewing on one of their own published Tin bán. */
export function respondViewing(store, { id, decision, sellerListingIds, now }) {
  const status = decision === 'confirm' ? APPOINTMENT_STATUSES.confirmed : decision === 'decline' ? APPOINTMENT_STATUSES.declined : null
  if (!status) return store
  return updateAppointment(store, id, (item) => item.status === APPOINTMENT_STATUSES.requested && sellerListingIds.includes(item.listingId), status, 'seller', now)
}

/**
 * The Người bán asks the Sàn to change the asking price of their own Tin bán. Same rules as the
 * marketplace correction flow: a different positive price, a 3–160 character reason, and one open
 * request per Tin bán. The Tin bán itself is never changed here.
 */
export function requestListingCorrection(store, { username, listing, proposedValue, reason, now }) {
  const text = String(reason ?? '').trim()
  if (!listing?.id
    || !Number.isSafeInteger(proposedValue) || proposedValue <= 0
    || proposedValue === listing.askingPrice?.value
    || text.length < 3 || text.length > 160
    || store.correctionRequests.some((item) => item.listingId === listing.id && item.status === CORRECTION_PENDING)) return store
  return {
    ...store,
    correctionRequests: [...store.correctionRequests, {
      id: nextId('SCR-HN', store.correctionRequests),
      listingId: listing.id,
      propertyId: listing.propertyId,
      field: 'askingPrice',
      currentValue: listing.askingPrice?.value ?? null,
      proposedValue,
      reason: text,
      status: CORRECTION_PENDING,
      requestedBy: username,
      requestedAt: now,
      resolvedAt: null,
    }],
  }
}

// ---------- selectors ----------

/** Whether a public Tin bán fits the needs; an empty criterion accepts everything. */
export function matchesNeeds(listing, needs) {
  if (!needs) return false
  const price = listing.askingPrice?.value
  return (!needs.districts.length || needs.districts.includes(listing.location?.district))
    && (!needs.types.length || needs.types.includes(listing.propertyType))
    && (needs.budgetMin === null || (Number.isFinite(price) && price >= needs.budgetMin))
    && (needs.budgetMax === null || (Number.isFinite(price) && price <= needs.budgetMax))
}

/** Only Tin bán that are on offer with a PLID and an asking price count as buyer inventory. */
export function buyerInventory(publicListings) {
  return publicListings.filter((listing) => listing.id && listing.status === 'Đang bán' && Number.isFinite(listing.askingPrice?.value))
}

export function priceBucketFor(value) {
  return PRICE_BUCKETS.find(({ min, max }) => value >= min && value < max) ?? null
}

/** Asking-price distribution of the given Tin bán; `inBudget` marks buckets overlapping the budget. */
export function priceDistribution(listings, needs) {
  return PRICE_BUCKETS.map((bucket) => ({
    ...bucket,
    count: listings.filter(({ askingPrice }) => askingPrice.value >= bucket.min && askingPrice.value < bucket.max).length,
    inBudget: Boolean(needs && (needs.budgetMin !== null || needs.budgetMax !== null)
      && (needs.budgetMax === null || bucket.min <= needs.budgetMax)
      && (needs.budgetMin === null || bucket.max > needs.budgetMin)),
  }))
}

/** Current supply per district, largest first. */
export function supplyByDistrict(listings) {
  const counts = new Map()
  for (const { location } of listings) counts.set(location.district, (counts.get(location.district) ?? 0) + 1)
  return [...counts].map(([district, count]) => ({ district, count }))
    .sort((left, right) => right.count - left.count || left.district.localeCompare(right.district, 'vi'))
}

/** Unseen matches: Tin bán fitting the needs that the account has not opened in the matching list. */
export function newMatches(listings, data) {
  const seen = new Set(data.seenMatches)
  return listings.filter((listing) => matchesNeeds(listing, data.needs) && !seen.has(listing.id))
}

export function isUpcoming(appointment, now) {
  return isOpenAppointment(appointment) && Date.parse(appointment.scheduledAt) >= Date.parse(now)
}

const PROCESSING_SOURCE_LABELS = Object.freeze({ tax: 'Cơ quan Thuế', landRegistry: 'VPĐKĐĐ' })

/**
 * Progress of one transaction from its own case: the received Thuế/VPĐKĐĐ events and that case's
 * milestone plan, so each case follows its own processing route.
 */
export function transactionProgress(caseId, projection) {
  const plan = V5_CASES.find((item) => item.caseId === caseId)?.milestones ?? []
  const events = projection.processing?.externalEvents ?? []
  const next = projection.transaction?.completedAt ? null : plan[events.length] ?? null
  const steps = [
    { label: 'Khai báo giao dịch đã công chứng', done: Boolean(projection.transaction?.id), at: projection.transaction?.createdAt ?? null, owner: 'Môi giới' },
    ...plan.map((milestone, index) => ({
      label: milestone.label,
      done: index < events.length,
      at: events[index]?.receivedAt ?? null,
      owner: PROCESSING_SOURCE_LABELS[milestone.source] ?? milestone.source,
    })),
  ]
  return {
    steps,
    doneCount: steps.filter(({ done }) => done).length,
    next: next ? { label: next.label, owner: PROCESSING_SOURCE_LABELS[next.source] ?? next.source } : null,
  }
}

/**
 * Properties linked to the Người bán in Danh sách BĐS: the primary property and every property
 * whose selling rights an Agent has requested. Kept identical to the workspace list so the
 * dashboard count matches it.
 */
export function sellerCases(caseProjections) {
  return caseProjections.filter(({ isPrimary, projection }) => projection?.property && (isPrimary
    || (Boolean(projection.representation?.status) && projection.representation.status !== 'Chưa gửi')))
}

export function buyerCases(caseProjections) {
  return caseProjections.filter(({ projection }) => projection?.transaction?.id)
}

export function sharingGroupLabels(visibleGroups = []) {
  return LISTING_SHARING_GROUPS.filter(({ id }) => visibleGroups.includes(id)).map(({ label }) => label)
}

/** Open work items of a projection, normalised across their two shapes. */
export function openWorkItems(projection) {
  return (projection?.workItems ?? []).filter(({ status }) => status === 'open').map((item) => ({
    id: item.id,
    title: item.title ?? item.label,
    detail: item.instruction ?? item.resolution ?? '',
    kind: item.representationId || item.type === 'confirm_representation' ? 'representation'
      : item.listingId && !item.transactionId ? 'sharing'
        : 'transaction',
    createdAt: item.createdAt,
  }))
}

/**
 * The latest published version of each NCTT report about one of the given properties. A report
 * about the Người bán's own property is treated as shared with them once published.
 */
export function sharedReports(reports, propertyIds) {
  return reports
    .filter((report) => propertyIds.includes(report.subjectPropertyId) && report.versions?.length)
    .map((report) => ({ reportId: report.id, ...report.versions.at(-1) }))
    .sort((left, right) => Date.parse(right.publishedAt) - Date.parse(left.publishedAt))
}

/** Points for the seller price chart: ₫/m² of same-type comparables with an area, plus the subject. */
export function comparablePricePoints(snapshot) {
  const subject = snapshot.subject
  const subjectArea = subject.area?.value
  const points = snapshot.comps
    .filter((comp) => comp.propertyType === subject.propertyType && comp.area?.value > 0 && Number.isFinite(comp.price?.value))
    .map((comp) => ({
      id: comp.id,
      title: comp.title,
      kind: comp.price.type,
      unitPrice: comp.price.value / comp.area.value,
      illustrative: Boolean(comp.illustrative),
    }))
  const range = snapshot.range?.final
  return {
    points,
    excluded: snapshot.comps.length - points.length,
    subjectUnitPrice: subjectArea > 0 && Number.isFinite(subject.askingPrice) ? subject.askingPrice / subjectArea : null,
    rangeUnit: subjectArea > 0 && Number.isFinite(range?.low) && Number.isFinite(range?.high)
      ? { low: range.low / subjectArea, high: range.high / subjectArea }
      : null,
  }
}

/** Appointments per ISO week (Monday start, Asia/Ho_Chi_Minh), oldest first. */
export function appointmentsByWeek(appointments) {
  const weeks = new Map()
  for (const item of appointments) {
    const local = new Date(Date.parse(item.scheduledAt) + 7 * 3_600_000)
    const day = (local.getUTCDay() + 6) % 7
    const monday = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - day)).toISOString().slice(0, 10)
    const week = weeks.get(monday) ?? { weekStart: monday, total: 0, confirmed: 0 }
    week.total += 1
    if (item.status === APPOINTMENT_STATUSES.confirmed) week.confirmed += 1
    weeks.set(monday, week)
  }
  return [...weeks.values()].sort((left, right) => left.weekStart.localeCompare(right.weekStart))
}
