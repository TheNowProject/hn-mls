// @ts-check

// Public Tin bán as the landing and lookup pages show them.

export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLocaleLowerCase('vi')
}

export function toPublicListing(listing, index) {
  const listingId = listing?.listingId ?? listing?.id ?? null
  const propertyId = listing?.propertyId ?? null
  const title = listing?.title ?? 'Tin bán HNRE'
  const location = listing?.location ?? 'Hà Nội'
  const isPhuThuong = normalizeText(`${title} ${location}`).includes('phu thuong')
  const source = listing?.source ?? {}

  // Explicit Public projection: never spread transaction, party, contract or processing fields.
  return {
    key: listingId ?? propertyId ?? `public-listing-${index}`,
    listingId,
    propertyId,
    title,
    propertyType: listing?.propertyType ?? 'Bất động sản',
    status: listing?.status ?? null,
    location,
    askingPriceDisplay: listing?.askingPriceDisplay ?? 'Liên hệ',
    askingPriceValue: listing?.askingPriceValue ?? null,
    areaLabel: listing?.areaLabel ?? null,
    bedrooms: listing?.bedrooms ?? null,
    source: {
      name: source.name ?? 'Nguồn chưa xác định',
      recordId: source.recordId ?? '—',
      version: source.version ?? '—',
      updatedAt: source.updatedAt ?? 'Dữ liệu HNRE Hà Nội',
    },
    updatedAtIso: listing?.updatedAtIso ?? null,
    ward: listing?.ward ?? null,
    district: listing?.district ?? null,
    isPrimary: Boolean(listing?.isPrimary || isPhuThuong),
    searchText: normalizeText([propertyId, listingId, title, location].filter(Boolean).join(' ')),
  }
}
