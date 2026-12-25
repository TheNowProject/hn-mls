// @ts-check

// Fixtures for every case the journey engine runs: the primary Phú Thượng case and one case per
// registrable registry property. Each case carries its own identifiers, history, listing,
// HouseNow snapshot, declaration, source-357 record and Thuế/VPĐKĐĐ milestones; all cases share
// the same Người bán, Môi giới, Người mua accounts and the same November 2026 timeline.

import {
  HOUSE_NOW_SNAPSHOT,
  HOUSENOW_LINKED_PROPERTIES,
  PRIMARY_DECLARATION_PAYLOAD,
  PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  PRIMARY_LISTING,
  PRIMARY_LISTING_ID,
  PRIMARY_PROPERTY,
  PRIMARY_PROPERTY_HISTORY,
  PRIMARY_REPRESENTATION,
  PUBLIC_LISTINGS,
  REGISTRABLE_PROPERTIES,
  TRANSACTION_357_FIXTURE,
  UNPOSTED_PROPERTIES,
  V5_EXTERNAL_MILESTONES,
  V5_PRIMARY_CASE_ID,
} from './v5Data.js'
import { HANOI_NOTARY_OFFICES } from './notaryOffices.js'
import { TRANSACTION_SIGNALS } from './ownerDeclaration.js'

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}

export const PRIMARY_CASE = deepFreeze({
  caseId: V5_PRIMARY_CASE_ID,
  idSuffix: '',
  shortName: 'Phú Thượng',
  property: PRIMARY_PROPERTY,
  history: PRIMARY_PROPERTY_HISTORY,
  representation: PRIMARY_REPRESENTATION,
  publicListing: PUBLIC_LISTINGS.find(({ id }) => id === PRIMARY_LISTING_ID),
  listing: PRIMARY_LISTING,
  publicationPayload: PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  snapshot: HOUSE_NOW_SNAPSHOT,
  declarationPayload: PRIMARY_DECLARATION_PAYLOAD,
  declarationId: 'DECL-PT-2026-0001',
  transactionId: 'PTID-HN-00062',
  source357: TRANSACTION_357_FIXTURE,
  taxCaseId: 'THUE-HN-2026-04821',
  landCaseId: 'DVCQG-TTHC-2026-19844',
  milestones: V5_EXTERNAL_MILESTONES,
})

// Asking price (billion VND) and bedrooms for each registrable property, in catalog order.
const LISTING_TERMS = [
  [16.8, 4], [7.9, 3], [12.4, 4], [9.6, 3], [11.2, 4], [6.4, 2], [13.9, 4],
  [7.3, 3], [14.5, 4], [4.9, 2], [8.8, 4], [5.6, 3], [9.4, 4],
  // Unposted properties: used only when a Môi giới registers one without the owner's posting.
  [15.8, 4], [7.6, 3], [12.9, 4],
  // HouseNow-linked properties: the broker's HouseNow posting overrides these terms.
  [8.6, 3],
]

// Owners before the current Người bán, varied per property.
const PREVIOUS_OWNERS = [
  ['Đặng V••• K•••', 'Phan T••• L•••'],
  ['Bùi M••• T•••', 'Hoàng T••• N•••'],
  ['Võ Q••• D•••', 'Ngô T••• H•••'],
  ['Lý V••• S•••', 'Đinh T••• V•••'],
]

const roundTo = (value, step) => Math.round(value / step) * step
const vnd = (value) => ({ value, currency: 'VND' })

function withSource(source, suffix) {
  return { ...source, sourceKey: `${source.sourceKey}-${suffix}` }
}

function buildHistory(propertyId, code, price, index) {
  const [firstSeller, firstBuyer] = PREVIOUS_OWNERS[index % PREVIOUS_OWNERS.length]
  const [transfer2014, transfer2020] = PRIMARY_PROPERTY_HISTORY.transfers
  const [security] = PRIMARY_PROPERTY_HISTORY.securityInterests
  const [loan] = PRIMARY_PROPERTY_HISTORY.loans
  const principal = roundTo(price * 0.27, 100_000_000)
  const paid = roundTo(principal * 0.0667, 10_000_000)
  const loanId = `LOAN-HISTORY-${code}-2024-002`
  return {
    propertyId,
    transfers: [
      {
        ...transfer2014,
        id: `TRANSFER-HISTORY-${code}-2014-001`,
        propertyId,
        contractNumber: `HĐMB-HN-2014-${code}`,
        transactionValue: vnd(roundTo(price * 0.37, 100_000_000)),
        seller: firstSeller,
        buyer: firstBuyer,
        source: withSource(transfer2014.source, code),
      },
      {
        ...transfer2020,
        id: `TRANSFER-HISTORY-${code}-2020-002`,
        propertyId,
        contractNumber: `HĐCN-HN-2020-${code}`,
        transactionValue: vnd(roundTo(price * 0.68, 100_000_000)),
        seller: firstBuyer,
        source: withSource(transfer2020.source, code),
      },
    ],
    securityInterests: [{
      ...security,
      id: `SECURITY-HISTORY-${code}-2024-002`,
      propertyId,
      securedAmount: vnd(principal),
      loanId,
      source: withSource(security.source, code),
    }],
    loans: [{
      ...loan,
      id: loanId,
      propertyId,
      originalPrincipal: vnd(principal),
      outstandingBalance: { ...vnd(principal - paid), asOf: loan.outstandingBalance.asOf },
      milestones: [
        { ...loan.milestones[0], amount: vnd(principal) },
        { ...loan.milestones[1], amount: vnd(paid) },
      ],
      source: withSource(loan.source, code),
    }],
  }
}

function buildCase(property, index) {
  const code = property.id.slice(-6)
  const sequence = String(index + 1).padStart(2, '0')
  const [askingBillions, bedrooms] = LISTING_TERMS[index]
  const price = Math.round(askingBillions * 1_000_000_000)
  const listingId = `PLID-HN-003${sequence}`
  const externalListingId = `HN-LST-79${String(index + 501).padStart(3, '0')}`
  const transactionValue = price - 200_000_000
  const contractNumber = `HDCN-2026-1111-${code}`
  // A real office in the property's former district (every registrable district has one).
  const notaryOffice = HANOI_NOTARY_OFFICES.find(({ formerDistrict }) => formerDistrict === property.location.district).name
  const representation = {
    ...PRIMARY_REPRESENTATION,
    id: `REP-HN-${code}`,
    propertyId: property.id,
    confirmationId: `XND-HN-${code}`,
  }
  const publicListing = {
    id: listingId,
    propertyId: property.id,
    title: property.label,
    propertyType: property.type,
    location: property.location,
    askingPrice: vnd(price),
    area: property.area,
    bedrooms,
    status: 'Đang bán',
    provenance: {
      source: 'HouseNow',
      sourceKey: externalListingId,
      sourceVersion: '2026.11.11-03',
      retrievedAt: '2026-11-12T08:30:00+07:00',
    },
  }
  return {
    caseId: `hnre-case-${code}`,
    idSuffix: `-${code}`,
    // Off Tin bán until the owner posts it or a Môi giới registers it by NPID.
    requiresPosting: UNPOSTED_PROPERTIES.includes(property),
    // Starts from a Môi giới's HouseNow posting that carries this NPID.
    houseNowOrigin: HOUSENOW_LINKED_PROPERTIES.includes(property),
    shortName: property.location.ward,
    property,
    history: buildHistory(property.id, code, price, index),
    representation,
    publicListing,
    listing: {
      ...publicListing,
      representationId: representation.id,
      seller: PRIMARY_REPRESENTATION.parties.seller,
    },
    publicationPayload: { listingId, platforms: ['housenow'] },
    snapshot: {
      ...HOUSE_NOW_SNAPSHOT,
      id: `HNSNAP-${listingId}-20261112`,
      listingId,
      propertyId: property.id,
      externalListingId,
      payload: { title: property.label, askingPrice: vnd(price), status: 'Đang bán' },
    },
    declarationPayload: {
      ...PRIMARY_DECLARATION_PAYLOAD,
      listingId,
      transactionValue,
      contractNumber,
      notaryOffice,
    },
    declarationId: `DECL-HN-2026-${code}`,
    transactionId: `PTID-HN-001${sequence}`,
    source357: {
      ...TRANSACTION_357_FIXTURE,
      transactionCode: `357-GD-2026-${String(900 + index + 1).padStart(6, '0')}`,
      npid: property.id,
      contractNumber,
      transactionValue,
      notaryOffice,
    },
    taxCaseId: `THUE-HN-2026-0${4900 + index + 1}`,
    landCaseId: `DVCQG-TTHC-2026-2${String(index + 1).padStart(4, '0')}`,
    milestones: V5_EXTERNAL_MILESTONES.map((milestone) => ({
      ...milestone,
      id: milestone.id.replace('-PT-', `-${code}-`),
    })),
  }
}

export const EXTRA_CASES = deepFreeze([...REGISTRABLE_PROPERTIES, ...UNPOSTED_PROPERTIES, ...HOUSENOW_LINKED_PROPERTIES].map(buildCase))

// Properties that never had a Tin bán: an external signal invites the Người bán to declare the
// transaction. They stay out of every list until the seller declares it; then HNRE creates the
// Tin bán (PLID) and the transaction (PTID) and the case runs like any other.
const OWNER_DECLARED_PROPERTIES = [
  { signalId: 'TH-357-HN-0701', type: 'Nhà ở riêng lẻ', ward: 'Tương Mai', district: 'Hoàng Mai', area: 42, bedrooms: 4, price: 6_850_000_000, contractNumber: 'HDCN-2026-1208-10701', notaryOffice: 'Văn phòng công chứng Hoàng Mai' },
  { signalId: 'TH-VPDK-HN-0702', type: 'Căn hộ chung cư', ward: 'Cầu Giấy', district: 'Cầu Giấy', area: 86, bedrooms: 3, price: 5_200_000_000, contractNumber: null, notaryOffice: null },
]

function buildOwnerDeclaredCase({ signalId, type, ward, district, area, bedrooms, price, contractNumber, notaryOffice }, index) {
  const signal = TRANSACTION_SIGNALS.find(({ id }) => id === signalId)
  const fixtures = buildCase({
    id: signal.property.id,
    label: signal.property.label,
    type,
    certificateStatus: 'Đã có Giấy chứng nhận',
    location: { ward, district, city: 'Hà Nội' },
    area: { value: area, unit: 'm²' },
  }, 0)
  const code = signal.property.id.slice(-6)
  const listingId = `PLID-HN-007${String(index + 1).padStart(2, '0')}`
  const listing = { ...fixtures.listing, id: listingId, askingPrice: { value: price, currency: 'VND' }, bedrooms, status: 'Đã giao dịch' }
  return {
    ...fixtures,
    requiresPosting: false,
    ownerDeclared: { signalId, contractNumber, notaryOffice },
    history: buildHistory(signal.property.id, code, price, index + 2),
    publicListing: { ...fixtures.publicListing, id: listingId },
    listing,
    publicationPayload: { listingId, platforms: ['housenow'] },
    snapshot: { ...fixtures.snapshot, id: `HNSNAP-${listingId}`, listingId },
    declarationPayload: { ...fixtures.declarationPayload, listingId },
    transactionId: `PTID-HN-007${String(index + 1).padStart(2, '0')}`,
    taxCaseId: `THUE-HN-2026-0${7000 + index + 1}`,
    landCaseId: `DVCQG-TTHC-2026-3${String(index + 1).padStart(4, '0')}`,
    // What the 357 system holds for the transfer; a VPĐKĐĐ result carries no contract or notary.
    source357: {
      transactionCode: `357-GD-2026-${String(701 + index).padStart(6, '0')}`,
      npid: signal.property.id,
      contractNumber,
      transactionValue: signal.prefill.transactionValue ?? price,
      buyerMasked: maskName(signal.prefill.buyerName),
      sellerMasked: PRIMARY_REPRESENTATION.parties.seller.maskedName,
      notaryOffice,
      sourceUpdatedAt: `${signal.sourceDate}T16:30:00+07:00`,
    },
  }
}

/** “Lê Minh Khôi” → “Lê M••• K•••”, the way HNRE shows another party's name. */
export function maskName(name) {
  const [family, ...rest] = String(name).trim().split(/\s+/)
  return [family, ...rest.map((part) => `${part[0]}•••`)].join(' ')
}

export const OWNER_DECLARED_CASES = deepFreeze(OWNER_DECLARED_PROPERTIES.map(buildOwnerDeclaredCase))

export const V5_CASES = deepFreeze([PRIMARY_CASE, ...EXTRA_CASES, ...OWNER_DECLARED_CASES])
