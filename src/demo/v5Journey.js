// @ts-check

import {
  HOUSING_MARKET_INFORMATION_SYSTEM_NAME,
  LISTING_PLATFORMS,
  LISTING_SHARING_GROUPS,
  findBroker,
  PUBLIC_LISTINGS,
  V5_ROLES,
  V5_SCHEMA,
  V5_SCHEMA_VERSION,
} from './v5Data.js'
import { PRIMARY_CASE, V5_CASES, maskName } from './v5Cases.js'
import { HANOI_WARDS } from './hanoiWards.js'

// Tin đăng fields the Người bán may keep off the public HouseNow listing and Tin bán. Photos are
// always public. `bedrooms` covers both the count and HouseNow's label for it.
export const HOUSENOW_HIDEABLE_FIELDS = Object.freeze([
  'title', 'description', 'project', 'address', 'askingPrice', 'area', 'bedrooms', 'bathroomCount',
  'mainEntranceDirection', 'balconyDirection', 'handoverStatus', 'paperworkStatus', 'furnishedStatus',
  'unitCode', 'floor', 'tower',
])

/** The tin đăng content as the public sees it: every field the Người bán hid is removed. */
export function publicHouseNowContent(content, hiddenFields = []) {
  const visible = { ...content }
  for (const field of hiddenFields) {
    delete visible[field]
    if (field === 'bedrooms') delete visible.bedroomLabel
  }
  return visible
}

export const V5_ACTIONS = Object.freeze({
  REQUEST_SELLER_CONFIRMATION: 'REQUEST_SELLER_CONFIRMATION',
  CONFIRM_REPRESENTATION: 'CONFIRM_REPRESENTATION',
  DECLINE_REPRESENTATION: 'DECLINE_REPRESENTATION',
  REQUEST_REPRESENTATION_AGAIN: 'REQUEST_REPRESENTATION_AGAIN',
  CONFIRM_LISTING_SHARING: 'CONFIRM_LISTING_SHARING',
  PUBLISH_LISTING_TO_HOUSENOW: 'PUBLISH_LISTING_TO_HOUSENOW',
  SYNC_LISTING_TO_PLATFORMS: 'SYNC_LISTING_TO_PLATFORMS',
  SUBMIT_TRANSACTION_DECLARATION: 'SUBMIT_TRANSACTION_DECLARATION',
  SYNC_TRANSACTION_FROM_357: 'SYNC_TRANSACTION_FROM_357',
  ADVANCE_EXTERNAL_PROCESSING: 'ADVANCE_EXTERNAL_PROCESSING',
  MARK_NOTIFICATION_READ: 'MARK_NOTIFICATION_READ',
  POST_LISTING: 'POST_LISTING',
  SYNC_HOUSENOW_POSTING: 'SYNC_HOUSENOW_POSTING',
  EDIT_HOUSENOW_LISTING: 'EDIT_HOUSENOW_LISTING',
  RECORD_OWNER_DECLARATION: 'RECORD_OWNER_DECLARATION',
  CONFIRM_BROKER_PARTICIPATION: 'CONFIRM_BROKER_PARTICIPATION',
})

// Phạm Quang Minh, the only Môi giới with an HNRE account here; a declaration naming him reaches him.
const AGENT_MEMBER_ID = 'HV-MG-0208'

// Builds the journey engine for one case. Every case runs the same rules; only its fixtures differ.
function createJourney(fx) {
  const LISTING_POSTED_AT = '2026-11-02T09:00:00+07:00'
  // A HouseNow-origin request is sent automatically the moment the posting syncs to HNRE.
  const REPRESENTATION_REQUESTED_AT = fx.houseNowOrigin ? '2026-11-02T09:01:00+07:00' : '2026-11-03T08:38:00+07:00'
  const REPRESENTATION_DECLINED_AT = '2026-11-03T15:20:00+07:00'
  const REPRESENTATION_DECLINE_READ_AT = '2026-11-03T15:25:00+07:00'
  const REPRESENTATION_REREQUESTED_AT = '2026-11-03T16:00:00+07:00'
  const REPRESENTATION_CONFIRMED_AT = '2026-11-04T10:10:00+07:00'
  const LISTING_SHARING_CONFIRMED_AT = '2026-11-04T10:20:00+07:00'
  const HOUSENOW_PUBLISHED_AT = '2026-11-12T08:30:00+07:00'
  // Each sync to the listing platforms lands one step after the previous update, so the journey's
  // fixed clock stays ordered; syncs stop before the transaction declaration.
  const LISTING_SYNC_STEP_MS = 15 * 60 * 1000
  const SUBMITTED_AT = '2026-11-13T08:45:00+07:00'
  const SOURCE_357_RECEIVED_AT = '2026-11-13T09:06:00+07:00'
  const TRANSACTION_ID = fx.transactionId
  // A HouseNow-origin Tin bán is already live on HouseNow; HNRE links it once the Người bán confirms.
  const HOUSENOW_POSTED_AT = '2026-11-02T09:00:00+07:00'
  const HOUSENOW_SYNCED_AT = '2026-11-02T09:01:00+07:00'
  const HOUSENOW_LINKED_AT = fx.houseNowOrigin ? REPRESENTATION_CONFIRMED_AT : HOUSENOW_PUBLISHED_AT
  // The Người bán edits the linked posting after confirming; each edit lands one step later.
  const SELLER_EDIT_STEP_MS = 5 * 60 * 1000

  // An owner-declared case runs on the seller's own clock: processing follows the declaration.
  function ownerDeclaredAt(state) {
    return fx.ownerDeclared ? state?.records?.ownerDeclaration?.declaredAt ?? null : null
  }

  function caseMilestones(state) {
    const declaredAt = ownerDeclaredAt(state)
    if (!declaredAt) return fx.milestones
    const shift = Date.parse(declaredAt) - Date.parse(SUBMITTED_AT)
    return fx.milestones.map((milestone) => ({
      ...milestone,
      sourceUpdatedAt: vietnamTimestamp(Date.parse(milestone.sourceUpdatedAt) + shift),
      receivedAt: vietnamTimestamp(Date.parse(milestone.receivedAt) + shift),
    }))
  }

  function source357ReceivedAt(state) {
    const declaredAt = ownerDeclaredAt(state)
    return declaredAt ? vietnamTimestamp(Date.parse(declaredAt) + 21 * 60 * 1000) : SOURCE_357_RECEIVED_AT
  }

  function roleOrganization(roleId) {
    return V5_ROLES.find(({ id }) => id === roleId)?.organization ?? null
  }

  function roleAccountContext(roleId) {
    return V5_ROLES.find(({ id }) => id === roleId)?.accountContext ?? null
  }

  function processingAuditSnapshot(records) {
    return {
      transactionStatus: records.transaction.status,
      taxStatus: records.taxCase?.status ?? null,
      landRegistryStatus: records.landRegistryCase?.status ?? null,
    }
  }

  function clone(value) {
    return structuredClone(value)
  }

  function isPlainObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    const prototype = Object.getPrototypeOf(value)
    return prototype === Object.prototype || prototype === null
  }

  function hasExactKeys(value, keys) {
    if (!isPlainObject(value)) return false
    const actual = Object.keys(value).sort()
    const expected = [...keys].sort()
    return actual.length === expected.length && actual.every((key, index) => key === expected[index])
  }

  function isNonEmptyString(value) {
    return typeof value === 'string' && value.trim() === value && value.length > 0
  }

  function isDate(value) {
    if (typeof value !== 'string') return false
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!match) return false
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const parsed = new Date(Date.UTC(year, month - 1, day))
    return parsed.getUTCFullYear() === year
      && parsed.getUTCMonth() === month - 1
      && parsed.getUTCDate() === day
  }

  function isTimestamp(value) {
    if (typeof value !== 'string') return false
    const match = value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:Z|[+-]\d{2}:\d{2})$/)
    if (!match) return false
    const [, date, hour, minute, second] = match
    return isDate(date)
      && Number(hour) <= 23
      && Number(minute) <= 59
      && Number(second) <= 59
      && Number.isFinite(Date.parse(value))
  }

  function hasValidMoney(value, { allowZero = false } = {}) {
    return hasExactKeys(value, ['value', 'currency'])
      && Number.isSafeInteger(value.value)
      && (allowZero ? value.value >= 0 : value.value > 0)
      && value.currency === 'VND'
  }

  function hasValidHistorySource(source) {
    return hasExactKeys(source, ['name', 'sourceKey', 'sourceUpdatedAt', 'receivedAt'])
      && source.name === 'Dữ liệu HNRE Hà Nội'
      && isNonEmptyString(source.sourceKey)
      && isTimestamp(source.sourceUpdatedAt)
      && isTimestamp(source.receivedAt)
      && Date.parse(source.receivedAt) >= Date.parse(source.sourceUpdatedAt)
  }

  function historySourceCoversDate(source, effectiveOn) {
    return hasValidHistorySource(source)
      && source.sourceUpdatedAt.slice(0, 10) >= effectiveOn
  }

  function hasValidTransferHistoryRecord(record) {
    return hasExactKeys(record, [
      'id',
      'propertyId',
      'transactionType',
      'contractNumber',
      'contractDate',
      'recordedAt',
      'transactionValue',
      'seller',
      'buyer',
      'notaryOffice',
      'source',
    ])
      && isNonEmptyString(record.id)
      && record.propertyId === fx.property.id
      && ['Mua bán', 'Chuyển nhượng'].includes(record.transactionType)
      && isNonEmptyString(record.contractNumber)
      && isDate(record.contractDate)
      && isDate(record.recordedAt)
      && record.recordedAt >= record.contractDate
      && hasValidMoney(record.transactionValue)
      && isNonEmptyString(record.seller)
      && isNonEmptyString(record.buyer)
      && record.seller !== record.buyer
      && isNonEmptyString(record.notaryOffice)
      && historySourceCoversDate(record.source, record.recordedAt)
  }

  function hasValidSecurityInterestHistoryRecord(record) {
    const hasRelease = record?.releasedOn !== null
    return hasExactKeys(record, [
      'id',
      'propertyId',
      'type',
      'registeredOn',
      'releasedOn',
      'securedParty',
      'grantor',
      'securedAmount',
      'status',
      'loanId',
      'source',
    ])
      && isNonEmptyString(record.id)
      && record.propertyId === fx.property.id
      && isNonEmptyString(record.type)
      && isDate(record.registeredOn)
      && (!hasRelease || (isDate(record.releasedOn) && record.releasedOn >= record.registeredOn))
      && isNonEmptyString(record.securedParty)
      && isNonEmptyString(record.grantor)
      && hasValidMoney(record.securedAmount)
      && record.status === (hasRelease ? 'Đã xóa đăng ký' : 'Đang hiệu lực')
      && isNonEmptyString(record.loanId)
      && historySourceCoversDate(
        record.source,
        hasRelease ? record.releasedOn : record.registeredOn,
      )
  }

  const LOAN_MILESTONE_TYPES = new Set(['DISBURSEMENT', 'PRINCIPAL_PAYMENT', 'PAYOFF'])

  function hasValidLoanMilestone(milestone) {
    return hasExactKeys(milestone, ['type', 'occurredOn', 'label', 'amount'])
      && LOAN_MILESTONE_TYPES.has(milestone.type)
      && isDate(milestone.occurredOn)
      && isNonEmptyString(milestone.label)
      && hasValidMoney(milestone.amount)
  }

  function hasValidLoanHistoryRecord(record) {
    if (!hasExactKeys(record, [
      'id',
      'propertyId',
      'purpose',
      'originalPrincipal',
      'outstandingBalance',
      'interestRate',
      'termMonths',
      'disbursedOn',
      'closedOn',
      'status',
      'refinancesLoanId',
      'milestones',
      'source',
    ])) return false

    const isClosed = record.closedOn !== null
    if (!isNonEmptyString(record.id)
      || record.propertyId !== fx.property.id
      || !['Mua nhà', 'Tái cấp vốn', 'Vay thế chấp'].includes(record.purpose)
      || !hasValidMoney(record.originalPrincipal)
      || !hasExactKeys(record.outstandingBalance, ['value', 'currency', 'asOf'])
      || !hasValidMoney({
        value: record.outstandingBalance.value,
        currency: record.outstandingBalance.currency,
      }, { allowZero: true })
      || !isDate(record.outstandingBalance.asOf)
      || record.outstandingBalance.value > record.originalPrincipal.value
      || !hasExactKeys(record.interestRate, ['annualPercent', 'type'])
      || typeof record.interestRate.annualPercent !== 'number'
      || !Number.isFinite(record.interestRate.annualPercent)
      || record.interestRate.annualPercent <= 0
      || record.interestRate.annualPercent > 100
      || !['Cố định', 'Thả nổi'].includes(record.interestRate.type)
      || !Number.isSafeInteger(record.termMonths)
      || record.termMonths <= 0
      || !isDate(record.disbursedOn)
      || (isClosed && !isDate(record.closedOn))
      || (isClosed && record.closedOn < record.disbursedOn)
      || record.outstandingBalance.asOf < record.disbursedOn
      || record.status !== (isClosed ? 'Đã tất toán' : 'Đang hiệu lực')
      || (isClosed && record.outstandingBalance.value !== 0)
      || (!isClosed && record.outstandingBalance.value === 0)
      || !(record.refinancesLoanId === null || isNonEmptyString(record.refinancesLoanId))
      || (record.purpose === 'Tái cấp vốn') !== (record.refinancesLoanId !== null)
      || !Array.isArray(record.milestones)
      || record.milestones.length < 2
      || !record.milestones.every(hasValidLoanMilestone)
      || !historySourceCoversDate(record.source, record.outstandingBalance.asOf)) return false

    const disbursement = record.milestones[0]
    if (disbursement.type !== 'DISBURSEMENT'
      || disbursement.occurredOn !== record.disbursedOn
      || disbursement.amount.value !== record.originalPrincipal.value
      || disbursement.amount.currency !== record.originalPrincipal.currency) return false

    if (record.milestones.some((milestone, index) => (
      milestone.occurredOn < record.disbursedOn
      || milestone.occurredOn > record.outstandingBalance.asOf
      || (index > 0 && milestone.occurredOn < record.milestones[index - 1].occurredOn)
    ))) return false

    const principalPaid = record.milestones
      .filter(({ type }) => type === 'PRINCIPAL_PAYMENT' || type === 'PAYOFF')
      .reduce((total, { amount }) => total + amount.value, 0)
    if (record.originalPrincipal.value - principalPaid !== record.outstandingBalance.value) return false

    const payoff = record.milestones.filter(({ type }) => type === 'PAYOFF')
    return isClosed
      ? payoff.length === 1
        && payoff[0].occurredOn === record.closedOn
        && record.outstandingBalance.asOf === record.closedOn
      : payoff.length === 0 && record.closedOn === null
  }

  function hasUniqueValues(values) {
    return new Set(values).size === values.length
  }

  function hasValidPropertyHistory(history) {
    if (!hasExactKeys(history, ['propertyId', 'transfers', 'securityInterests', 'loans'])
      || history.propertyId !== fx.property.id
      || !Array.isArray(history.transfers)
      || history.transfers.length !== fx.history.transfers.length
      || !history.transfers.every(hasValidTransferHistoryRecord)
      || !Array.isArray(history.securityInterests)
      || history.securityInterests.length !== fx.history.securityInterests.length
      || !history.securityInterests.every(hasValidSecurityInterestHistoryRecord)
      || !Array.isArray(history.loans)
      || history.loans.length !== fx.history.loans.length
      || !history.loans.every(hasValidLoanHistoryRecord)) return false

    const records = [
      ...history.transfers,
      ...history.securityInterests,
      ...history.loans,
    ]
    const loanById = new Map(history.loans.map((loan) => [loan.id, loan]))
    if (!hasUniqueValues(records.map(({ id }) => id))
      || !hasUniqueValues(records.map(({ source }) => source.sourceKey))
      || history.transfers.some((record, index) => (
        index > 0 && record.contractDate < history.transfers[index - 1].contractDate
      ))
      || history.transfers[0].buyer !== history.transfers[1].seller
      || history.transfers.at(-1).buyer !== fx.representation.parties.seller.maskedName
      || history.securityInterests.some(({ loanId }) => !loanById.has(loanId))) return false

    for (const loan of history.loans) {
      const securityInterest = history.securityInterests.filter(({ loanId }) => loanId === loan.id)
      if (securityInterest.length !== 1
        || securityInterest[0].securedAmount.value !== loan.originalPrincipal.value
        || securityInterest[0].securedAmount.currency !== loan.originalPrincipal.currency
        || (loan.status === 'Đang hiệu lực') !== (securityInterest[0].status === 'Đang hiệu lực')
        || securityInterest[0].registeredOn < loan.disbursedOn
        || (loan.closedOn !== null && securityInterest[0].releasedOn !== loan.closedOn)) {
        return false
      }
      if (loan.refinancesLoanId !== null) {
        const refinancedLoan = loanById.get(loan.refinancesLoanId)
        if (!refinancedLoan
          || refinancedLoan.id === loan.id
          || refinancedLoan.status !== 'Đã tất toán'
          || refinancedLoan.closedOn !== loan.disbursedOn) return false
      }
    }

    const mortgageLoan = history.loans.find(({ purpose }) => purpose === 'Vay thế chấp')
    const latestTransfer = history.transfers.at(-1)
    return history.transfers[0].transactionType === 'Mua bán'
      && history.transfers[1].transactionType === 'Chuyển nhượng'
      && mortgageLoan
      && mortgageLoan.status === 'Đang hiệu lực'
      && mortgageLoan.disbursedOn >= latestTransfer.recordedAt
      && history.loans.filter(({ purpose }) => purpose === 'Vay thế chấp').length === 1
  }

  function isPdfMetadata(value) {
    return hasExactKeys(value, ['fileName', 'mimeType', 'sizeBytes'])
      && isNonEmptyString(value.fileName)
      && !/[\\/]/.test(value.fileName)
      && !/^[a-z][a-z0-9+.-]*:/i.test(value.fileName)
      && value.fileName.toLowerCase().endsWith('.pdf')
      && value.mimeType === 'application/pdf'
      && Number.isSafeInteger(value.sizeBytes)
      && value.sizeBytes > 0
  }

  function isDeclarationPayload(payload) {
    if (!hasExactKeys(payload, [
      'listingId',
      'buyerRef',
      'transactionValue',
      'contractNumber',
      'contractDate',
      'notaryOffice',
      'documents',
    ])) return false
    if (payload.listingId !== fx.listing.id) return false
    if (!isNonEmptyString(payload.buyerRef) || !isNonEmptyString(payload.contractNumber)) return false
    if (!Number.isSafeInteger(payload.transactionValue) || payload.transactionValue <= 0) return false
    // The transfer contract is signed at the VPCC, so its date is the notarisation date.
    if (!isDate(payload.contractDate) || payload.contractDate > SUBMITTED_AT.slice(0, 10)) return false
    if (!isNonEmptyString(payload.notaryOffice)) return false
    if (!isPlainObject(payload.documents)) return false
    // The Môi giới declares without uploading the contract; a preset contract may still be attached.
    const documentKeys = Object.keys(payload.documents)
    if (documentKeys.some((key) => !['transferContract', 'depositContract'].includes(key))) return false
    return documentKeys.every((key) => isPdfMetadata(payload.documents[key]))
  }

  function isRepresentationRequestPayload(payload) {
    if (!hasExactKeys(payload, ['propertyId', 'scope', 'startsOn', 'expiresOn'])) return false
    if (!isNonEmptyString(payload.propertyId)
      || payload.propertyId.trim().toUpperCase() !== fx.property.id) return false
    if (!fx.representation.allowedScopes.includes(payload.scope)) return false
    if (!isDate(payload.startsOn) || !isDate(payload.expiresOn)) return false
    const startsAt = Date.parse(`${payload.startsOn}T00:00:00Z`)
    const expiresAt = Date.parse(`${payload.expiresOn}T00:00:00Z`)
    // The term must cover the demo's HouseNow publication and declaration dates, or the case stalls.
    return payload.startsOn >= REPRESENTATION_REQUESTED_AT.slice(0, 10)
      && payload.startsOn <= HOUSENOW_PUBLISHED_AT.slice(0, 10)
      && payload.expiresOn >= SUBMITTED_AT.slice(0, 10)
      && expiresAt > startsAt
      && expiresAt - startsAt <= 366 * 24 * 60 * 60 * 1000
  }

  const POSTING_TERM_KEYS = ['mode', 'askingPrice', 'landArea', 'builtArea', 'bedrooms']
  const ASSIGNMENT_KEYS = ['brokerCode', 'scope', 'startsOn', 'expiresOn', 'visibleGroups', 'details']

  // A posting carries the poster's terms; an assignment adds the Môi giới, the representation term
  // and the sharing choices, whose price and areas must be the posted ones.
  function isPostingPayload(payload) {
    const assign = payload?.mode === 'assign'
    if (!hasExactKeys(payload, assign ? [...POSTING_TERM_KEYS, ...ASSIGNMENT_KEYS] : POSTING_TERM_KEYS)) return false
    if (payload.mode !== 'public' && !assign) return false
    const isArea = (value) => Number.isFinite(value) && value > 0 && value <= 100_000
    if (!Number.isSafeInteger(payload.askingPrice) || payload.askingPrice <= 0) return false
    if (!isArea(payload.landArea) || !isArea(payload.builtArea)) return false
    if (!Number.isSafeInteger(payload.bedrooms) || payload.bedrooms < 0 || payload.bedrooms > 50) return false
    if (!assign) return true
    if (findBroker(payload.brokerCode)?.reference !== fx.representation.parties.representative.reference) return false
    if (!isRepresentationRequestPayload({
      propertyId: fx.property.id,
      scope: payload.scope,
      startsOn: payload.startsOn,
      expiresOn: payload.expiresOn,
    })) return false
    if (!hasValidVisibleGroups(payload.visibleGroups) || !hasValidSharingDetails(payload.details, payload.visibleGroups)) return false
    return [['desiredPrice', 'askingPrice'], ['landArea', 'landArea'], ['builtArea', 'builtArea']]
      .every(([detail, term]) => !(detail in payload.details) || payload.details[detail] === payload[term])
  }

  // A Môi giới's HouseNow posting: HouseNow's listing code, the NPID it carries and the posting's
  // content as HouseNow stores it. HNRE needs a title, a price and an area; the rest is kept as entered.
  function isHouseNowPostingPayload(payload) {
    if (!hasExactKeys(payload, ['houseNowListingId', 'propertyId', 'content'])) return false
    if (payload.houseNowListingId !== fx.snapshot.externalListingId || payload.propertyId !== fx.property.id) return false
    return isHouseNowContent(payload.content)
  }

  function isHouseNowContent(content) {
    return isPlainObject(content)
      && isNonEmptyString(content.title)
      && Number.isSafeInteger(content.askingPrice) && content.askingPrice > 0
      && Number.isFinite(content.area) && content.area > 0 && content.area <= 100_000
      && (content.bedrooms === undefined || (Number.isSafeInteger(content.bedrooms) && content.bedrooms >= 0 && content.bedrooms <= 50))
      && JSON.stringify(content).length <= 20_000
  }

  function isRepresentationConfirmationPayload(payload) {
    return hasExactKeys(payload, ['accepted']) && payload.accepted === true
  }

  function isListingSharingPayload(payload) {
    if (!hasExactKeys(payload, ['accepted', 'visibleGroups', 'details']) || payload.accepted !== true) return false
    return hasValidVisibleGroups(payload.visibleGroups) && hasValidSharingDetails(payload.details, payload.visibleGroups)
  }

  // Each shared group that carries a value (price, areas, address) has exactly one entry in details.
  function hasValidSharingDetails(details, groups) {
    const keys = LISTING_SHARING_GROUPS
      .filter(({ id, detail }) => detail && groups.includes(id))
      .map(({ detail }) => detail)
    if (!hasExactKeys(details, keys)) return false
    const isArea = (value) => Number.isFinite(value) && value > 0 && value <= 100_000
    return (!('desiredPrice' in details) || (Number.isSafeInteger(details.desiredPrice) && details.desiredPrice > 0))
      && (!('landArea' in details) || isArea(details.landArea))
      && (!('builtArea' in details) || isArea(details.builtArea))
      && (!('address' in details) || (
        hasExactKeys(details.address, ['ward', 'street'])
        && HANOI_WARDS.includes(details.address.ward)
        && isNonEmptyString(details.address.street)
        && details.address.street.length <= 200
      ))
  }

  function hasValidVisibleGroups(groups) {
    if (!Array.isArray(groups) || new Set(groups).size !== groups.length) return false
    const allowed = LISTING_SHARING_GROUPS.map(({ id }) => id)
    const required = LISTING_SHARING_GROUPS.filter(({ required }) => required).map(({ id }) => id)
    return groups.every((group) => allowed.includes(group))
      && required.every((group) => groups.includes(group))
      && groups.every((group, index) => group === allowed.filter((id) => groups.includes(id))[index])
  }

  // A saved journey from before platform selection publishes `{ listingId }`, which replays as HouseNow only.
  function isHouseNowPublicationPayload(payload) {
    return (hasExactKeys(payload, ['listingId']) || (hasExactKeys(payload, ['listingId', 'platforms'])
      && hasValidPlatformSelection(payload.platforms)))
      && payload.listingId === fx.publicationPayload.listingId
  }

  // Selected platform IDs: known, unique, in catalog order and including every required platform.
  function hasValidPlatformSelection(platforms) {
    if (!Array.isArray(platforms)) return false
    const ordered = LISTING_PLATFORMS.filter(({ id }) => platforms.includes(id))
    return ordered.length === platforms.length
      && ordered.every(({ id }, index) => platforms[index] === id)
      && LISTING_PLATFORMS.every(({ id, required }) => !required || platforms.includes(id))
  }

  // The Tin bán's record on one listing platform: its listing code there, a link and the last update.
  function platformListing(platformId, updatedAt) {
    const listingCode = fx.snapshot.externalListingId
    return {
      platform: platformId,
      listingCode,
      url: fx.houseNowOrigin ? `#/housenow/tin/${listingCode}` : `#/tin-ban?q=${fx.listing.id}`,
      updatedAt,
    }
  }

  function vietnamTimestamp(ms) {
    return `${new Date(ms + 7 * 60 * 60 * 1000).toISOString().slice(0, 19)}+07:00`
  }

  function nextListingSyncAt(distributions) {
    const next = vietnamTimestamp(Date.parse(distributions[0].updatedAt) + LISTING_SYNC_STEP_MS)
    return Date.parse(next) < Date.parse(SUBMITTED_AT) ? next : null
  }

  function hasValidListingDistributions(distributions) {
    if (!Array.isArray(distributions) || !hasValidPlatformSelection(distributions.map((row) => row?.platform))) return false
    const updatedAt = distributions[0].updatedAt
    const elapsed = Date.parse(updatedAt) - Date.parse(HOUSENOW_LINKED_AT)
    return typeof updatedAt === 'string'
      && vietnamTimestamp(Date.parse(updatedAt)) === updatedAt
      && elapsed >= 0
      && elapsed % LISTING_SYNC_STEP_MS === 0
      && Date.parse(updatedAt) < Date.parse(SUBMITTED_AT)
      && distributions.every((row) => (
        hasExactKeys(row, ['platform', 'listingCode', 'url', 'updatedAt'])
        && JSON.stringify(row) === JSON.stringify(platformListing(row.platform, updatedAt))
      ))
  }

  function representationCoversDate(representation, date) {
    return isDate(representation?.startsOn)
      && isDate(representation?.expiresOn)
      && isDate(date)
      && date >= representation.startsOn
      && date <= representation.expiresOn
  }

  function representationSupportsDeclaration(representation, payload) {
    return representationCoversDate(representation, SUBMITTED_AT.slice(0, 10))
      && representationCoversDate(representation, payload.contractDate)
  }

  function demoBuyerOwnsTransaction(state) {
    return Boolean(
      state.records.declaration?.buyerRef === fx.declarationPayload.buyerRef
      && state.records.transaction.id,
    )
  }

  const SOURCE_357_KEYS = [
    'transactionCode',
    'npid',
    'contractNumber',
    'transactionValue',
    'buyerMasked',
    'sellerMasked',
    'notaryOffice',
    'sourceUpdatedAt',
  ]

  function hasOnlyKeys(value, keys) {
    return isPlainObject(value) && Object.keys(value).every((key) => keys.includes(key))
  }

  function isOptionalString(value) {
    return value === null || value === undefined || isNonEmptyString(value)
  }

  function is357Payload(payload) {
    if (!hasOnlyKeys(payload, SOURCE_357_KEYS)) return false
    const optionalKeys = [
      'contractNumber',
      'transactionValue',
      'buyerMasked',
      'sellerMasked',
      'notaryOffice',
    ]
    if (optionalKeys.some((key) => Object.hasOwn(payload, key) && payload[key] === undefined)) return false
    if (!isNonEmptyString(payload.transactionCode) || !isTimestamp(payload.sourceUpdatedAt)) return false
    if (!isNonEmptyString(payload.npid)) return false
    if (!isOptionalString(payload.contractNumber)) return false
    if (!isOptionalString(payload.buyerMasked)) return false
    if (!isOptionalString(payload.sellerMasked)) return false
    if (!isOptionalString(payload.notaryOffice)) return false
    return payload.transactionValue === null
      || payload.transactionValue === undefined
      || (Number.isSafeInteger(payload.transactionValue) && payload.transactionValue > 0)
  }

  function hasValidRepresentationParties(parties) {
    return hasExactKeys(parties, ['seller', 'representative'])
      && hasExactKeys(parties.seller, ['reference', 'maskedName'])
      && hasExactKeys(parties.representative, ['reference', 'maskedName', 'organization'])
      && parties.seller.reference === fx.representation.parties.seller.reference
      && parties.seller.maskedName === fx.representation.parties.seller.maskedName
      && parties.representative.reference === fx.representation.parties.representative.reference
      && parties.representative.maskedName === fx.representation.parties.representative.maskedName
      && parties.representative.organization === fx.representation.parties.representative.organization
  }

  function hasValidRepresentationRequest(representation) {
    const request = representation.request
    if (!hasExactKeys(request, ['propertyId', 'scope', 'startsOn', 'expiresOn', 'requestedAt'])) {
      return false
    }
    if (!isRepresentationRequestPayload({
      propertyId: request.propertyId,
      scope: request.scope,
      startsOn: request.startsOn,
      expiresOn: request.expiresOn,
    })) return false
    return request.requestedAt === REPRESENTATION_REQUESTED_AT
      && representation.scope === request.scope
      && representation.startsOn === request.startsOn
      && representation.expiresOn === request.expiresOn
      && representation.requestedAt === request.requestedAt
  }

  function hasValidRepresentationState(representation) {
    if (!hasExactKeys(representation, [
      'id',
      'propertyId',
      'status',
      'confirmationChannel',
      'allowedScopes',
      'scope',
      'startsOn',
      'expiresOn',
      'requestedAt',
      'confirmedAt',
      'request',
      'confirmation',
      'parties',
    ])) return false
    if (
      representation.id !== fx.representation.id
      || representation.propertyId !== fx.representation.propertyId
      || representation.confirmationChannel !== fx.representation.confirmationChannel
      || !Array.isArray(representation.allowedScopes)
      || representation.allowedScopes.length !== fx.representation.allowedScopes.length
      || representation.allowedScopes.some((scope, index) => (
        scope !== fx.representation.allowedScopes[index]
      ))
      || !hasValidRepresentationParties(representation.parties)
    ) return false

    if (representation.status === 'Chưa gửi') {
      return [
        representation.scope,
        representation.startsOn,
        representation.expiresOn,
        representation.requestedAt,
        representation.confirmedAt,
        representation.request,
        representation.confirmation,
      ].every((value) => value === null)
    }

    if (!hasValidRepresentationRequest(representation)
      || !hasExactKeys(representation.confirmation, ['id', 'requestedAt', 'confirmedAt'])
      || representation.confirmation.id !== fx.representation.confirmationId
      || representation.confirmation.requestedAt !== REPRESENTATION_REQUESTED_AT) return false

    if (representation.status === 'Chờ xác nhận' || representation.status === 'Đã từ chối') {
      return representation.confirmedAt === null && representation.confirmation.confirmedAt === null
    }
    if (representation.status === 'Đã xác nhận') {
      return representation.confirmedAt === REPRESENTATION_CONFIRMED_AT
        && representation.confirmation.confirmedAt === REPRESENTATION_CONFIRMED_AT
    }
    return false
  }

  function hasValidListingSharing(sharing) {
    return hasExactKeys(sharing, ['listingId', 'status', 'visibleGroups', 'details', 'confirmedAt', 'confirmedBy'])
      && sharing.listingId === fx.listing.id
      && sharing.status === 'Đã xác nhận'
      && sharing.confirmedBy === 'seller'
      && sharing.confirmedAt === LISTING_SHARING_CONFIRMED_AT
      && hasValidVisibleGroups(sharing.visibleGroups)
      && hasValidSharingDetails(sharing.details, sharing.visibleGroups)
  }

  function hasValidHouseNowDistribution(distribution) {
    return hasExactKeys(distribution, [
      'id',
      'listingId',
      'channel',
      'status',
      'sentAt',
      'acknowledgedAt',
      'externalListingId',
    ])
      && distribution.id === `DIST-HN-${fx.listing.id}`
      && distribution.listingId === fx.listing.id
      && distribution.channel === 'HouseNow'
      && distribution.status === 'Đã phát hành'
      && distribution.sentAt === HOUSENOW_LINKED_AT
      && distribution.acknowledgedAt === HOUSENOW_LINKED_AT
      && distribution.externalListingId === fx.snapshot.externalListingId
  }

  function isV5State(state) {
    const records = state?.records
    const representation = records?.representation
    const transaction = records?.transaction
    const hasUnbornListing = records?.listing === null
      && records?.listingSharing === null
      && records?.houseNowDistribution === null
      && records?.listingDistributions === null
      && records?.houseNowSnapshot === null
      && transaction?.listingId === null
      && transaction?.id === null
      && records?.declaration === null
      && records?.taxCase === null
      && records?.landRegistryCase === null
      && records?.transactionSource357 === null
      && records?.reconciliation === null
      && ['Chưa gửi', 'Chờ xác nhận', 'Đã từ chối'].includes(representation?.status)
      && (!fx.ownerDeclared || records?.ownerDeclaration === null)
    const hasCreatedListing = records?.listing?.id === fx.listing.id
      && records?.listing?.propertyId === records?.property?.id
      && records?.listing?.representationId === fx.representation.id
      && records?.listing?.seller?.reference === fx.representation.parties.seller.reference
      && transaction?.listingId === fx.listing.id
      && representation?.status === 'Đã xác nhận'
      && (
        (records?.listingSharing === null
          && records?.houseNowDistribution === null
          && records?.listingDistributions === null
          && records?.houseNowSnapshot === null)
        || (hasValidListingSharing(records?.listingSharing)
          && records?.houseNowDistribution === null
          && records?.listingDistributions === null
          && records?.houseNowSnapshot === null)
        || (hasValidListingSharing(records?.listingSharing)
          && hasValidHouseNowDistribution(records?.houseNowDistribution)
          && hasValidListingDistributions(records?.listingDistributions)
          && records?.houseNowSnapshot?.id === fx.snapshot.id)
        // A HouseNow-origin Tin bán is linked back to HouseNow when the Người bán confirms.
        || (fx.houseNowOrigin
          && records?.listingSharing === null
          && hasValidHouseNowDistribution(records?.houseNowDistribution)
          && hasValidListingDistributions(records?.listingDistributions)
          && records?.houseNowSnapshot?.id === fx.snapshot.id)
      )

    // A Người bán declared the transaction of a property that never had a Tin bán.
    const hasOwnerDeclaredTransaction = Boolean(fx.ownerDeclared)
      && isPlainObject(records?.ownerDeclaration)
      && records.listing?.id === fx.listing.id
      && transaction?.listingId === fx.listing.id
      && transaction?.id === fx.transactionId
      && records.declaration?.submittedBy === 'seller'
      && representation?.status === 'Chưa gửi'
      && records.listingSharing === null
      && records.houseNowDistribution === null
      && records.listingDistributions === null
      && records.houseNowSnapshot === null

    return Boolean(
      state
      && state.version === V5_SCHEMA_VERSION
      && state.schema === V5_SCHEMA
      && state.caseId === fx.caseId
      && isPlainObject(records)
      && records.property?.id === fx.property.id
      && (records.sellerPosting === null || (fx.requiresPosting && isPlainObject(records.sellerPosting)))
      && (records.incomingListing === null
        ? !fx.houseNowOrigin || representation?.status === 'Chưa gửi'
        : fx.houseNowOrigin && isPlainObject(records.incomingListing))
      && hasValidPropertyHistory(records.propertyHistory)
      && hasValidRepresentationState(representation)
      && representation.propertyId === records.property.id
      && isPlainObject(transaction)
      && (hasUnbornListing || hasCreatedListing || hasOwnerDeclaredTransaction)
      && Array.isArray(state.financialObligations)
      && Array.isArray(state.notifications)
      && Array.isArray(state.workItems)
      && Array.isArray(state.auditEvents)
      && Array.isArray(state.integrationEvents)
      && Array.isArray(state.externalEvents)
      && Array.isArray(state.actionLog),
    )
  }

  function maskBuyer(buyerRef) {
    return buyerRef === fx.declarationPayload.buyerRef
      ? 'Nguyễn H••• M•••'
      : 'Người mua ••••'
  }

  function isMissing(value) {
    return value === null || value === undefined || value === ''
  }

  function reconcileTransactionSources(declaration, source357) {
    const comparisons = [
      ['npid', 'propertyId', 'npid'],
      ['contractNumber', 'contractNumber', 'contractNumber'],
      ['transactionValue', 'transactionValue', 'transactionValue'],
      ['buyerMasked', 'buyerMasked', 'buyerMasked'],
      ['sellerMasked', 'sellerMasked', 'sellerMasked'],
      ['notaryOffice', 'notaryOffice', 'notaryOffice'],
    ]
    const safeDeclaration = isPlainObject(declaration) ? declaration : {}
    const safeSource = isPlainObject(source357) ? source357 : {}
    const fields = comparisons.map(([field, vmlsKey, sourceKey]) => {
      const vmlsValue = safeDeclaration[vmlsKey]
      const source357Value = safeSource[sourceKey]
      let status = 'matched'
      if (isMissing(vmlsValue)) status = 'missing_in_vmls'
      else if (isMissing(source357Value)) status = 'missing_in_357'
      else if (!Object.is(vmlsValue, source357Value)) status = 'mismatched'
      return { field, vmlsValue, source357Value, status }
    })
    const summary = {
      matched: fields.filter(({ status }) => status === 'matched').length,
      mismatched: fields.filter(({ status }) => status === 'mismatched').length,
      missingInVmls: fields.filter(({ status }) => status === 'missing_in_vmls').length,
      missingIn357: fields.filter(({ status }) => status === 'missing_in_357').length,
    }
    return {
      status: summary.matched === fields.length ? 'matched' : 'review_required',
      fields,
      summary,
    }
  }

  const EXTERNAL_EVENT_HISTORY_FIELDS = [
    'id',
    'sequence',
    'source',
    'label',
    'rawStatus',
    'normalizedStatus',
    'sourceUpdatedAt',
    'receivedAt',
  ]

  function hasValidExternalEventHistory(events, milestones = fx.milestones) {
    if (!Array.isArray(events) || events.length > milestones.length) return false
    return events.every((event, index) => {
      const expected = milestones[index]
      return expected && EXTERNAL_EVENT_HISTORY_FIELDS.every((field) => event[field] === expected[field])
    })
  }

  function getNextExternalMilestone(state) {
    if (!isV5State(state) || !state.records.transaction.id) return null
    if (!hasValidExternalEventHistory(state.externalEvents, caseMilestones(state))) return null
    const milestone = caseMilestones(state)[state.externalEvents.length]
    if (!milestone) return null
    return clone({
      sequence: milestone.sequence,
      step: milestone.step,
      id: milestone.id,
      source: milestone.source,
      label: milestone.label,
      sourceUpdatedAt: milestone.sourceUpdatedAt,
    })
  }

  function getUnreadNotificationCount(state, roleId) {
    if (!isV5State(state) || !V5_ROLES.some(({ id }) => id === roleId)) return 0
    if (roleId === 'buyer' && !demoBuyerOwnsTransaction(state)) return 0
    return state.notifications.filter((notification) => (
      notification.recipientRole === roleId && notification.readAt === null
    )).length
  }

  function allowedV5ActionsFor(state, roleId) {
    if (!isV5State(state) || !V5_ROLES.some(({ id }) => id === roleId)) return []
    const allowed = []
    if ((roleId === 'seller' || roleId === 'buyer')
      && fx.requiresPosting
      && !state.records.sellerPosting
      && state.records.representation.status === 'Chưa gửi') {
      allowed.push(V5_ACTIONS.POST_LISTING)
    }
    if (roleId === 'agent' && state.records.representation.status === 'Chưa gửi' && !fx.ownerDeclared
      && (!fx.houseNowOrigin || state.records.incomingListing)) {
      allowed.push(V5_ACTIONS.REQUEST_SELLER_CONFIRMATION)
    }
    if (roleId === 'agent' && fx.houseNowOrigin && !state.records.incomingListing) {
      allowed.push(V5_ACTIONS.SYNC_HOUSENOW_POSTING)
    }
    if (roleId === 'seller' && fx.ownerDeclared && !state.records.ownerDeclaration) {
      allowed.push(V5_ACTIONS.RECORD_OWNER_DECLARATION)
    }
    if (roleId === 'agent'
      && state.records.ownerDeclaration?.brokerStatus === 'Chờ Môi giới xác nhận'
      && state.records.ownerDeclaration.broker?.memberId === AGENT_MEMBER_ID) {
      allowed.push(V5_ACTIONS.CONFIRM_BROKER_PARTICIPATION)
    }
    if (roleId === 'seller' && state.records.representation.status === 'Chờ xác nhận') {
      allowed.push(V5_ACTIONS.CONFIRM_REPRESENTATION, V5_ACTIONS.DECLINE_REPRESENTATION)
    }
    if (roleId === 'agent' && state.records.representation.status === 'Đã từ chối') {
      allowed.push(V5_ACTIONS.REQUEST_REPRESENTATION_AGAIN)
    }
    if (roleId === 'seller' && fx.houseNowOrigin && state.records.listing && !state.records.declaration) {
      allowed.push(V5_ACTIONS.EDIT_HOUSENOW_LISTING)
    }
    if (roleId === 'seller'
      && !fx.houseNowOrigin
      && state.records.representation.status === 'Đã xác nhận'
      && state.records.listing
      && !state.records.listingSharing) {
      allowed.push(V5_ACTIONS.CONFIRM_LISTING_SHARING)
    }
    if (roleId === 'agent'
      && state.records.listingSharing?.status === 'Đã xác nhận'
      && representationCoversDate(state.records.representation, HOUSENOW_PUBLISHED_AT.slice(0, 10))
      && !state.records.houseNowDistribution) {
      allowed.push(V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW)
    }
    if (roleId === 'agent'
      && state.records.listingDistributions
      && !state.records.declaration
      && nextListingSyncAt(state.records.listingDistributions)) {
      allowed.push(V5_ACTIONS.SYNC_LISTING_TO_PLATFORMS)
    }
    if (roleId === 'agent'
      && state.records.representation.status === 'Đã xác nhận'
      && state.records.listing
      && state.records.houseNowDistribution?.status === 'Đã phát hành'
      && state.records.houseNowSnapshot
      && representationCoversDate(
        state.records.representation,
        SUBMITTED_AT.slice(0, 10),
      )
      && !state.records.declaration) {
      allowed.push(V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION)
    }
    if (roleId === 'vmls' && state.records.transaction.id) {
      if (!state.records.transactionSource357) {
        allowed.push(V5_ACTIONS.SYNC_TRANSACTION_FROM_357)
      }
      if (getNextExternalMilestone(state)) {
        allowed.push(V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING)
      }
    }
    if (getUnreadNotificationCount(state, roleId) > 0) {
      allowed.push(V5_ACTIONS.MARK_NOTIFICATION_READ)
    }
    return allowed
  }

  function projectPublicListing(listing) {
    if (!listing) return null
    return clone({
      id: listing.id,
      propertyId: listing.propertyId,
      title: listing.title,
      propertyType: listing.propertyType,
      location: listing.location,
      askingPrice: listing.askingPrice,
      area: listing.area,
      bedrooms: listing.bedrooms,
      status: listing.status,
      provenance: listing.provenance,
    })
  }

  // A HouseNow-origin Tin bán shows only the terms the Người bán left public.
  function hidePublicTerms(listing, hiddenFields) {
    const hidden = { ...listing }
    for (const field of ['askingPrice', 'area', 'bedrooms']) {
      if (hiddenFields.includes(field)) hidden[field] = null
    }
    if (hiddenFields.includes('title')) hidden.title = fx.publicListing.propertyType
    return hidden
  }

  function projectV5Public(state) {
    if (!isV5State(state)) return { dataLabel: 'Dữ liệu HNRE Hà Nội', listings: [] }
    const otherListings = fx === PRIMARY_CASE ? PUBLIC_LISTINGS.filter(({ id }) => id !== fx.listing.id) : []
    // Published terms are the Tin bán's own: the poster's price, area and bedrooms when they posted it.
    const primarySourceListing = state.records.houseNowDistribution?.status === 'Đã phát hành'
      && state.records.houseNowSnapshot
      ? hidePublicTerms({
        ...fx.publicListing,
        ...(state.records.incomingListing ? { title: state.records.incomingListing.content.title } : {}),
        askingPrice: state.records.listing.askingPrice,
        area: state.records.listing.area,
        bedrooms: state.records.listing.bedrooms,
      }, state.records.incomingListing?.hiddenFields ?? [])
      : null
    const listings = primarySourceListing
      ? [primarySourceListing, ...otherListings]
      : otherListings
    return {
      dataLabel: state.dataLabel,
      listings: listings.map(projectPublicListing),
    }
  }

  function projectProperty(property) {
    return clone({
      id: property.id,
      label: property.label,
      type: property.type,
      certificateStatus: property.certificateStatus,
      location: property.location,
      ...(property.registry ? { registry: property.registry } : {}),
    })
  }

  function projectTransaction(transaction) {
    return clone({
      id: transaction.id,
      propertyId: transaction.propertyId,
      listingId: transaction.listingId,
      status: transaction.status,
      createdAt: transaction.createdAt ?? null,
      completedAt: transaction.completedAt,
    })
  }

  function projectCase(processingCase, includeSourceDetails) {
    if (!processingCase) return null
    const projected = {
      source: processingCase.source,
      status: processingCase.status,
      updatedAt: processingCase.updatedAt,
    }
    if (includeSourceDetails) {
      Object.assign(projected, {
        id: processingCase.id,
        transactionId: processingCase.transactionId,
        sourceCaseId: processingCase.sourceCaseId,
        handedOffAt: processingCase.handedOffAt,
        appointmentRef: processingCase.appointmentRef ?? null,
      })
    }
    return clone(projected)
  }

  function projectMaskedDeclaration(declaration, includeDocuments) {
    if (!declaration) return null
    const projected = {
      id: declaration.id,
      listingId: declaration.listingId,
      propertyId: declaration.propertyId,
      transactionValue: declaration.transactionValue,
      contractNumber: declaration.contractNumber,
      contractDate: declaration.contractDate,
      notaryOffice: declaration.notaryOffice,
      sellerMasked: declaration.sellerMasked,
      buyerMasked: declaration.buyerMasked,
      submittedAt: declaration.submittedAt,
      submittedBy: declaration.submittedBy,
    }
    if (includeDocuments) projected.documents = clone(declaration.documents)
    return clone(projected)
  }

  function projectRepresentation(representation, roleId) {
    if (!representation || roleId === 'buyer') return null
    const projected = {
      id: representation.id,
      propertyId: representation.propertyId,
      status: representation.status,
      scope: representation.scope,
      startsOn: representation.startsOn,
      expiresOn: representation.expiresOn,
      requestedAt: representation.requestedAt,
      confirmedAt: representation.confirmedAt,
    }
    if (roleId === 'brokerage') {
      projected.parties = {
        representative: {
          reference: representation.parties.representative.reference,
          maskedName: representation.parties.representative.maskedName,
          organization: representation.parties.representative.organization,
        },
      }
      return clone(projected)
    }
    projected.confirmationChannel = representation.confirmationChannel
    projected.request = clone(representation.request)
    projected.confirmation = clone(representation.confirmation)
    projected.parties = clone(representation.parties)
    return clone(projected)
  }

  function projectExternalEvents(events, roleId) {
    if (roleId === 'vmls') return clone(events)
    return events.map((event) => clone({
      step: event.step,
      source: event.source,
      label: event.label,
      status: event.normalizedStatus,
      normalizedStatus: event.normalizedStatus,
      sourceUpdatedAt: event.sourceUpdatedAt,
      receivedAt: event.receivedAt,
    }))
  }

  // An owner-declared case exists for nobody until the seller declares it; then for the seller,
  // Vận hành, the buyer's usual rules, and the Môi giới (and his Sàn) only when it names him.
  function ownerCaseHiddenFrom(state, roleId) {
    if (!fx.ownerDeclared) return false
    const declaration = state.records.ownerDeclaration
    if (!declaration) return true
    return ['agent', 'brokerage'].includes(roleId) && declaration.broker?.memberId !== AGENT_MEMBER_ID
  }

  function projectV5StateForRole(state, roleId) {
    if (!isV5State(state) || !V5_ROLES.some(({ id }) => id === roleId)) return null
    if (ownerCaseHiddenFrom(state, roleId)) return null
    const canViewSourceDetails = roleId === 'vmls'
    const canViewObligations = roleId !== 'buyer'
    const buyerHasDossier = roleId !== 'buyer'
      || demoBuyerOwnsTransaction(state)
    const projection = {
      roleId,
      caseId: buyerHasDossier ? state.caseId : null,
      dataLabel: state.dataLabel,
      property: buyerHasDossier ? projectProperty(state.records.property) : null,
      propertyHistory: buyerHasDossier ? clone(state.records.propertyHistory) : null,
      listing: buyerHasDossier ? projectPublicListing(state.records.listing) : null,
      listingSharing: buyerHasDossier && roleId !== 'buyer' ? clone(state.records.listingSharing) : null,
      houseNowDistribution: buyerHasDossier && roleId !== 'buyer'
        ? clone(state.records.houseNowDistribution)
        : null,
      listingDistributions: buyerHasDossier && roleId !== 'buyer'
        ? clone(state.records.listingDistributions)
        : null,
      transaction: buyerHasDossier ? projectTransaction(state.records.transaction) : null,
      processing: {
        tax: buyerHasDossier ? projectCase(state.records.taxCase, canViewSourceDetails) : null,
        landRegistry: buyerHasDossier
          ? projectCase(state.records.landRegistryCase, canViewSourceDetails)
          : null,
        financialObligations: canViewObligations ? state.financialObligations.map((obligation) => clone({
          id: obligation.id,
          label: obligation.label,
          status: obligation.status,
          completedAt: obligation.completedAt,
        })) : [],
        externalEvents: buyerHasDossier ? projectExternalEvents(state.externalEvents, roleId) : [],
      },
      notifications: clone(state.notifications.filter(({ recipientRole }) => (
        recipientRole === roleId && buyerHasDossier
      ))),
      workItems: clone(state.workItems.filter(({ ownerRole }) => (
        ownerRole === roleId && buyerHasDossier
      ))),
      unreadCount: getUnreadNotificationCount(state, roleId),
      availableActions: allowedV5ActionsFor(state, roleId),
    }

    const representation = projectRepresentation(state.records.representation, roleId)
    if (representation) projection.representation = representation
    if (roleId === 'seller' && state.records.sellerPosting) projection.sellerPosting = clone(state.records.sellerPosting)
    if (roleId !== 'buyer' && state.records.incomingListing) projection.incomingListing = clone(state.records.incomingListing)
    // The owner's declaration reaches the seller, Vận hành, and the Môi giới (and his Sàn) it names.
    const ownerDeclaration = state.records.ownerDeclaration
    if (ownerDeclaration && (['seller', 'vmls'].includes(roleId)
      || (['agent', 'brokerage'].includes(roleId) && ownerDeclaration.broker?.memberId === AGENT_MEMBER_ID))) {
      projection.ownerDeclaration = clone(ownerDeclaration)
      // The seller sees the declaration he made himself.
      if (roleId === 'seller') projection.declaration = projectMaskedDeclaration(state.records.declaration, false)
    }

    if (roleId === 'agent') {
      projection.houseNowSnapshot = clone(state.records.houseNowSnapshot)
      projection.declaration = clone(state.records.declaration)
    } else if (roleId === 'brokerage') {
      projection.declaration = projectMaskedDeclaration(state.records.declaration, false)
    } else if (roleId === 'vmls') {
      projection.houseNowSnapshot = clone(state.records.houseNowSnapshot)
      projection.declaration = projectMaskedDeclaration(state.records.declaration, true)
      projection.transactionSource357 = clone(state.records.transactionSource357)
      projection.reconciliation = clone(state.records.reconciliation)
      projection.auditEvents = clone(state.auditEvents)
      projection.integrationEvents = clone(state.integrationEvents)
    }

    return projection
  }

  // What HouseNow shows for the Môi giới's linked posting: its content, the broker, and the HNRE
  // verification only once the Người bán confirmed. Carries no Người bán data.
  function projectHouseNowListing(state) {
    const incoming = isV5State(state) ? state.records.incomingListing : null
    if (!incoming) return null
    const representation = state.records.representation
    const verified = representation.status === 'Đã xác nhận' && state.records.houseNowDistribution?.status === 'Đã phát hành'
    return clone({
      houseNowListingId: incoming.houseNowListingId,
      propertyId: incoming.propertyId,
      content: publicHouseNowContent(incoming.content, incoming.hiddenFields),
      broker: { maskedName: incoming.broker.maskedName, organization: incoming.broker.organization },
      postedAt: incoming.postedAt,
      syncedAt: incoming.syncedAt,
      sellerEditedAt: incoming.sellerEditedAt ?? null,
      representationStatus: representation.status,
      verification: verified ? {
        propertyId: incoming.propertyId,
        listingId: state.records.listing.id,
        recordedBy: 'HNRE',
        confirmedAt: representation.confirmedAt,
        startsOn: representation.startsOn,
        expiresOn: representation.expiresOn,
      } : null,
    })
  }

  function createV5InitialState() {
    return {
      version: V5_SCHEMA_VERSION,
      schema: V5_SCHEMA,
      caseId: fx.caseId,
      dataLabel: 'Dữ liệu HNRE Hà Nội',
      records: {
        property: clone(fx.property),
        propertyHistory: clone(fx.history),
        sellerPosting: null,
        incomingListing: null,
        representation: {
          id: fx.representation.id,
          propertyId: fx.representation.propertyId,
          status: 'Chưa gửi',
          confirmationChannel: fx.representation.confirmationChannel,
          allowedScopes: [...fx.representation.allowedScopes],
          scope: null,
          startsOn: null,
          expiresOn: null,
          requestedAt: null,
          confirmedAt: null,
          request: null,
          confirmation: null,
          parties: clone(fx.representation.parties),
        },
        listing: null,
        listingSharing: null,
        houseNowDistribution: null,
        listingDistributions: null,
        houseNowSnapshot: null,
        declaration: null,
        transaction: {
          id: null,
          propertyId: fx.property.id,
          listingId: null,
          status: 'Chờ Tin bán',
          completedAt: null,
        },
        transactionSource357: null,
        reconciliation: null,
        taxCase: null,
        landRegistryCase: null,
        ...(fx.ownerDeclared ? { ownerDeclaration: null } : {}),
      },
      financialObligations: [],
      notifications: [],
      workItems: [],
      auditEvents: [],
      integrationEvents: [],
      externalEvents: [],
      actionLog: [],
    }
  }

  function requestSellerConfirmation(state, action) {
    if (fx.ownerDeclared) return state
    if (action.actor !== 'agent' || !isRepresentationRequestPayload(action.payload)) return state
    if (state.records.representation.status !== 'Chưa gửi' || state.records.listing) return state
    if (fx.houseNowOrigin && !state.records.incomingListing) return state

    const propertyId = action.payload.propertyId.trim().toUpperCase()
    const request = {
      propertyId,
      scope: action.payload.scope,
      startsOn: action.payload.startsOn,
      expiresOn: action.payload.expiresOn,
      requestedAt: REPRESENTATION_REQUESTED_AT,
    }
    const representation = {
      ...state.records.representation,
      status: 'Chờ xác nhận',
      scope: request.scope,
      startsOn: request.startsOn,
      expiresOn: request.expiresOn,
      requestedAt: REPRESENTATION_REQUESTED_AT,
      request,
      confirmation: {
        id: fx.representation.confirmationId,
        requestedAt: REPRESENTATION_REQUESTED_AT,
        confirmedAt: null,
      },
    }

    return {
      ...state,
      records: {
        ...state.records,
        representation,
      },
      notifications: [
        ...state.notifications,
        {
          id: `NOTIF-SELLER-REPRESENTATION-REQUEST${fx.idSuffix}`,
          recipientRole: 'seller',
          type: 'representation_confirmation_requested',
          title: 'Có yêu cầu xác nhận quyền đại diện',
          message: `Môi giới đã gửi yêu cầu xác nhận quyền đại diện cho Bất động sản ${fx.shortName}.`,
          caseId: fx.caseId,
          representationId: representation.id,
          createdAt: REPRESENTATION_REQUESTED_AT,
          readAt: null,
          route: '#/vai-tro/seller/cong-viec',
        },
      ],
      workItems: [
        ...state.workItems,
        {
          id: `WORK-SELLER-CONFIRM-REPRESENTATION${fx.idSuffix}`,
          ownerRole: 'seller',
          type: 'confirm_representation',
          title: 'Xác nhận quyền đại diện',
          instruction: 'Kiểm tra Bất động sản, Môi giới, phạm vi và thời hạn trước khi xác nhận.',
          caseId: fx.caseId,
          representationId: representation.id,
          status: 'open',
          createdAt: REPRESENTATION_REQUESTED_AT,
          resolvedAt: null,
        },
      ],
      auditEvents: [
        ...state.auditEvents,
        {
          id: `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`,
          type: 'representation_confirmation_requested',
          actorRole: 'agent',
          actorOrganization: roleOrganization('agent'),
          reason: 'Gửi yêu cầu xác nhận quyền đại diện đến Người bán',
          targetType: 'Representation',
          targetId: representation.id,
          before: { status: 'Chưa gửi' },
          after: { status: 'Chờ xác nhận' },
          correlationId: representation.id,
          occurredAt: REPRESENTATION_REQUESTED_AT,
        },
      ],
      integrationEvents: [
        ...state.integrationEvents,
        {
          id: `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`,
          type: 'representation_request_sent',
          source: 'HNRE',
          destination: 'seller_account',
          representationId: representation.id,
          correlationId: representation.id,
          occurredAt: REPRESENTATION_REQUESTED_AT,
        },
      ],
      actionLog: [...state.actionLog, clone({
        ...action,
        payload: {
          propertyId,
          scope: action.payload.scope,
          startsOn: action.payload.startsOn,
          expiresOn: action.payload.expiresOn,
        },
      })],
    }
  }

  // The case's Tin bán as HNRE creates it, carrying the poster's terms when the owner posted it.
  function createdListing(posting, incoming = null) {
    return {
      ...clone(fx.listing),
      ...(incoming ? {
        askingPrice: { value: incoming.content.askingPrice, currency: 'VND' },
        area: { value: incoming.content.area, unit: 'm²' },
        ...(incoming.content.bedrooms === undefined ? {} : { bedrooms: incoming.content.bedrooms }),
      } : {}),
      ...(posting ? {
        askingPrice: { value: posting.askingPrice, currency: 'VND' },
        area: { value: posting.landArea, unit: 'm²' },
        builtArea: { value: posting.builtArea, unit: 'm²' },
        bedrooms: posting.bedrooms,
      } : {}),
      status: 'Đã khởi tạo',
      createdAt: REPRESENTATION_CONFIRMED_AT,
    }
  }

  // The owner puts an unposted property up for sale. `public` lists it on Tin bán for any Môi giới
  // to register; `assign` grants the named Môi giới selling rights at once, records the sharing
  // choices and creates the Tin bán, so the Môi giới can publish it to HouseNow next.
  function postListing(state, action) {
    if (!['seller', 'buyer'].includes(action.actor) || !isPostingPayload(action.payload)) return state
    if (!fx.requiresPosting || state.records.sellerPosting || state.records.representation.status !== 'Chưa gửi') return state

    const payload = action.payload
    const sellerPosting = {
      mode: payload.mode,
      postedBy: action.actor,
      postedAt: LISTING_POSTED_AT,
      askingPrice: payload.askingPrice,
      landArea: payload.landArea,
      builtArea: payload.builtArea,
      bedrooms: payload.bedrooms,
    }
    const audit = (type, reason, targetType, targetId, before, after, occurredAt, offset = 0) => ({
      id: `AUDIT-V5-${String(state.auditEvents.length + 1 + offset).padStart(3, '0')}`,
      type,
      actorRole: action.actor,
      actorOrganization: roleOrganization(action.actor),
      actorContext: roleAccountContext(action.actor),
      reason,
      targetType,
      targetId,
      before,
      after,
      correlationId: targetId,
      occurredAt,
    })
    const postedAudit = audit('listing_posted', payload.mode === 'public'
      ? 'Người bán đăng Bất động sản công khai để Môi giới đăng ký quyền bán'
      : 'Người bán đăng Bất động sản và giao quyền bán trực tiếp cho Môi giới',
    'Property', fx.property.id, { posted: false }, { posted: true, mode: payload.mode }, LISTING_POSTED_AT)

    if (payload.mode === 'public') {
      return {
        ...state,
        records: { ...state.records, sellerPosting },
        auditEvents: [...state.auditEvents, postedAudit],
        actionLog: [...state.actionLog, clone(action)],
      }
    }

    const request = {
      propertyId: fx.property.id,
      scope: payload.scope,
      startsOn: payload.startsOn,
      expiresOn: payload.expiresOn,
      requestedAt: REPRESENTATION_REQUESTED_AT,
    }
    const representation = {
      ...state.records.representation,
      status: 'Đã xác nhận',
      scope: request.scope,
      startsOn: request.startsOn,
      expiresOn: request.expiresOn,
      requestedAt: REPRESENTATION_REQUESTED_AT,
      confirmedAt: REPRESENTATION_CONFIRMED_AT,
      request,
      confirmation: {
        id: fx.representation.confirmationId,
        requestedAt: REPRESENTATION_REQUESTED_AT,
        confirmedAt: REPRESENTATION_CONFIRMED_AT,
      },
    }
    const listing = createdListing(sellerPosting)
    const listingSharing = {
      listingId: listing.id,
      status: 'Đã xác nhận',
      visibleGroups: [...payload.visibleGroups],
      details: clone(payload.details),
      confirmedAt: LISTING_SHARING_CONFIRMED_AT,
      confirmedBy: 'seller',
    }
    const integration = (offset, event) => ({
      id: `INTEGRATION-V5-${String(state.integrationEvents.length + 1 + offset).padStart(3, '0')}`,
      ...event,
    })

    return {
      ...state,
      records: {
        ...state.records,
        sellerPosting,
        representation,
        listing,
        listingSharing,
        transaction: {
          ...state.records.transaction,
          listingId: listing.id,
          status: 'Chờ phát hành HouseNow',
        },
      },
      notifications: [...state.notifications, {
        id: `NOTIF-AGENT-DIRECT-ASSIGNMENT${fx.idSuffix}`,
        recipientRole: 'agent',
        type: 'representation_assigned',
        title: 'Người bán giao quyền bán trực tiếp',
        message: `Người bán đã giao quyền bán Bất động sản ${fx.shortName} cho bạn và xác nhận thông tin chia sẻ. Đăng Tin bán lên HouseNow.`,
        caseId: fx.caseId,
        representationId: representation.id,
        createdAt: REPRESENTATION_CONFIRMED_AT,
        readAt: null,
        route: '#/vai-tro/agent/bat-dong-san',
      }],
      auditEvents: [
        ...state.auditEvents,
        postedAudit,
        audit('representation_assigned', 'Người bán giao quyền đại diện trực tiếp, không qua đề nghị của Môi giới',
          'Representation', representation.id, { status: 'Chưa gửi' }, { status: 'Đã xác nhận', listingId: listing.id }, REPRESENTATION_CONFIRMED_AT, 1),
        audit('listing_sharing_confirmed', 'Người bán xác nhận thông tin được chia sẻ khi đăng Tin bán',
          'Listing', listing.id, { status: 'Chưa xác nhận' }, { status: 'Đã xác nhận', visibleGroups: [...listingSharing.visibleGroups] }, LISTING_SHARING_CONFIRMED_AT, 2),
      ],
      integrationEvents: [
        ...state.integrationEvents,
        integration(0, {
          type: 'representation_assigned',
          source: 'seller_account',
          destination: 'HNRE',
          representationId: representation.id,
          correlationId: representation.id,
          occurredAt: REPRESENTATION_CONFIRMED_AT,
        }),
        integration(1, {
          type: 'listing_created',
          source: 'HNRE',
          destination: 'HNRE',
          listingId: listing.id,
          representationId: representation.id,
          correlationId: representation.id,
          occurredAt: REPRESENTATION_CONFIRMED_AT,
        }),
      ],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function confirmRepresentation(state, action) {
    if (action.actor !== 'seller' || !isRepresentationConfirmationPayload(action.payload)) return state
    if (state.records.representation.status !== 'Chờ xác nhận' || state.records.listing) return state
    if (fx.houseNowOrigin) return confirmHouseNowRepresentation(state, action)

    const representation = {
      ...state.records.representation,
      status: 'Đã xác nhận',
      confirmedAt: REPRESENTATION_CONFIRMED_AT,
      confirmation: {
        ...state.records.representation.confirmation,
        confirmedAt: REPRESENTATION_CONFIRMED_AT,
      },
    }
    const listing = createdListing(state.records.sellerPosting)
    const auditId = `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`
    const nextIntegrationSequence = state.integrationEvents.length + 1

    return {
      ...state,
      records: {
        ...state.records,
        representation,
        listing,
        transaction: {
          ...state.records.transaction,
          listingId: listing.id,
          status: 'Chờ xác nhận thông tin chia sẻ',
        },
      },
      notifications: [
        ...state.notifications.map((notification) => (
          notification.id === `NOTIF-SELLER-REPRESENTATION-REQUEST${fx.idSuffix}` && !notification.readAt
            ? { ...notification, readAt: REPRESENTATION_CONFIRMED_AT }
            : notification
        )),
        {
          id: `NOTIF-SELLER-LISTING-SHARING${fx.idSuffix}`,
          recipientRole: 'seller',
          caseId: state.caseId,
          listingId: listing.id,
          title: 'Cần xác nhận thông tin chia sẻ',
          message: 'Kiểm tra phạm vi thông tin của Tin bán trước khi Môi giới phát hành lên HouseNow.',
          route: '#/vai-tro/seller/cong-viec',
          createdAt: REPRESENTATION_CONFIRMED_AT,
          readAt: null,
        },
      ],
      workItems: [
        ...state.workItems.map((item) => (
          item.id === `WORK-SELLER-CONFIRM-REPRESENTATION${fx.idSuffix}`
            ? { ...item, status: 'resolved', resolvedAt: REPRESENTATION_CONFIRMED_AT }
            : item
        )),
        {
          id: `WORK-SELLER-CONFIRM-LISTING-SHARING${fx.idSuffix}`,
          ownerRole: 'seller',
          caseId: state.caseId,
          listingId: listing.id,
          label: 'Xác nhận thông tin chia sẻ của Tin bán',
          status: 'open',
          resolution: 'Cần xác nhận trong HNRE',
          createdAt: REPRESENTATION_CONFIRMED_AT,
          resolvedAt: null,
        },
      ],
      auditEvents: [
        ...state.auditEvents,
        {
          id: auditId,
          type: 'representation_confirmed',
          actorRole: 'seller',
          actorOrganization: roleOrganization('seller'),
          actorContext: roleAccountContext('seller'),
          reason: 'Người bán xác nhận phạm vi và thời hạn quyền đại diện',
          targetType: 'Representation',
          targetId: representation.id,
          before: { status: 'Chờ xác nhận' },
          after: { status: 'Đã xác nhận', listingId: listing.id },
          correlationId: representation.id,
          occurredAt: REPRESENTATION_CONFIRMED_AT,
        },
      ],
      integrationEvents: [
        ...state.integrationEvents,
        {
          id: `INTEGRATION-V5-${String(nextIntegrationSequence).padStart(3, '0')}`,
          type: 'representation_confirmation_received',
          source: 'seller_account',
          destination: 'HNRE',
          representationId: representation.id,
          correlationId: representation.id,
          occurredAt: REPRESENTATION_CONFIRMED_AT,
        },
        {
          id: `INTEGRATION-V5-${String(nextIntegrationSequence + 1).padStart(3, '0')}`,
          type: 'listing_created',
          source: 'HNRE',
          destination: 'HNRE',
          listingId: listing.id,
          representationId: representation.id,
          correlationId: representation.id,
          occurredAt: REPRESENTATION_CONFIRMED_AT,
        },
      ],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  // The Môi giới's HouseNow posting arrives in HNRE, linked to the existing Property by its NPID.
  // It creates no new Property and no Tin bán: the Môi giới asks the Người bán for representation next.
  function syncHouseNowPosting(state, action) {
    if (action.actor !== 'agent' || !fx.houseNowOrigin || !isHouseNowPostingPayload(action.payload)) return state
    if (state.records.incomingListing || state.records.representation.status !== 'Chưa gửi') return state

    const incomingListing = {
      houseNowListingId: action.payload.houseNowListingId,
      propertyId: fx.property.id,
      content: clone(action.payload.content),
      broker: clone(fx.representation.parties.representative),
      postedAt: HOUSENOW_POSTED_AT,
      syncedAt: HOUSENOW_SYNCED_AT,
    }
    return {
      ...state,
      records: { ...state.records, incomingListing },
      notifications: [...state.notifications, {
        id: `NOTIF-AGENT-HOUSENOW-SYNCED${fx.idSuffix}`,
        recipientRole: 'agent',
        type: 'housenow_listing_synced',
        title: 'Tin đăng HouseNow đã đồng bộ với HNRE',
        message: `Tin ${incomingListing.houseNowListingId} đã liên kết với hồ sơ ${fx.property.id}. Gửi yêu cầu quyền đại diện đến Người bán.`,
        caseId: fx.caseId,
        createdAt: HOUSENOW_SYNCED_AT,
        readAt: null,
        route: `#/vai-tro/agent/ho-so/${fx.property.id}`,
      }],
      auditEvents: [...state.auditEvents, {
        id: `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`,
        type: 'housenow_listing_synced',
        actorRole: 'agent',
        actorOrganization: roleOrganization('agent'),
        reason: 'Môi giới đăng tin trên HouseNow có Mã định danh BĐS; tin đăng được liên kết với hồ sơ Bất động sản',
        targetType: 'Property',
        targetId: fx.property.id,
        before: { incomingListing: null },
        after: { houseNowListingId: incomingListing.houseNowListingId },
        correlationId: incomingListing.houseNowListingId,
        occurredAt: HOUSENOW_SYNCED_AT,
      }],
      integrationEvents: [...state.integrationEvents, {
        id: `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`,
        type: 'housenow_listing_received',
        source: 'HouseNow',
        destination: 'HNRE',
        sourceKey: incomingListing.houseNowListingId,
        propertyId: fx.property.id,
        correlationId: incomingListing.houseNowListingId,
        occurredAt: HOUSENOW_SYNCED_AT,
      }],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  // After confirming, the Người bán may correct what the Môi giới entered. The Người bán's values
  // replace the posting's content on HNRE and HouseNow, and the Tin bán's price, area and bedrooms.
  // Edits stop once the transaction is declared.
  // `hiddenFields` lists what the Người bán keeps off the public listing; edits saved before the
  // choice existed carry only `content` and keep everything public.
  function isHouseNowEditPayload(payload) {
    const hiddenFields = payload?.hiddenFields
    return (hasExactKeys(payload, ['content']) || hasExactKeys(payload, ['content', 'hiddenFields']))
      && isHouseNowContent(payload.content)
      && (hiddenFields === undefined || (
        Array.isArray(hiddenFields)
        && new Set(hiddenFields).size === hiddenFields.length
        && hiddenFields.every((field) => HOUSENOW_HIDEABLE_FIELDS.includes(field))
      ))
  }

  function editHouseNowListing(state, action) {
    if (action.actor !== 'seller' || !fx.houseNowOrigin || !isHouseNowEditPayload(action.payload)) return state
    const incoming = state.records.incomingListing
    if (!incoming || !state.records.listing || state.records.declaration) return state
    const hiddenFields = HOUSENOW_HIDEABLE_FIELDS.filter((field) => action.payload.hiddenFields?.includes(field))
    if (JSON.stringify(incoming.content) === JSON.stringify(action.payload.content)
      && JSON.stringify(incoming.hiddenFields ?? []) === JSON.stringify(hiddenFields)) return state

    const editCount = (incoming.sellerEditCount ?? 0) + 1
    const editedAt = vietnamTimestamp(Date.parse(REPRESENTATION_CONFIRMED_AT) + editCount * SELLER_EDIT_STEP_MS)
    const content = clone(action.payload.content)
    const listing = {
      ...state.records.listing,
      askingPrice: { value: content.askingPrice, currency: 'VND' },
      area: { value: content.area, unit: 'm²' },
      ...(content.bedrooms === undefined ? {} : { bedrooms: content.bedrooms }),
    }
    return {
      ...state,
      records: {
        ...state.records,
        incomingListing: { ...incoming, content, hiddenFields, sellerEditedAt: editedAt, sellerEditCount: editCount },
        listing,
        houseNowSnapshot: { ...state.records.houseNowSnapshot, payload: { ...state.records.houseNowSnapshot.payload, askingPrice: listing.askingPrice } },
      },
      notifications: [...state.notifications, {
        id: `NOTIF-AGENT-HOUSENOW-EDITED-${editCount}${fx.idSuffix}`,
        recipientRole: 'agent',
        type: 'housenow_listing_edited',
        title: 'Người bán đã chỉnh sửa tin đăng',
        message: `Thông tin tin ${incoming.houseNowListingId} trên HouseNow và HNRE đã cập nhật theo Người bán.`,
        caseId: fx.caseId,
        createdAt: editedAt,
        readAt: null,
        route: `#/vai-tro/agent/ho-so/${fx.property.id}`,
      }],
      auditEvents: [...state.auditEvents, {
        id: `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`,
        type: 'housenow_listing_edited',
        actorRole: 'seller',
        actorOrganization: roleOrganization('seller'),
        actorContext: roleAccountContext('seller'),
        reason: 'Người bán chỉnh sửa thông tin tin đăng sau khi xác nhận quyền đại diện',
        targetType: 'Listing',
        targetId: listing.id,
        before: { content: incoming.content, hiddenFields: incoming.hiddenFields ?? [] },
        after: { content, hiddenFields },
        correlationId: incoming.houseNowListingId,
        occurredAt: editedAt,
      }],
      integrationEvents: [...state.integrationEvents, {
        id: `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`,
        type: 'housenow_listing_updated',
        source: 'HNRE',
        destination: 'HouseNow',
        sourceKey: incoming.houseNowListingId,
        listingId: listing.id,
        correlationId: incoming.houseNowListingId,
        occurredAt: editedAt,
      }],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  // HouseNow-origin case: the Người bán's confirmation issues the PLID and links the Tin bán to the
  // HouseNow posting it came from, which then shows the verified-representation badge. The posting
  // is already public, so there is no separate sharing confirmation or publication step.
  function confirmHouseNowRepresentation(state, action) {
    const incoming = state.records.incomingListing
    const representation = {
      ...state.records.representation,
      status: 'Đã xác nhận',
      confirmedAt: REPRESENTATION_CONFIRMED_AT,
      confirmation: { ...state.records.representation.confirmation, confirmedAt: REPRESENTATION_CONFIRMED_AT },
    }
    const listing = { ...createdListing(null, incoming), status: 'Đã phát hành' }
    const houseNowDistribution = {
      id: `DIST-HN-${fx.listing.id}`,
      listingId: listing.id,
      channel: 'HouseNow',
      status: 'Đã phát hành',
      sentAt: REPRESENTATION_CONFIRMED_AT,
      acknowledgedAt: REPRESENTATION_CONFIRMED_AT,
      externalListingId: incoming.houseNowListingId,
    }
    const integration = (offset, event) => ({
      id: `INTEGRATION-V5-${String(state.integrationEvents.length + 1 + offset).padStart(3, '0')}`,
      ...event,
    })
    return {
      ...state,
      records: {
        ...state.records,
        representation,
        listing,
        houseNowDistribution,
        listingDistributions: [platformListing('housenow', REPRESENTATION_CONFIRMED_AT)],
        houseNowSnapshot: { ...fx.snapshot, payload: { ...fx.snapshot.payload, askingPrice: listing.askingPrice } },
        transaction: { ...state.records.transaction, listingId: listing.id, status: 'Chờ khai báo' },
      },
      notifications: [
        ...state.notifications.map((notification) => (
          notification.id === `NOTIF-SELLER-REPRESENTATION-REQUEST${fx.idSuffix}` && !notification.readAt
            ? { ...notification, readAt: REPRESENTATION_CONFIRMED_AT }
            : notification
        )),
        {
          id: `NOTIF-AGENT-REPRESENTATION-CONFIRMED${fx.idSuffix}`,
          recipientRole: 'agent',
          type: 'representation_confirmed',
          title: 'Người bán đã xác nhận quyền đại diện',
          message: `HNRE đã cấp ${listing.id} và gắn huy hiệu xác thực cho tin ${incoming.houseNowListingId} trên HouseNow.`,
          caseId: fx.caseId,
          representationId: representation.id,
          createdAt: REPRESENTATION_CONFIRMED_AT,
          readAt: null,
          route: `#/vai-tro/agent/ho-so/${fx.property.id}`,
        },
      ],
      workItems: state.workItems.map((item) => (
        item.id === `WORK-SELLER-CONFIRM-REPRESENTATION${fx.idSuffix}`
          ? { ...item, status: 'resolved', resolvedAt: REPRESENTATION_CONFIRMED_AT }
          : item
      )),
      auditEvents: [...state.auditEvents, {
        id: `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`,
        type: 'representation_confirmed',
        actorRole: 'seller',
        actorOrganization: roleOrganization('seller'),
        actorContext: roleAccountContext('seller'),
        reason: 'Người bán xác nhận quyền đại diện cho tin đăng HouseNow',
        targetType: 'Representation',
        targetId: representation.id,
        before: { status: 'Chờ xác nhận' },
        after: { status: 'Đã xác nhận', listingId: listing.id, houseNowListingId: incoming.houseNowListingId },
        correlationId: representation.id,
        occurredAt: REPRESENTATION_CONFIRMED_AT,
      }],
      integrationEvents: [
        ...state.integrationEvents,
        integration(0, {
          type: 'representation_confirmation_received',
          source: 'seller_account',
          destination: 'HNRE',
          representationId: representation.id,
          correlationId: representation.id,
          occurredAt: REPRESENTATION_CONFIRMED_AT,
        }),
        integration(1, {
          type: 'listing_created',
          source: 'HNRE',
          destination: 'HNRE',
          listingId: listing.id,
          representationId: representation.id,
          correlationId: representation.id,
          occurredAt: REPRESENTATION_CONFIRMED_AT,
        }),
        integration(2, {
          type: 'housenow_representation_verified',
          source: 'HNRE',
          destination: 'HouseNow',
          listingId: listing.id,
          externalListingId: incoming.houseNowListingId,
          correlationId: incoming.houseNowListingId,
          occurredAt: REPRESENTATION_CONFIRMED_AT,
        }),
      ],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function confirmListingSharing(state, action) {
    if (action.actor !== 'seller' || fx.houseNowOrigin || !isListingSharingPayload(action.payload)) return state
    if (state.records.representation.status !== 'Đã xác nhận'
      || !state.records.listing
      || state.records.listingSharing) return state

    const listingSharing = {
      listingId: state.records.listing.id,
      status: 'Đã xác nhận',
      visibleGroups: [...action.payload.visibleGroups],
      details: clone(action.payload.details),
      confirmedAt: LISTING_SHARING_CONFIRMED_AT,
      confirmedBy: 'seller',
    }
    const auditId = `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`
    const integrationId = `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`

    return {
      ...state,
      records: {
        ...state.records,
        listingSharing,
        transaction: { ...state.records.transaction, status: 'Chờ phát hành HouseNow' },
      },
      notifications: state.notifications.map((notification) => (
        notification.id === `NOTIF-SELLER-LISTING-SHARING${fx.idSuffix}` && !notification.readAt
          ? { ...notification, readAt: LISTING_SHARING_CONFIRMED_AT }
          : notification
      )),
      workItems: state.workItems.map((item) => (
        item.id === `WORK-SELLER-CONFIRM-LISTING-SHARING${fx.idSuffix}`
          ? { ...item, status: 'resolved', resolution: 'Đã xác nhận', resolvedAt: LISTING_SHARING_CONFIRMED_AT }
          : item
      )),
      auditEvents: [...state.auditEvents, {
        id: auditId,
        type: 'listing_sharing_confirmed',
        actorRole: 'seller',
        actorOrganization: roleOrganization('seller'),
        actorContext: roleAccountContext('seller'),
        reason: 'Người bán xác nhận thông tin được chia sẻ của Tin bán',
        targetType: 'Listing',
        targetId: state.records.listing.id,
        before: { status: 'Chờ xác nhận' },
        after: { status: 'Đã xác nhận', visibleGroups: [...listingSharing.visibleGroups] },
        correlationId: state.records.listing.id,
        occurredAt: LISTING_SHARING_CONFIRMED_AT,
      }],
      integrationEvents: [...state.integrationEvents, {
        id: integrationId,
        type: 'listing_sharing_confirmation_received',
        source: 'seller_account',
        destination: 'HNRE',
        listingId: state.records.listing.id,
        correlationId: state.records.listing.id,
        occurredAt: LISTING_SHARING_CONFIRMED_AT,
      }],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function declineRepresentation(state, action) {
    if (action.actor !== 'seller' || !hasExactKeys(action.payload, [])) return state
    if (state.records.representation.status !== 'Chờ xác nhận' || state.records.listing) return state

    const representation = { ...state.records.representation, status: 'Đã từ chối' }
    const agentNotificationId = `NOTIF-AGENT-REPRESENTATION-DECLINED${fx.idSuffix}`
    const agentNotification = {
      id: agentNotificationId,
      recipientRole: 'agent',
      type: 'representation_declined',
      title: 'Người bán từ chối cấp quyền đại diện',
      message: `Người bán chưa đồng ý cấp quyền đại diện cho Bất động sản ${fx.shortName}. Trao đổi lại và gửi yêu cầu mới.`,
      caseId: fx.caseId,
      representationId: representation.id,
      createdAt: REPRESENTATION_DECLINED_AT,
      readAt: null,
      route: '#/vai-tro/agent/cong-viec',
    }
    const hadAgentNotification = state.notifications.some(({ id }) => id === agentNotificationId)

    return {
      ...state,
      records: { ...state.records, representation },
      notifications: [
        ...state.notifications.map((notification) => {
          if (notification.id === agentNotificationId) return agentNotification
          return notification.id === `NOTIF-SELLER-REPRESENTATION-REQUEST${fx.idSuffix}` && !notification.readAt
            ? { ...notification, readAt: REPRESENTATION_DECLINED_AT }
            : notification
        }),
        ...(hadAgentNotification ? [] : [agentNotification]),
      ],
      workItems: state.workItems.map((item) => (
        item.id === `WORK-SELLER-CONFIRM-REPRESENTATION${fx.idSuffix}`
          ? { ...item, status: 'resolved', resolvedAt: REPRESENTATION_DECLINED_AT }
          : item
      )),
      auditEvents: [...state.auditEvents, {
        id: `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`,
        type: 'representation_declined',
        actorRole: 'seller',
        actorOrganization: roleOrganization('seller'),
        actorContext: roleAccountContext('seller'),
        reason: 'Người bán từ chối cấp quyền đại diện',
        targetType: 'Representation',
        targetId: representation.id,
        before: { status: 'Chờ xác nhận' },
        after: { status: 'Đã từ chối' },
        correlationId: representation.id,
        occurredAt: REPRESENTATION_DECLINED_AT,
      }],
      integrationEvents: [...state.integrationEvents, {
        id: `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`,
        type: 'representation_declined',
        source: 'seller_account',
        destination: 'HNRE',
        representationId: representation.id,
        correlationId: representation.id,
        occurredAt: REPRESENTATION_DECLINED_AT,
      }],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  // Sends the same request (property, scope, term) back to the Seller.
  function requestRepresentationAgain(state, action) {
    if (action.actor !== 'agent' || !hasExactKeys(action.payload, [])) return state
    if (state.records.representation.status !== 'Đã từ chối') return state

    const representation = { ...state.records.representation, status: 'Chờ xác nhận' }
    return {
      ...state,
      records: { ...state.records, representation },
      notifications: state.notifications.map((notification) => {
        if (notification.id === `NOTIF-AGENT-REPRESENTATION-DECLINED${fx.idSuffix}` && !notification.readAt) {
          return { ...notification, readAt: REPRESENTATION_REREQUESTED_AT }
        }
        if (notification.id === `NOTIF-SELLER-REPRESENTATION-REQUEST${fx.idSuffix}`) {
          return {
            ...notification,
            title: 'Môi giới gửi lại yêu cầu xác nhận quyền đại diện',
            message: `Môi giới đề nghị bạn xem xét lại quyền đại diện cho Bất động sản ${fx.shortName}.`,
            createdAt: REPRESENTATION_REREQUESTED_AT,
            readAt: null,
          }
        }
        return notification
      }),
      workItems: state.workItems.map((item) => (
        item.id === `WORK-SELLER-CONFIRM-REPRESENTATION${fx.idSuffix}`
          ? { ...item, status: 'open', resolvedAt: null }
          : item
      )),
      auditEvents: [...state.auditEvents, {
        id: `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`,
        type: 'representation_requested_again',
        actorRole: 'agent',
        actorOrganization: roleOrganization('agent'),
        actorContext: roleAccountContext('agent'),
        reason: 'Môi giới gửi lại yêu cầu xác nhận quyền đại diện',
        targetType: 'Representation',
        targetId: representation.id,
        before: { status: 'Đã từ chối' },
        after: { status: 'Chờ xác nhận' },
        correlationId: representation.id,
        occurredAt: REPRESENTATION_REREQUESTED_AT,
      }],
      integrationEvents: [...state.integrationEvents, {
        id: `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`,
        type: 'representation_request_sent',
        source: 'HNRE',
        destination: 'seller_account',
        representationId: representation.id,
        correlationId: representation.id,
        occurredAt: REPRESENTATION_REREQUESTED_AT,
      }],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function publishListingToHouseNow(state, action) {
    if (action.actor !== 'agent' || !isHouseNowPublicationPayload(action.payload)) return state
    if (!state.records.listing
      || state.records.listingSharing?.status !== 'Đã xác nhận'
      || !representationCoversDate(state.records.representation, HOUSENOW_PUBLISHED_AT.slice(0, 10))
      || state.records.houseNowDistribution
      || state.records.houseNowSnapshot) return state

    const platforms = [...(action.payload.platforms ?? ['housenow'])]
    const listing = { ...state.records.listing, status: 'Đã phát hành' }
    const houseNowDistribution = {
      id: `DIST-HN-${fx.listing.id}`,
      listingId: listing.id,
      channel: 'HouseNow',
      status: 'Đã phát hành',
      sentAt: HOUSENOW_PUBLISHED_AT,
      acknowledgedAt: HOUSENOW_PUBLISHED_AT,
      externalListingId: fx.snapshot.externalListingId,
    }
    const auditId = `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`
    const integrationId = `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`

    return {
      ...state,
      records: {
        ...state.records,
        listing,
        houseNowDistribution,
        listingDistributions: platforms.map((platform) => platformListing(platform, HOUSENOW_PUBLISHED_AT)),
        houseNowSnapshot: state.records.sellerPosting
          ? { ...fx.snapshot, payload: { ...fx.snapshot.payload, askingPrice: listing.askingPrice } }
          : fx.snapshot,
        transaction: { ...state.records.transaction, status: 'Chờ khai báo' },
      },
      auditEvents: [...state.auditEvents, {
        id: auditId,
        type: 'listing_published_to_housenow',
        actorRole: 'agent',
        actorOrganization: roleOrganization('agent'),
        reason: 'Môi giới phát hành Tin bán lên các nền tảng tin đăng theo phạm vi Người bán đã xác nhận',
        targetType: 'Listing',
        targetId: listing.id,
        before: { status: 'Đã khởi tạo' },
        after: { status: 'Đã phát hành', channel: 'HouseNow', platforms },
        correlationId: listing.id,
        occurredAt: HOUSENOW_PUBLISHED_AT,
      }],
      integrationEvents: [...state.integrationEvents, {
        id: integrationId,
        type: 'housenow_listing_published',
        source: 'HNRE',
        destination: 'HouseNow',
        listingId: listing.id,
        externalListingId: fx.snapshot.externalListingId,
        correlationId: listing.id,
        occurredAt: HOUSENOW_PUBLISHED_AT,
      }],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  // Pushes the Tin bán's current information to every platform it is posted on.
  function syncListingToPlatforms(state, action) {
    if (action.actor !== 'agent'
      || !hasExactKeys(action.payload, ['listingId'])
      || action.payload.listingId !== state.records.listing?.id
      || !state.records.listingDistributions
      || state.records.declaration) return state
    const syncedAt = nextListingSyncAt(state.records.listingDistributions)
    if (!syncedAt) return state
    const platforms = state.records.listingDistributions.map(({ platform }) => platform)
    const listingId = state.records.listing.id

    return {
      ...state,
      records: {
        ...state.records,
        listingDistributions: platforms.map((platform) => platformListing(platform, syncedAt)),
      },
      auditEvents: [...state.auditEvents, {
        id: `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`,
        type: 'listing_synced_to_platforms',
        actorRole: 'agent',
        actorOrganization: roleOrganization('agent'),
        reason: 'Môi giới đồng bộ thông tin Tin bán lên các nền tảng tin đăng',
        targetType: 'Listing',
        targetId: listingId,
        before: { updatedAt: state.records.listingDistributions[0].updatedAt },
        after: { updatedAt: syncedAt, platforms },
        correlationId: listingId,
        occurredAt: syncedAt,
      }],
      integrationEvents: [...state.integrationEvents, {
        id: `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`,
        type: 'listing_platforms_synced',
        source: 'HNRE',
        destination: platforms.join(','),
        listingId,
        correlationId: listingId,
        occurredAt: syncedAt,
      }],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function submitTransactionDeclaration(state, action) {
    if (action.actor !== 'agent' || !isDeclarationPayload(action.payload)) return state
    if (state.records.declaration || state.records.transaction.id) return state
    if (state.records.representation.status !== 'Đã xác nhận'
      || !state.records.listing
      || (state.records.listingSharing?.status !== 'Đã xác nhận' && !fx.houseNowOrigin)
      || state.records.houseNowDistribution?.status !== 'Đã phát hành'
      || !state.records.houseNowSnapshot) return state

    const payload = clone(action.payload)
    if (!representationSupportsDeclaration(state.records.representation, payload)) return state
    const listing = state.records.listing
    if (
      listing.id !== payload.listingId
      || listing.propertyId !== state.records.property.id
      || !isNonEmptyString(listing.seller?.reference)
      || !isNonEmptyString(listing.seller?.maskedName)
    ) return state
    const declaration = {
      id: fx.declarationId,
      listingId: listing.id,
      propertyId: listing.propertyId,
      sellerRef: listing.seller.reference,
      sellerMasked: listing.seller.maskedName,
      buyerRef: payload.buyerRef,
      buyerMasked: maskBuyer(payload.buyerRef),
      transactionValue: payload.transactionValue,
      contractNumber: payload.contractNumber,
      contractDate: payload.contractDate,
      notaryOffice: payload.notaryOffice,
      documents: payload.documents,
      submittedBy: 'agent',
      submittedAt: SUBMITTED_AT,
    }

    return {
      ...state,
      records: {
        ...state.records,
        declaration,
        transaction: {
          ...state.records.transaction,
          id: TRANSACTION_ID,
          status: 'Đã khai báo giao dịch',
          createdAt: SUBMITTED_AT,
        },
        landRegistryCase: {
          id: `LAND-CASE-${TRANSACTION_ID}`,
          transactionId: TRANSACTION_ID,
          source: 'landRegistry',
          sourceCaseId: null,
          status: 'Đã chuyển hồ sơ',
          handedOffAt: SUBMITTED_AT,
          updatedAt: SUBMITTED_AT,
        },
      },
      financialObligations: [
        {
          id: 'personal_income_tax',
          label: 'Thuế TNCN',
          status: 'Chờ thông báo',
          completedAt: null,
        },
        {
          id: 'registration_fee',
          label: 'Lệ phí trước bạ',
          status: 'Chờ thông báo',
          completedAt: null,
        },
      ],
      auditEvents: [
        ...state.auditEvents,
        {
          id: `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`,
          type: 'transaction_declaration_submitted',
          actorRole: 'agent',
          actorOrganization: roleOrganization('agent'),
          reason: 'Khai báo giao dịch đã công chứng',
          targetType: 'TransactionDeclaration',
          targetId: declaration.id,
          before: null,
          after: {
            declarationId: declaration.id,
            transactionId: TRANSACTION_ID,
            transactionStatus: 'Đã khai báo giao dịch',
          },
          correlationId: TRANSACTION_ID,
          occurredAt: SUBMITTED_AT,
        },
      ],
      integrationEvents: [
        ...state.integrationEvents,
        {
          id: `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`,
          type: 'land_registry_handoff_created',
          source: 'HNRE',
          destination: 'landRegistry',
          transactionId: TRANSACTION_ID,
          correlationId: TRANSACTION_ID,
          occurredAt: SUBMITTED_AT,
        },
      ],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function syncTransactionFrom357(state, action) {
    if (action.actor !== 'vmls' || !is357Payload(action.payload)) return state
    if (!state.records.declaration || state.records.transactionSource357) return state
    const receivedAt = source357ReceivedAt(state)

    const transactionSource357 = {
      ...clone(action.payload),
      source: '357',
      receivedAt: receivedAt,
    }
    const result = reconcileTransactionSources(state.records.declaration, transactionSource357)
    const reconciliation = {
      id: `RECON-${fx.transactionId}-357`,
      ...result,
      reconciledAt: receivedAt,
    }
    const auditId = `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`
    const integrationId = `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`

    return {
      ...state,
      records: {
        ...state.records,
        transactionSource357,
        reconciliation,
      },
      auditEvents: [
        ...state.auditEvents,
        {
          id: auditId,
          type: 'transaction_357_sync_requested',
          actorRole: 'vmls',
          actorOrganization: roleOrganization('vmls'),
          reason: `Đồng bộ bản ghi giao dịch từ nguồn ${HOUSING_MARKET_INFORMATION_SYSTEM_NAME}`,
          targetType: 'Transaction',
          targetId: state.records.transaction.id,
          before: { transactionSource357: null },
          after: {
            transactionCode: transactionSource357.transactionCode,
            reconciliationStatus: reconciliation.status,
          },
          correlationId: state.records.transaction.id,
          occurredAt: receivedAt,
        },
      ],
      integrationEvents: [
        ...state.integrationEvents,
        {
          id: integrationId,
          type: 'transaction_357_synced',
          source: '357',
          destination: 'HNRE',
          sourceKey: transactionSource357.transactionCode,
          transactionId: state.records.transaction.id,
          correlationId: state.records.transaction.id,
          occurredAt: receivedAt,
        },
      ],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function advanceExternalProcessing(state, action) {
    if (action.actor !== 'vmls' || !hasExactKeys(action.payload, [])) return state
    if (!state.records.transaction.id || !state.records.landRegistryCase) return state
    if (!hasValidExternalEventHistory(state.externalEvents, caseMilestones(state))) return state
    const milestone = caseMilestones(state)[state.externalEvents.length]
    if (!milestone) return state
    const before = processingAuditSnapshot(state.records)

    const sourceCaseId = milestone.source === 'tax'
      ? fx.taxCaseId
      : fx.landCaseId
    const externalEvent = {
      id: milestone.id,
      sequence: milestone.sequence,
      step: milestone.step,
      source: milestone.source,
      label: milestone.label,
      sourceCaseId,
      rawStatus: milestone.rawStatus,
      normalizedStatus: milestone.normalizedStatus,
      sourceUpdatedAt: milestone.sourceUpdatedAt,
      receivedAt: milestone.receivedAt,
    }
    let transaction = state.records.transaction
    let taxCase = state.records.taxCase
    let landRegistryCase = state.records.landRegistryCase
    let financialObligations = state.financialObligations
    let notifications = state.notifications
    let workItems = state.workItems
    let integrationEvents = state.integrationEvents

    switch (milestone.sequence) {
      case 1:
        landRegistryCase = {
          ...landRegistryCase,
          sourceCaseId,
          status: 'Đã tiếp nhận hồ sơ',
          updatedAt: milestone.sourceUpdatedAt,
        }
        break
      case 2:
        landRegistryCase = {
          ...landRegistryCase,
          status: 'Niêm yết công khai kết quả kiểm tra',
          updatedAt: milestone.sourceUpdatedAt,
        }
        break
      case 3: {
        landRegistryCase = {
          ...landRegistryCase,
          status: 'Đã gửi Phiếu chuyển sang Cơ quan Thuế',
          updatedAt: milestone.sourceUpdatedAt,
        }
        taxCase = {
          id: `TAX-CASE-${TRANSACTION_ID}`,
          transactionId: TRANSACTION_ID,
          source: 'tax',
          sourceCaseId: null,
          status: 'Đã nhận Phiếu chuyển thông tin',
          handedOffAt: milestone.receivedAt,
          updatedAt: milestone.receivedAt,
        }
        const integrationId = `INTEGRATION-V5-${String(integrationEvents.length + 1).padStart(3, '0')}`
        integrationEvents = [
          ...integrationEvents,
          {
            id: integrationId,
            type: 'tax_information_transfer_received',
            source: 'landRegistry',
            destination: 'tax',
            transactionId: TRANSACTION_ID,
            correlationId: TRANSACTION_ID,
            occurredAt: milestone.receivedAt,
          },
        ]
        break
      }
      case 4:
        taxCase = {
          ...taxCase,
          sourceCaseId,
          status: 'Cần thực hiện nghĩa vụ tài chính',
          appointmentRef: `GIAYHEN-${fx.taxCaseId}`,
          updatedAt: milestone.sourceUpdatedAt,
        }
        landRegistryCase = {
          ...landRegistryCase,
          status: 'Chờ công dân thực hiện NVTC',
          updatedAt: milestone.sourceUpdatedAt,
        }
        financialObligations = financialObligations.map((obligation) => ({
          ...obligation,
          status: 'Cần thực hiện',
        }))
        notifications = [
          ...notifications,
          {
            id: `NOTIF-SELLER-TAX-DUE${fx.idSuffix}`,
            recipientRole: 'seller',
            type: 'financial_obligation_required',
            title: 'Có thông báo nghĩa vụ tài chính',
            message: 'Cơ quan Thuế đã phát hành Thông báo thuế. Hồ sơ đang chờ công dân thực hiện nghĩa vụ tài chính.',
            transactionId: TRANSACTION_ID,
            createdAt: milestone.receivedAt,
            readAt: null,
            route: `#/demo/transaction/${TRANSACTION_ID}`,
          },
        ]
        workItems = [
          ...workItems,
          {
            id: `WORK-SELLER-TAX-DUE${fx.idSuffix}`,
            ownerRole: 'seller',
            type: 'external_financial_obligation',
            title: 'Theo dõi thông báo nghĩa vụ tài chính',
            instruction: 'Thực hiện theo hướng dẫn của cơ quan Thuế ngoài HNRE.',
            transactionId: TRANSACTION_ID,
            status: 'open',
            createdAt: milestone.receivedAt,
            resolvedAt: null,
          },
        ]
        break
      case 5:
        taxCase = {
          ...taxCase,
          status: 'Đã hoàn thành nghĩa vụ tài chính',
          updatedAt: milestone.sourceUpdatedAt,
        }
        financialObligations = financialObligations.map((obligation) => ({
          ...obligation,
          status: 'Đã hoàn thành',
          completedAt: milestone.sourceUpdatedAt,
        }))
        workItems = workItems.map((item) => item.id === `WORK-SELLER-TAX-DUE${fx.idSuffix}`
          ? { ...item, status: 'resolved', resolvedAt: milestone.receivedAt }
          : item)
        landRegistryCase = {
          ...landRegistryCase,
          status: 'Lập tờ trình, in GCN',
          updatedAt: milestone.sourceUpdatedAt,
        }
        break
      case 6:
        landRegistryCase = {
          ...landRegistryCase,
          status: 'Đã hoàn thành',
          updatedAt: milestone.sourceUpdatedAt,
        }
        transaction = {
          ...transaction,
          status: 'Đã hoàn thành sang tên',
          completedAt: milestone.sourceUpdatedAt,
        }
        notifications = [
          ...notifications,
          {
            id: `NOTIF-SELLER-LAND-COMPLETE${fx.idSuffix}`,
            recipientRole: 'seller',
            type: 'land_transfer_completed',
            title: 'Giao dịch đã hoàn thành sang tên',
            message: 'Cổng dịch vụ công quốc gia cập nhật: đã hoàn thành đăng ký biến động cho Bất động sản. Giao dịch đã kết thúc.',
            transactionId: TRANSACTION_ID,
            createdAt: milestone.receivedAt,
            readAt: null,
            route: `#/demo/transaction/${TRANSACTION_ID}`,
          },
          {
            id: `NOTIF-BUYER-LAND-COMPLETE${fx.idSuffix}`,
            recipientRole: 'buyer',
            type: 'land_transfer_completed',
            title: 'Hồ sơ sang tên đã hoàn thành',
            message: 'Kết quả đã sẵn sàng. Vui lòng đến VPĐKĐĐ để nhận Giấy chứng nhận.',
            transactionId: TRANSACTION_ID,
            createdAt: milestone.receivedAt,
            readAt: null,
            route: `#/demo/transaction/${TRANSACTION_ID}`,
          },
        ]
        workItems = [
          ...workItems,
          {
            id: `WORK-BUYER-COLLECT-CERTIFICATE${fx.idSuffix}`,
            ownerRole: 'buyer',
            type: 'collect_certificate',
            title: 'Nhận Giấy chứng nhận tại VPĐKĐĐ',
            instruction: 'Đến VPĐKĐĐ theo hướng dẫn trong hồ sơ để nhận kết quả.',
            transactionId: TRANSACTION_ID,
            status: 'open',
            createdAt: milestone.receivedAt,
            resolvedAt: null,
          },
        ]
        break
      default:
        return state
    }

    const auditId = `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`
    return {
      ...state,
      records: {
        ...state.records,
        transaction,
        taxCase,
        landRegistryCase,
      },
      financialObligations,
      notifications,
      workItems,
      integrationEvents,
      externalEvents: [...state.externalEvents, externalEvent],
      auditEvents: [
        ...state.auditEvents,
        {
          id: auditId,
          type: 'external_processing_sync_requested',
          actorRole: 'vmls',
          actorOrganization: roleOrganization('vmls'),
          reason: 'Nhận event hợp lệ kế tiếp từ hệ thống nguồn',
          targetType: 'ExternalProcessingCase',
          targetId: sourceCaseId,
          before,
          after: {
            ...processingAuditSnapshot({ transaction, taxCase, landRegistryCase }),
            acceptedEventId: milestone.id,
          },
          correlationId: TRANSACTION_ID,
          occurredAt: milestone.receivedAt,
        },
      ],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function isOwnerDeclarationPayload(payload) {
    if (!hasExactKeys(payload, ['signalId', 'declaredAt', 'transactionDate', 'transactionValue', 'buyerName', 'broker'])) return false
    if (payload.signalId !== fx.ownerDeclared?.signalId || !isTimestamp(payload.declaredAt)) return false
    if (!isDate(payload.transactionDate) || payload.transactionDate > vietnamTimestamp(Date.parse(payload.declaredAt)).slice(0, 10)) return false
    if (!Number.isSafeInteger(payload.transactionValue) || payload.transactionValue <= 0) return false
    if (!isNonEmptyString(payload.buyerName)) return false
    const broker = payload.broker
    return broker === null || (hasExactKeys(broker, ['memberId', 'name', 'brokerage'])
      && isOptionalString(broker.memberId)
      && isNonEmptyString(broker.name)
      && isOptionalString(broker.brokerage))
  }

  // The Người bán declares the transaction an external signal reported. HNRE creates the Tin bán
  // (PLID) and the transaction (PTID), hands it to Thuế like any declaration, and asks the named
  // Môi giới, when he has an HNRE account, to confirm he took part.
  function recordOwnerDeclaration(state, action) {
    if (action.actor !== 'seller' || !fx.ownerDeclared || !isOwnerDeclarationPayload(action.payload)) return state
    if (state.records.ownerDeclaration || state.records.transaction.id) return state
    const payload = clone(action.payload)
    const at = payload.declaredAt
    const seller = fx.representation.parties.seller
    const listing = {
      ...clone(fx.listing),
      askingPrice: { value: payload.transactionValue, currency: 'VND' },
      status: 'Đã giao dịch',
      createdAt: at,
    }
    const declaration = {
      id: fx.declarationId,
      listingId: listing.id,
      propertyId: fx.property.id,
      sellerRef: seller.reference,
      sellerMasked: seller.maskedName,
      buyerRef: `PARTY-BUYER-${fx.property.id}`,
      buyerMasked: maskName(payload.buyerName),
      transactionValue: payload.transactionValue,
      contractNumber: fx.ownerDeclared.contractNumber,
      contractDate: payload.transactionDate,
      notaryOffice: fx.ownerDeclared.notaryOffice,
      documents: {},
      submittedBy: 'seller',
      submittedAt: at,
    }
    const brokerIsAgent = payload.broker?.memberId === AGENT_MEMBER_ID
    const ownerDeclaration = {
      signalId: payload.signalId,
      declaredAt: at,
      broker: payload.broker,
      // A seller's word about a broker is not the broker's own confirmation.
      brokerStatus: payload.broker ? 'Chờ Môi giới xác nhận' : 'Không qua môi giới',
      brokerConfirmedAt: null,
    }

    return {
      ...state,
      records: {
        ...state.records,
        ownerDeclaration,
        listing,
        declaration,
        transaction: {
          ...state.records.transaction,
          id: TRANSACTION_ID,
          listingId: listing.id,
          status: 'Đã khai báo giao dịch',
          createdAt: at,
        },
        landRegistryCase: {
          id: `LAND-CASE-${TRANSACTION_ID}`,
          transactionId: TRANSACTION_ID,
          source: 'landRegistry',
          sourceCaseId: null,
          status: 'Đã chuyển hồ sơ',
          handedOffAt: at,
          updatedAt: at,
        },
      },
      financialObligations: [
        { id: 'personal_income_tax', label: 'Thuế TNCN', status: 'Chờ thông báo', completedAt: null },
        { id: 'registration_fee', label: 'Lệ phí trước bạ', status: 'Chờ thông báo', completedAt: null },
      ],
      notifications: brokerIsAgent ? [
        ...state.notifications,
        {
          id: `NOTIF-AGENT-OWNER-DECLARATION${fx.idSuffix}`,
          recipientRole: 'agent',
          type: 'broker_participation_requested',
          title: 'Xác nhận tham gia giao dịch',
          message: `Người bán đã khai giao dịch ${fx.property.label} và cho biết giao dịch thông qua bạn. Kiểm tra và xác nhận tham gia.`,
          caseId: fx.caseId,
          transactionId: TRANSACTION_ID,
          createdAt: at,
          readAt: null,
          route: `#/vai-tro/agent/ho-so/${TRANSACTION_ID}`,
        },
      ] : state.notifications,
      workItems: brokerIsAgent ? [
        ...state.workItems,
        {
          id: `WORK-AGENT-CONFIRM-PARTICIPATION${fx.idSuffix}`,
          ownerRole: 'agent',
          type: 'confirm_broker_participation',
          title: 'Xác nhận tham gia giao dịch',
          instruction: 'Người bán khai giao dịch có thông qua bạn; kiểm tra Bất động sản và giao dịch trước khi xác nhận.',
          caseId: fx.caseId,
          transactionId: TRANSACTION_ID,
          status: 'open',
          createdAt: at,
        },
      ] : state.workItems,
      auditEvents: [
        ...state.auditEvents,
        {
          id: `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`,
          type: 'owner_transaction_declaration_submitted',
          actorRole: 'seller',
          actorOrganization: roleOrganization('seller'),
          reason: 'Người bán khai giao dịch từ tín hiệu nguồn',
          targetType: 'TransactionDeclaration',
          targetId: declaration.id,
          before: null,
          after: {
            declarationId: declaration.id,
            listingId: listing.id,
            transactionId: TRANSACTION_ID,
            brokerStatus: ownerDeclaration.brokerStatus,
          },
          correlationId: TRANSACTION_ID,
          occurredAt: at,
        },
      ],
      integrationEvents: [
        ...state.integrationEvents,
        {
          id: `INTEGRATION-V5-${String(state.integrationEvents.length + 1).padStart(3, '0')}`,
          type: 'land_registry_handoff_created',
          source: 'HNRE',
          destination: 'landRegistry',
          transactionId: TRANSACTION_ID,
          correlationId: TRANSACTION_ID,
          occurredAt: at,
        },
      ],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function confirmBrokerParticipation(state, action) {
    if (action.actor !== 'agent' || !hasExactKeys(action.payload, ['confirmedAt'])) return state
    const ownerDeclaration = state.records.ownerDeclaration
    if (ownerDeclaration?.brokerStatus !== 'Chờ Môi giới xác nhận' || ownerDeclaration.broker?.memberId !== AGENT_MEMBER_ID) return state
    const at = action.payload.confirmedAt
    if (!isTimestamp(at) || Date.parse(at) < Date.parse(ownerDeclaration.declaredAt)) return state

    return {
      ...state,
      records: {
        ...state.records,
        ownerDeclaration: { ...ownerDeclaration, brokerStatus: 'Môi giới đã xác nhận', brokerConfirmedAt: at },
      },
      notifications: [
        ...state.notifications,
        {
          id: `NOTIF-SELLER-BROKER-CONFIRMED${fx.idSuffix}`,
          recipientRole: 'seller',
          type: 'broker_participation_confirmed',
          title: 'Môi giới đã xác nhận tham gia giao dịch',
          message: `${ownerDeclaration.broker.name} đã xác nhận tham gia giao dịch ${fx.property.label}.`,
          caseId: fx.caseId,
          transactionId: TRANSACTION_ID,
          createdAt: at,
          readAt: null,
          route: `#/vai-tro/seller/ho-so/${TRANSACTION_ID}`,
        },
      ],
      workItems: state.workItems.map((item) => (
        item.id === `WORK-AGENT-CONFIRM-PARTICIPATION${fx.idSuffix}`
          ? { ...item, status: 'resolved', resolution: 'Đã xác nhận', resolvedAt: at }
          : item
      )),
      auditEvents: [
        ...state.auditEvents,
        {
          id: `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`,
          type: 'broker_participation_confirmed',
          actorRole: 'agent',
          actorOrganization: roleOrganization('agent'),
          reason: 'Môi giới xác nhận tham gia giao dịch do Người bán khai báo',
          targetType: 'Transaction',
          targetId: TRANSACTION_ID,
          before: { brokerStatus: ownerDeclaration.brokerStatus },
          after: { brokerStatus: 'Môi giới đã xác nhận' },
          correlationId: TRANSACTION_ID,
          occurredAt: at,
        },
      ],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function markNotificationRead(state, action) {
    if (!V5_ROLES.some(({ id }) => id === action.actor)) return state
    if (!hasExactKeys(action.payload, ['notificationId'])) return state
    if (!isNonEmptyString(action.payload.notificationId)) return state
    const notification = state.notifications.find(({ id }) => id === action.payload.notificationId)
    if (!notification || notification.recipientRole !== action.actor || notification.readAt) return state
    if (action.actor === 'buyer' && !demoBuyerOwnsTransaction(state)) return state
    const readAt = {
      [`NOTIF-SELLER-REPRESENTATION-REQUEST${fx.idSuffix}`]: '2026-11-03T08:42:00+07:00',
      [`NOTIF-AGENT-REPRESENTATION-DECLINED${fx.idSuffix}`]: REPRESENTATION_DECLINE_READ_AT,
      [`NOTIF-AGENT-DIRECT-ASSIGNMENT${fx.idSuffix}`]: '2026-11-04T10:30:00+07:00',
      [`NOTIF-SELLER-TAX-DUE${fx.idSuffix}`]: '2026-11-14T09:14:00+07:00',
      [`NOTIF-SELLER-LAND-COMPLETE${fx.idSuffix}`]: '2026-11-27T15:03:00+07:00',
      [`NOTIF-BUYER-LAND-COMPLETE${fx.idSuffix}`]: '2026-11-27T15:03:00+07:00',
    }[notification.id]
      ?? (fx.ownerDeclared ? vietnamTimestamp(Date.parse(notification.createdAt) + 60 * 1000) : null)
    if (!readAt) return state
    const auditId = `AUDIT-V5-${String(state.auditEvents.length + 1).padStart(3, '0')}`

    return {
      ...state,
      notifications: state.notifications.map((item) => item.id === notification.id
        ? { ...item, readAt }
        : item),
      auditEvents: [
        ...state.auditEvents,
        {
          id: auditId,
          type: 'notification_marked_read',
          actorRole: action.actor,
          actorOrganization: roleOrganization(action.actor),
          actorContext: roleAccountContext(action.actor),
          reason: 'Người nhận mở thông báo trong hồ sơ được phép',
          targetType: 'Notification',
          targetId: notification.id,
          before: { readAt: null },
          after: { readAt },
          correlationId: notification.transactionId
            ?? notification.representationId
            ?? notification.caseId,
          occurredAt: readAt,
        },
      ],
      actionLog: [...state.actionLog, clone(action)],
    }
  }

  function v5Reducer(state, action) {
    if (!isV5State(state)) return createV5InitialState()
    if (!hasExactKeys(action, ['type', 'actor', 'payload'])) return state

    switch (action.type) {
      case V5_ACTIONS.REQUEST_SELLER_CONFIRMATION:
        return requestSellerConfirmation(state, action)
      case V5_ACTIONS.CONFIRM_REPRESENTATION:
        return confirmRepresentation(state, action)
      case V5_ACTIONS.CONFIRM_LISTING_SHARING:
        return confirmListingSharing(state, action)
      case V5_ACTIONS.DECLINE_REPRESENTATION:
        return declineRepresentation(state, action)
      case V5_ACTIONS.REQUEST_REPRESENTATION_AGAIN:
        return requestRepresentationAgain(state, action)
      case V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW:
        return publishListingToHouseNow(state, action)
      case V5_ACTIONS.SYNC_LISTING_TO_PLATFORMS:
        return syncListingToPlatforms(state, action)
      case V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION:
        return submitTransactionDeclaration(state, action)
      case V5_ACTIONS.SYNC_TRANSACTION_FROM_357:
        return syncTransactionFrom357(state, action)
      case V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING:
        return advanceExternalProcessing(state, action)
      case V5_ACTIONS.MARK_NOTIFICATION_READ:
        return markNotificationRead(state, action)
      case V5_ACTIONS.POST_LISTING:
        return postListing(state, action)
      case V5_ACTIONS.SYNC_HOUSENOW_POSTING:
        return syncHouseNowPosting(state, action)
      case V5_ACTIONS.EDIT_HOUSENOW_LISTING:
        return editHouseNowListing(state, action)
      case V5_ACTIONS.RECORD_OWNER_DECLARATION:
        return recordOwnerDeclaration(state, action)
      case V5_ACTIONS.CONFIRM_BROKER_PARTICIPATION:
        return confirmBrokerParticipation(state, action)
      default:
        return state
    }
  }

  function persistenceEnvelope(state) {
    return {
      version: V5_SCHEMA_VERSION,
      schema: V5_SCHEMA,
      caseId: fx.caseId,
      actionLog: clone(state.actionLog),
    }
  }

  function serializeV5State(state) {
    const safeState = isV5State(state) ? state : createV5InitialState()
    return JSON.stringify(persistenceEnvelope(safeState))
  }

  function restoreV5State(raw) {
    const fresh = createV5InitialState()
    if (typeof raw !== 'string' || raw.length === 0 || raw.length > 250_000) return fresh
    try {
      const parsed = JSON.parse(raw)
      if (!hasExactKeys(parsed, ['version', 'schema', 'caseId', 'actionLog'])) return fresh
      if (
        parsed.version !== V5_SCHEMA_VERSION
        || parsed.schema !== V5_SCHEMA
        || parsed.caseId !== fx.caseId
        || !Array.isArray(parsed.actionLog)
        || parsed.actionLog.length > 128
      ) return fresh

      let restored = fresh
      for (const action of parsed.actionLog) {
        if (!hasExactKeys(action, ['type', 'actor', 'payload'])) return fresh
        const next = v5Reducer(restored, action)
        if (next === restored) return fresh
        restored = next
      }
      return restored
    } catch {
      return fresh
    }
  }

  return { reconcileTransactionSources, getNextExternalMilestone, getUnreadNotificationCount, allowedV5ActionsFor, projectV5Public, projectV5StateForRole, projectHouseNowListing, createV5InitialState, v5Reducer, serializeV5State, restoreV5State }
}

const JOURNEYS = new Map(V5_CASES.map((fixtures) => [fixtures.caseId, createJourney(fixtures)]))

/** The journey engine for a case ID, or null when no such case exists. */
export function journeyForCase(caseId) {
  return JOURNEYS.get(caseId) ?? null
}

/** The case whose property, listing or transaction carries the identifier, or null. */
export function caseForId(id) {
  return V5_CASES.find((fixtures) => (
    fixtures.property.id === id || fixtures.listing.id === id || fixtures.transactionId === id
  )) ?? null
}

export const {
  reconcileTransactionSources,
  getNextExternalMilestone,
  getUnreadNotificationCount,
  allowedV5ActionsFor,
  projectV5Public,
  projectV5StateForRole,
  createV5InitialState,
  v5Reducer,
  serializeV5State,
  restoreV5State,
} = JOURNEYS.get(PRIMARY_CASE.caseId)
