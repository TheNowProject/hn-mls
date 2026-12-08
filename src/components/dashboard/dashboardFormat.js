import { APPOINTMENT_STATUSES } from '../../demo/personalDashboard.js'

// Route constants and display formatters shared by the “Tổng quan của tôi” components.

export const DASHBOARD_HASH = '#/tong-quan'
export const DASHBOARD_ROLES = Object.freeze(['buyer', 'seller'])

const TIME_ZONE = 'Asia/Ho_Chi_Minh'

export function formatMoney(value) {
  if (!Number.isFinite(value)) return null
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value)
}

export function formatBillions(value) {
  if (!Number.isFinite(value)) return null
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value / 1_000_000_000)} tỷ`
}

export function formatMillionsPerM2(value) {
  if (!Number.isFinite(value)) return null
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value / 1_000_000)} triệu/m²`
}

export function formatDate(value) {
  if (!value) return null
  const parsed = new Date(value.length === 10 ? `${value}T00:00:00+07:00` : value)
  if (Number.isNaN(parsed.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: TIME_ZONE }).format(parsed)
}

export function formatDateTime(value) {
  if (!value) return null
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: TIME_ZONE }).format(parsed)
}

export function formatLocation(location) {
  return [location?.ward, location?.district, location?.city].filter(Boolean).join(', ')
}

export function formatArea(area) {
  return area?.value ? `${new Intl.NumberFormat('vi-VN').format(area.value)} ${area.unit ?? 'm²'}` : null
}

/** Keeps the first word and masks the rest, as the journey does for party names. */
export function maskName(name) {
  const parts = String(name ?? '').split(/\s+/).filter(Boolean)
  return parts.map((part, index) => (index === 0 ? part : `${part[0]}•••`)).join(' ')
}

export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLocaleLowerCase('vi')
}

export function districtSlug(district) {
  return `khu-vuc-${normalizeText(district).replace(/[^a-z0-9]+/g, '-')}`
}

export function appointmentTone(status) {
  if (status === APPOINTMENT_STATUSES.confirmed) return 'success'
  if (status === APPOINTMENT_STATUSES.requested) return 'warning'
  return 'neutral'
}

/** A market summary for one district, computed from the public Tin bán, presented like a guide. */
export function areaArticle(district, listings) {
  const items = listings.filter(({ location }) => location.district === district)
  const prices = items.map(({ askingPrice }) => askingPrice.value).sort((left, right) => left - right)
  const updatedAt = items.map(({ provenance }) => provenance?.retrievedAt).filter(Boolean).sort().at(-1) ?? null
  return {
    id: districtSlug(district),
    type: 'Dữ liệu thị trường',
    title: `Nguồn cung Tin bán tại ${district}`,
    summary: items.length
      ? `${items.length} Tin bán đang chào trên HNRE, giá chào từ ${formatBillions(prices[0])} đến ${formatBillions(prices.at(-1))}.`
      : 'Hiện chưa có Tin bán công khai nào đang chào tại khu vực này.',
    source: 'Tổng hợp từ Tin bán công khai trên HNRE · dữ liệu mô phỏng',
    date: updatedAt,
    illustrative: true,
    thumbnail: '/assets/dashboard/thi-truong.webp',
    listings: items,
    body: [
      'Số liệu chỉ gồm Tin bán công khai đang chào bán, có PLID và giá chào. Đây là giá chào bán, không phải giá giao dịch.',
      'Dữ liệu của bản demo là dữ liệu mô phỏng; số mẫu nhỏ nên không dùng để kết luận xu hướng thị trường.',
    ],
  }
}
