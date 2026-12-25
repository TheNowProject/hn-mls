import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HOUSE_NOW_SNAPSHOT,
  PRIMARY_DECLARATION_PAYLOAD,
  PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  PRIMARY_LISTING_ID,
  PRIMARY_LISTING_SHARING_PAYLOAD,
  PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  PUBLIC_LISTINGS,
  TRANSACTION_357_FIXTURE,
  V5_ROLES,
} from '../src/demo/v5Data.js'
import {
  V5_ACTIONS,
  allowedV5ActionsFor,
  caseForId,
  createV5InitialState,
  getUnreadNotificationCount,
  getNextExternalMilestone,
  journeyForCase,
  projectV5StateForRole,
  reconcileTransactionSources,
  restoreV5State,
  serializeV5State,
  v5Reducer,
} from '../src/demo/v5Journey.js'

function reduce(state, type, actor, payload) {
  return v5Reducer(state, { type, actor, payload })
}

function createListedState() {
  let state = reduce(
    createV5InitialState(),
    V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
    'agent',
    PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  )
  state = reduce(state, V5_ACTIONS.CONFIRM_REPRESENTATION, 'seller', { accepted: true })
  state = reduce(state, V5_ACTIONS.CONFIRM_LISTING_SHARING, 'seller', PRIMARY_LISTING_SHARING_PAYLOAD)
  state = reduce(state, V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW, 'agent', PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD)
  return state
}

test('the V5 fixture starts before representation with unborn PLID and PTID', () => {
  const state = createV5InitialState()

  assert.deepEqual(V5_ROLES.map(({ id }) => id), [
    'agent',
    'brokerage',
    'seller',
    'buyer',
    'vmls',
  ])
  assert.equal(PUBLIC_LISTINGS.length, 5)
  assert.equal(PUBLIC_LISTINGS[0].id, PRIMARY_LISTING_ID)
  assert.equal(state.records.property.id, 'CH2629522893')
  assert.equal(state.records.representation.id, 'REP-HN-00044')
  assert.equal(state.records.representation.status, 'Chưa gửi')
  assert.equal(state.records.listing, null)
  assert.equal('seller' in state.records.property, false)
  assert.equal(state.records.transaction.id, null)
  assert.equal(state.records.transaction.listingId, null)
  assert.equal(state.records.declaration, null)
  assert.equal(state.records.houseNowSnapshot, null)
  assert.equal(state.records.listingSharing, null)
  assert.equal(state.records.houseNowDistribution, null)
  assert.equal(state.records.transactionSource357, null)
  assert.equal(state.records.taxCase, null)
  assert.equal(state.records.landRegistryCase, null)
  assert.deepEqual(state.externalEvents, [])
})

test('Agent request and Seller confirmation create the PLID seam before declaration', () => {
  const initial = createV5InitialState()

  const requested = reduce(
    initial,
    V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
    'agent',
    PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  )
  assert.notStrictEqual(requested, initial)
  assert.equal(requested.records.representation.status, 'Chờ xác nhận')
  assert.deepEqual(requested.records.representation.request, {
    ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
    requestedAt: '2026-11-03T08:38:00+07:00',
  })
  assert.equal(requested.records.listing, null)
  assert.equal(requested.records.houseNowSnapshot, null)
  assert.equal(requested.records.transaction.id, null)
  assert.equal(requested.notifications[0].recipientRole, 'seller')
  assert.equal(requested.notifications[0].caseId, 'phu-thuong-title-transfer')
  assert.equal(requested.notifications[0].route, '#/vai-tro/seller/cong-viec')
  assert.equal('transactionId' in requested.notifications[0], false)
  assert.equal(requested.workItems[0].ownerRole, 'seller')
  assert.equal(requested.workItems[0].status, 'open')
  assert.deepEqual(requested.auditEvents.map(({ type }) => type), [
    'representation_confirmation_requested',
  ])
  assert.deepEqual(requested.integrationEvents.map(({ type }) => type), [
    'representation_request_sent',
  ])

  const confirmed = reduce(
    requested,
    V5_ACTIONS.CONFIRM_REPRESENTATION,
    'seller',
    { accepted: true },
  )
  assert.notStrictEqual(confirmed, requested)
  assert.equal(confirmed.records.representation.status, 'Đã xác nhận')
  assert.equal(confirmed.records.representation.confirmedAt, '2026-11-04T10:10:00+07:00')
  assert.equal(confirmed.records.listing.id, PRIMARY_LISTING_ID)
  assert.equal(confirmed.records.listing.status, 'Đã khởi tạo')
  assert.equal(confirmed.records.listing.propertyId, initial.records.property.id)
  assert.equal(confirmed.records.listing.representationId, 'REP-HN-00044')
  assert.equal(confirmed.records.houseNowSnapshot, null)
  assert.equal(confirmed.records.listingSharing, null)
  assert.equal(confirmed.records.houseNowDistribution, null)
  assert.equal(confirmed.records.transaction.id, null)
  assert.equal(confirmed.records.transaction.listingId, PRIMARY_LISTING_ID)
  assert.equal(confirmed.records.declaration, null)
  assert.equal(confirmed.records.taxCase, null)
  assert.equal(confirmed.workItems[0].status, 'resolved')
  assert.equal(confirmed.notifications[0].readAt, '2026-11-04T10:10:00+07:00')
  assert.equal(getUnreadNotificationCount(confirmed, 'seller'), 1)
  assert.deepEqual(confirmed.integrationEvents.map(({ type }) => type), [
    'representation_request_sent',
    'representation_confirmation_received',
    'listing_created',
  ])

  const sharingConfirmed = reduce(
    confirmed,
    V5_ACTIONS.CONFIRM_LISTING_SHARING,
    'seller',
    PRIMARY_LISTING_SHARING_PAYLOAD,
  )
  assert.equal(sharingConfirmed.records.listingSharing.status, 'Đã xác nhận')
  assert.equal(sharingConfirmed.records.houseNowSnapshot, null)
  assert.equal(sharingConfirmed.workItems.find(({ id }) => id === 'WORK-SELLER-CONFIRM-LISTING-SHARING').status, 'resolved')

  const published = reduce(
    sharingConfirmed,
    V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
    'agent',
    PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  )
  assert.equal(published.records.listing.status, 'Đã phát hành')
  assert.equal(published.records.houseNowDistribution.status, 'Đã phát hành')
  assert.equal(published.records.houseNowSnapshot.externalListingId, HOUSE_NOW_SNAPSHOT.externalListingId)
  assert.equal(Object.isFrozen(published.records.houseNowSnapshot), true)
})

test('the Môi giới posts every Tin bán to HouseNow only and syncs it until the declaration', () => {
  let state = createV5InitialState()
  state = reduce(state, V5_ACTIONS.REQUEST_SELLER_CONFIRMATION, 'agent', PRIMARY_REPRESENTATION_REQUEST_PAYLOAD)
  state = reduce(state, V5_ACTIONS.CONFIRM_REPRESENTATION, 'seller', { accepted: true })
  state = reduce(state, V5_ACTIONS.CONFIRM_LISTING_SHARING, 'seller', PRIMARY_LISTING_SHARING_PAYLOAD)
  const publish = (platforms) => reduce(state, V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW, 'agent', { listingId: PRIMARY_LISTING_ID, platforms })

  // HouseNow is the only platform: other or extra platforms are refused.
  for (const platforms of [[], ['batdongsan'], ['housenow', 'batdongsan'], ['housenow', 'housenow'], ['housenow', 'nhatot']]) {
    assert.equal(publish(platforms), state, JSON.stringify(platforms))
  }

  const published = publish(['housenow'])
  assert.deepEqual(published.records.listingDistributions, [
    { platform: 'housenow', listingCode: HOUSE_NOW_SNAPSHOT.externalListingId, url: `#/tin-ban?q=${PRIMARY_LISTING_ID}`, updatedAt: '2026-11-12T08:30:00+07:00' },
  ])
  assert.equal(projectV5StateForRole(published, 'buyer').listingDistributions, null)
  assert.deepEqual(projectV5StateForRole(published, 'seller').listingDistributions, published.records.listingDistributions)

  // Each sync stamps every platform with the next update time; only the Môi giới may sync.
  const sync = (from, actor = 'agent') => reduce(from, V5_ACTIONS.SYNC_LISTING_TO_PLATFORMS, actor, { listingId: PRIMARY_LISTING_ID })
  assert.equal(sync(published, 'seller'), published)
  const synced = sync(sync(published))
  assert.deepEqual(synced.records.listingDistributions.map(({ platform, updatedAt }) => [platform, updatedAt]), [
    ['housenow', '2026-11-12T09:00:00+07:00'],
  ])
  assert.equal(synced.auditEvents.at(-1).type, 'listing_synced_to_platforms')
  assert.deepEqual(restoreV5State(serializeV5State(synced)), synced)

  const declared = reduce(synced, V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION, 'agent', PRIMARY_DECLARATION_PAYLOAD)
  assert.ok(declared.records.declaration)
  assert.equal(allowedV5ActionsFor(declared, 'agent').includes(V5_ACTIONS.SYNC_LISTING_TO_PLATFORMS), false)
  assert.equal(sync(declared), declared)

  // A journey saved before platform selection replays its `{ listingId }` publication as HouseNow only.
  const legacy = reduce(state, V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW, 'agent', { listingId: PRIMARY_LISTING_ID })
  assert.deepEqual(legacy.records.listingDistributions.map(({ platform }) => platform), ['housenow'])
})

test('representation commands are exact-shape, actor-scoped and one-shot', () => {
  const request = V5_ACTIONS.REQUEST_SELLER_CONFIRMATION
  const confirm = V5_ACTIONS.CONFIRM_REPRESENTATION
  const initial = createV5InitialState()
  const invalidRequests = [
    { ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, propertyId: null },
    { ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, propertyId: 'CH2629898995' },
    { ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, scope: 'Toàn quyền vĩnh viễn' },
    { ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, startsOn: '2026-02-31' },
    { ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, expiresOn: '2026-11-03' },
    { ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, expiresOn: '2027-12-03' },
    // Terms that miss the demo's publication (12/11) or declaration (13/11) date would stall the case.
    { ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, expiresOn: '2026-11-12' },
    { ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, startsOn: '2026-11-13' },
    { ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, startsOn: '2027-03-01', expiresOn: '2027-05-30' },
    { ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD, extra: true },
  ]

  assert.strictEqual(reduce(
    initial,
    request,
    'brokerage',
    PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  ), initial)
  for (const payload of invalidRequests) {
    assert.doesNotThrow(() => reduce(initial, request, 'agent', payload))
    assert.strictEqual(reduce(initial, request, 'agent', payload), initial)
  }

  const requested = reduce(initial, request, 'agent', PRIMARY_REPRESENTATION_REQUEST_PAYLOAD)
  assert.strictEqual(reduce(requested, request, 'agent', PRIMARY_REPRESENTATION_REQUEST_PAYLOAD), requested)
  assert.strictEqual(reduce(requested, confirm, 'agent', { accepted: true }), requested)
  assert.strictEqual(reduce(requested, confirm, 'seller', { accepted: false }), requested)
  assert.strictEqual(reduce(requested, confirm, 'seller', { accepted: true, extra: true }), requested)
  assert.strictEqual(reduce(
    requested,
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  ), requested)

  const confirmed = reduce(requested, confirm, 'seller', { accepted: true })
  assert.strictEqual(reduce(confirmed, confirm, 'seller', { accepted: true }), confirmed)
  assert.deepEqual(allowedV5ActionsFor(confirmed, 'seller'), [
    V5_ACTIONS.CONFIRM_LISTING_SHARING,
    V5_ACTIONS.MARK_NOTIFICATION_READ,
  ])
  assert.deepEqual(allowedV5ActionsFor(confirmed, 'agent'), [])

  const laterRequest = reduce(initial, request, 'agent', {
    ...PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
    startsOn: '2026-11-12',
  })
  const laterRepresentation = reduce(laterRequest, confirm, 'seller', { accepted: true })
  const laterSharing = reduce(
    laterRepresentation,
    V5_ACTIONS.CONFIRM_LISTING_SHARING,
    'seller',
    PRIMARY_LISTING_SHARING_PAYLOAD,
  )
  const laterPublished = reduce(
    laterSharing,
    V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
    'agent',
    PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  )
  assert.deepEqual(allowedV5ActionsFor(laterRepresentation, 'agent'), [
  ])
  assert.deepEqual(allowedV5ActionsFor(laterSharing, 'agent'), [
    V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
  ])
  assert.deepEqual(allowedV5ActionsFor(laterPublished, 'agent'), [
    V5_ACTIONS.SYNC_LISTING_TO_PLATFORMS,
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
  ])
  const laterDeclaration = reduce(
    laterPublished,
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    {
      ...PRIMARY_DECLARATION_PAYLOAD,
      contractDate: '2026-11-12',
    },
  )
  assert.notStrictEqual(laterDeclaration, laterPublished)
})

test('the Agent declaration atomically creates PTID, audit and the VPĐKĐĐ handoff', () => {
  const beforeRepresentation = createV5InitialState()
  const initial = createListedState()
  const submit = V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION

  assert.strictEqual(
    reduce(beforeRepresentation, submit, 'agent', PRIMARY_DECLARATION_PAYLOAD),
    beforeRepresentation,
  )
  assert.strictEqual(reduce(initial, submit, 'brokerage', PRIMARY_DECLARATION_PAYLOAD), initial)
  assert.strictEqual(reduce(initial, submit, 'agent', {
    ...PRIMARY_DECLARATION_PAYLOAD,
    listingId: 'PLID-HN-00209',
  }), initial)
  assert.notStrictEqual(reduce(initial, submit, 'agent', {
    ...PRIMARY_DECLARATION_PAYLOAD,
    documents: {},
  }), initial, 'the Môi giới declares without uploading the contract')
  assert.strictEqual(reduce(initial, submit, 'agent', {
    ...PRIMARY_DECLARATION_PAYLOAD,
    unexpected: true,
  }), initial)
  assert.strictEqual(reduce(initial, submit, 'agent', {
    ...PRIMARY_DECLARATION_PAYLOAD,
    contractDate: '2026-02-31',
  }), initial)
  assert.strictEqual(reduce(initial, submit, 'agent', {
    ...PRIMARY_DECLARATION_PAYLOAD,
    notarizedAt: '2026-11-11T15:30:00+07:00',
  }), initial)
  // Signed (and notarised) after the declaration is submitted.
  assert.strictEqual(reduce(initial, submit, 'agent', {
    ...PRIMARY_DECLARATION_PAYLOAD,
    contractDate: '2026-11-14',
  }), initial)
  assert.strictEqual(reduce(initial, submit, 'agent', {
    ...PRIMARY_DECLARATION_PAYLOAD,
    documents: {
      transferContract: {
        ...PRIMARY_DECLARATION_PAYLOAD.documents.transferContract,
        mimeType: 'image/png',
      },
    },
  }), initial)
  for (const fileName of [
    '/Users/demo/secret-contract.pdf',
    'C:\\Users\\demo\\secret-contract.pdf',
    'file:///tmp/secret-contract.pdf',
  ]) {
    assert.strictEqual(reduce(initial, submit, 'agent', {
      ...PRIMARY_DECLARATION_PAYLOAD,
      documents: {
        transferContract: {
          ...PRIMARY_DECLARATION_PAYLOAD.documents.transferContract,
          fileName,
        },
      },
    }), initial)
  }
  assert.strictEqual(reduce(initial, submit, 'agent', {
    ...PRIMARY_DECLARATION_PAYLOAD,
    documents: {
      transferContract: {
        ...PRIMARY_DECLARATION_PAYLOAD.documents.transferContract,
        contents: 'data:application/pdf;base64,not-stored',
      },
    },
  }), initial)

  const submitted = reduce(initial, submit, 'agent', PRIMARY_DECLARATION_PAYLOAD)
  assert.notStrictEqual(submitted, initial)
  assert.equal(submitted.records.declaration.listingId, 'PLID-HN-00208')
  assert.equal(submitted.records.declaration.propertyId, 'CH2629522893')
  assert.equal(submitted.records.declaration.sellerRef, 'PARTY-SELLER-HN-0312')
  assert.equal(submitted.records.declaration.buyerMasked, 'Nguyễn H••• M•••')
  assert.equal(submitted.records.transaction.id, 'PTID-HN-00062')
  assert.equal(submitted.records.transaction.status, 'Đã khai báo giao dịch')
  assert.deepEqual(submitted.records.landRegistryCase, {
    id: 'LAND-CASE-PTID-HN-00062',
    transactionId: 'PTID-HN-00062',
    source: 'landRegistry',
    sourceCaseId: null,
    status: 'Đã chuyển hồ sơ',
    handedOffAt: '2026-11-13T08:45:00+07:00',
    updatedAt: '2026-11-13T08:45:00+07:00',
  })
  assert.equal(submitted.records.taxCase, null)
  assert.deepEqual(submitted.financialObligations.map(({ label, status }) => ({ label, status })), [
    { label: 'Thuế TNCN', status: 'Chờ thông báo' },
    { label: 'Lệ phí trước bạ', status: 'Chờ thông báo' },
  ])
  assert.deepEqual(submitted.auditEvents.map(({ type }) => type), [
    'representation_confirmation_requested',
    'representation_confirmed',
    'listing_sharing_confirmed',
    'listing_published_to_housenow',
    'transaction_declaration_submitted',
  ])
  const declarationAudit = submitted.auditEvents.at(-1)
  assert.equal(declarationAudit.actorOrganization, 'Sàn giao dịch bất động sản Hưng Thịnh Phát')
  assert.equal(declarationAudit.reason, 'Khai báo giao dịch đã công chứng')
  assert.equal(declarationAudit.correlationId, 'PTID-HN-00062')
  assert.equal(declarationAudit.before, null)
  assert.equal(declarationAudit.after.transactionStatus, 'Đã khai báo giao dịch')
  assert.deepEqual(submitted.integrationEvents.map(({ type }) => type), [
    'representation_request_sent',
    'representation_confirmation_received',
    'listing_created',
    'listing_sharing_confirmation_received',
    'housenow_listing_published',
    'land_registry_handoff_created',
  ])
  assert.equal(submitted.integrationEvents.at(-1).correlationId, 'PTID-HN-00062')
  assert.equal(new Set(submitted.auditEvents.map(({ id }) => id)).size, submitted.auditEvents.length)
  assert.equal(
    new Set(submitted.integrationEvents.map(({ id }) => id)).size,
    submitted.integrationEvents.length,
  )
  assert.equal(submitted.actionLog.length, 5)
  assert.strictEqual(reduce(submitted, submit, 'agent', PRIMARY_DECLARATION_PAYLOAD), submitted)

  const withDeposit = reduce(initial, submit, 'agent', {
    ...PRIMARY_DECLARATION_PAYLOAD,
    documents: {
      ...PRIMARY_DECLARATION_PAYLOAD.documents,
      depositContract: {
        fileName: 'hop-dong-dat-coc.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 840_512,
      },
    },
  })
  assert.deepEqual(Object.keys(withDeposit.records.declaration.documents), [
    'transferContract',
    'depositContract',
  ])
})

test('HNRE syncs the 357 source once and preserves field-level reconciliation', () => {
  const sync = V5_ACTIONS.SYNC_TRANSACTION_FROM_357
  const initial = createListedState()
  const submitted = reduce(
    initial,
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  )

  assert.strictEqual(reduce(initial, sync, 'vmls', TRANSACTION_357_FIXTURE), initial)
  assert.strictEqual(reduce(submitted, sync, 'agent', TRANSACTION_357_FIXTURE), submitted)
  assert.strictEqual(reduce(submitted, sync, 'vmls', {
    ...TRANSACTION_357_FIXTURE,
    extraField: 'not allowed',
  }), submitted)
  assert.strictEqual(reduce(submitted, sync, 'vmls', {
    ...TRANSACTION_357_FIXTURE,
    sourceUpdatedAt: '2026-02-31T09:05:00+07:00',
  }), submitted)
  assert.strictEqual(reduce(submitted, sync, 'vmls', {
    ...TRANSACTION_357_FIXTURE,
    buyerMasked: undefined,
  }), submitted)
  const missingNpid = { ...TRANSACTION_357_FIXTURE }
  delete missingNpid.npid
  assert.strictEqual(reduce(submitted, sync, 'vmls', missingNpid), submitted)

  const synced = reduce(submitted, sync, 'vmls', TRANSACTION_357_FIXTURE)
  assert.notStrictEqual(synced, submitted)
  assert.equal(synced.records.transactionSource357.transactionCode, '357-GD-2026-000812')
  assert.equal(synced.records.transactionSource357.source, '357')
  assert.equal(synced.records.reconciliation.status, 'matched')
  assert.deepEqual(synced.records.reconciliation.summary, {
    matched: 6,
    mismatched: 0,
    missingInVmls: 0,
    missingIn357: 0,
  })
  assert.equal(
    synced.records.reconciliation.fields.every(({ status }) => status === 'matched'),
    true,
  )
  assert.deepEqual(synced.records.declaration, submitted.records.declaration)
  assert.strictEqual(reduce(synced, sync, 'vmls', TRANSACTION_357_FIXTURE), synced)
})

test('357 reconciliation distinguishes conflicts and both kinds of missing value', () => {
  const declaration = {
    propertyId: 'CH2629522893',
    contractNumber: 'HDCN-2026-1111-PT',
    transactionValue: 18_400_000_000,
    buyerMasked: 'Nguyễn H••• M•••',
    sellerMasked: 'Trần V••• A•••',
    notaryOffice: null,
  }
  const source = {
    ...TRANSACTION_357_FIXTURE,
    transactionValue: 18_500_000_000,
    buyerMasked: undefined,
  }
  const result = reconcileTransactionSources(declaration, source)

  assert.equal(result.status, 'review_required')
  assert.equal(result.fields.find(({ field }) => field === 'transactionValue').status, 'mismatched')
  assert.equal(result.fields.find(({ field }) => field === 'buyerMasked').status, 'missing_in_357')
  assert.equal(result.fields.find(({ field }) => field === 'notaryOffice').status, 'missing_in_vmls')
  assert.deepEqual(result.summary, {
    matched: 3,
    mismatched: 1,
    missingInVmls: 1,
    missingIn357: 1,
  })
})

test('HNRE advances exactly one of the six external milestones per command', () => {
  const advance = V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING
  let state = createListedState()

  assert.equal(getNextExternalMilestone(state), null)
  state = reduce(
    state,
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  )
  assert.equal(getNextExternalMilestone(state).label, 'Bước 1: Tiếp nhận hồ sơ')
  assert.strictEqual(reduce(state, advance, 'agent', {}), state)
  assert.strictEqual(reduce(state, advance, 'vmls', { source: 'tax' }), state)

  state = reduce(state, advance, 'vmls', {})
  assert.equal(state.externalEvents.length, 1)
  assert.equal(state.externalEvents[0].step, 1)
  assert.equal(state.records.landRegistryCase.status, 'Đã tiếp nhận hồ sơ')
  assert.equal(state.records.landRegistryCase.sourceCaseId, 'DVCQG-TTHC-2026-19844')
  assert.equal(state.records.taxCase, null)

  state = reduce(state, advance, 'vmls', {})
  assert.equal(state.records.landRegistryCase.status, 'Niêm yết công khai kết quả kiểm tra')
  assert.equal(state.records.taxCase, null)

  // Step 10: VPĐKĐĐ sends the information transfer form to Thuế; no obligation is due yet.
  state = reduce(state, advance, 'vmls', {})
  assert.equal(state.externalEvents.length, 3)
  assert.equal(state.records.taxCase.status, 'Đã nhận Phiếu chuyển thông tin')
  assert.equal(
    state.integrationEvents.some(({ type }) => type === 'tax_information_transfer_received'),
    true,
  )
  assert.deepEqual(state.financialObligations.map(({ status }) => status), ['Chờ thông báo', 'Chờ thông báo'])
  assert.equal(state.notifications.some(({ id }) => id === 'NOTIF-SELLER-TAX-DUE'), false)

  // Step 12: the tax notice is issued and the seller is told to pay.
  state = reduce(state, advance, 'vmls', {})
  assert.equal(state.externalEvents.length, 4)
  assert.deepEqual([state.externalEvents[3].source, state.externalEvents[3].step], ['tax', 12])
  assert.equal(state.records.taxCase.status, 'Cần thực hiện nghĩa vụ tài chính')
  assert.equal(state.records.landRegistryCase.status, 'Chờ công dân thực hiện NVTC')
  assert.deepEqual(state.financialObligations.map(({ status }) => status), [
    'Cần thực hiện',
    'Cần thực hiện',
  ])
  assert.deepEqual(state.notifications.map(({ recipientRole, readAt }) => ({ recipientRole, readAt })), [
    { recipientRole: 'seller', readAt: '2026-11-04T10:10:00+07:00' },
    { recipientRole: 'seller', readAt: '2026-11-04T10:20:00+07:00' },
    { recipientRole: 'seller', readAt: null },
  ])
  assert.deepEqual(state.workItems.map(({ ownerRole, status }) => ({ ownerRole, status })), [
    { ownerRole: 'seller', status: 'resolved' },
    { ownerRole: 'seller', status: 'resolved' },
    { ownerRole: 'seller', status: 'open' },
  ])

  state = reduce(state, advance, 'vmls', {})
  assert.equal(state.externalEvents.length, 5)
  assert.deepEqual(state.financialObligations.map(({ label, status }) => ({ label, status })), [
    { label: 'Thuế TNCN', status: 'Đã hoàn thành' },
    { label: 'Lệ phí trước bạ', status: 'Đã hoàn thành' },
  ])
  assert.equal(state.records.taxCase.status, 'Đã hoàn thành nghĩa vụ tài chính')
  assert.equal(state.records.landRegistryCase.status, 'Lập tờ trình, in GCN')
  assert.equal(state.workItems.find(({ id }) => id === 'WORK-SELLER-TAX-DUE').status, 'resolved')
  assert.equal(state.records.transaction.completedAt, null)

  state = reduce(state, advance, 'vmls', {})
  assert.equal(state.externalEvents.length, 6)
  assert.equal(state.externalEvents[5].step, 17)
  assert.equal(state.records.landRegistryCase.status, 'Đã hoàn thành')
  assert.equal(state.records.transaction.status, 'Đã hoàn thành sang tên')
  assert.deepEqual(
    state.notifications.map(({ recipientRole }) => recipientRole),
    ['seller', 'seller', 'seller', 'seller', 'buyer'],
  )
  assert.deepEqual(state.workItems.map(({ ownerRole, status }) => ({ ownerRole, status })), [
    { ownerRole: 'seller', status: 'resolved' },
    { ownerRole: 'seller', status: 'resolved' },
    { ownerRole: 'seller', status: 'resolved' },
    { ownerRole: 'buyer', status: 'open' },
  ])
  assert.equal(getNextExternalMilestone(state), null)
  assert.strictEqual(reduce(state, advance, 'vmls', {}), state)
})

test('357 is not a gate for external status progression', () => {
  let state = reduce(
    createListedState(),
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  )
  state = reduce(state, V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING, 'vmls', {})
  assert.equal(state.externalEvents.length, 1)
  assert.equal(state.records.transactionSource357, null)

  state = reduce(state, V5_ACTIONS.SYNC_TRANSACTION_FROM_357, 'vmls', TRANSACTION_357_FIXTURE)
  assert.equal(state.records.reconciliation.status, 'matched')
  assert.equal(state.externalEvents.length, 1)
})

test('mismatched and missing 357 fields remain warnings and never gate progression', () => {
  const variants = [
    { ...TRANSACTION_357_FIXTURE, transactionValue: 18_500_000_000 },
    Object.fromEntries(Object.entries(TRANSACTION_357_FIXTURE).filter(([key]) => key !== 'buyerMasked')),
  ]

  for (const payload of variants) {
    let state = reduce(
      createListedState(),
      V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
      'agent',
      PRIMARY_DECLARATION_PAYLOAD,
    )
    state = reduce(state, V5_ACTIONS.SYNC_TRANSACTION_FROM_357, 'vmls', payload)
    assert.equal(state.records.reconciliation.status, 'review_required')
    const advanced = reduce(state, V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING, 'vmls', {})
    assert.equal(advanced.externalEvents.length, 1)
  }
})

test('duplicate, skipped or stale event history makes external advancement an atomic no-op', () => {
  let state = reduce(
    createListedState(),
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  )
  state = reduce(state, V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING, 'vmls', {})
  const [accepted] = state.externalEvents
  const invalidHistories = [
    [accepted, accepted],
    [{ ...accepted, id: 'LAND-EVT-PT-002', sequence: 2 }],
    [{ ...accepted, sourceUpdatedAt: '2026-11-12T10:15:00+07:00' }],
  ]

  for (const externalEvents of invalidHistories) {
    const malformed = { ...state, externalEvents }
    assert.equal(getNextExternalMilestone(malformed), null)
    assert.strictEqual(reduce(
      malformed,
      V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
      'vmls',
      {},
    ), malformed)
  }
})

test('only the recipient account can mark its notification as read', () => {
  let state = reduce(
    createListedState(),
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  )
  for (let index = 0; index < 4; index += 1) {
    state = reduce(state, V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING, 'vmls', {})
  }
  const notificationId = 'NOTIF-SELLER-TAX-DUE'

  assert.equal(getUnreadNotificationCount(state, 'seller'), 1)
  assert.equal(getUnreadNotificationCount(state, 'buyer'), 0)
  assert.strictEqual(reduce(
    state,
    V5_ACTIONS.MARK_NOTIFICATION_READ,
    'buyer',
    { notificationId },
  ), state)
  assert.strictEqual(reduce(
    state,
    V5_ACTIONS.MARK_NOTIFICATION_READ,
    'seller',
    { notificationId, read: true },
  ), state)

  const read = reduce(
    state,
    V5_ACTIONS.MARK_NOTIFICATION_READ,
    'seller',
    { notificationId },
  )
  assert.notStrictEqual(read, state)
  assert.equal(
    read.notifications.find(({ id }) => id === notificationId).readAt,
    '2026-11-14T09:14:00+07:00',
  )
  assert.equal(getUnreadNotificationCount(read, 'seller'), 0)
  assert.equal(read.auditEvents.at(-1).actorOrganization, null)
  assert.equal(read.auditEvents.at(-1).actorContext, 'Tài khoản cá nhân')
  assert.strictEqual(reduce(
    read,
    V5_ACTIONS.MARK_NOTIFICATION_READ,
    'seller',
    { notificationId },
  ), read)

  let otherBuyerState = reduce(
    createListedState(),
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    { ...PRIMARY_DECLARATION_PAYLOAD, buyerRef: 'PARTY-BUYER-OTHER-9999' },
  )
  for (let index = 0; index < 6; index += 1) {
    otherBuyerState = reduce(
      otherBuyerState,
      V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
      'vmls',
      {},
    )
  }
  assert.equal(getUnreadNotificationCount(otherBuyerState, 'buyer'), 0)
  assert.strictEqual(reduce(
    otherBuyerState,
    V5_ACTIONS.MARK_NOTIFICATION_READ,
    'buyer',
    { notificationId: 'NOTIF-BUYER-LAND-COMPLETE' },
  ), otherBuyerState)
})

test('the action contract exposes commands only to the account that can use them', () => {
  let state = createV5InitialState()
  assert.deepEqual(allowedV5ActionsFor(state, 'agent'), [
    V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
  ])
  assert.deepEqual(allowedV5ActionsFor(state, 'seller'), [])
  assert.deepEqual(allowedV5ActionsFor(state, 'brokerage'), [])
  assert.deepEqual(allowedV5ActionsFor(state, 'vmls'), [])
  assert.deepEqual(allowedV5ActionsFor(state, 'developer'), [])

  state = reduce(
    state,
    V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
    'agent',
    PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  )
  assert.deepEqual(allowedV5ActionsFor(state, 'agent'), [])
  assert.deepEqual(allowedV5ActionsFor(state, 'seller'), [
    V5_ACTIONS.CONFIRM_REPRESENTATION,
    V5_ACTIONS.DECLINE_REPRESENTATION,
    V5_ACTIONS.MARK_NOTIFICATION_READ,
  ])
  state = reduce(state, V5_ACTIONS.CONFIRM_REPRESENTATION, 'seller', { accepted: true })
  assert.deepEqual(allowedV5ActionsFor(state, 'agent'), [])
  assert.deepEqual(allowedV5ActionsFor(state, 'seller'), [
    V5_ACTIONS.CONFIRM_LISTING_SHARING,
    V5_ACTIONS.MARK_NOTIFICATION_READ,
  ])
  state = reduce(state, V5_ACTIONS.CONFIRM_LISTING_SHARING, 'seller', PRIMARY_LISTING_SHARING_PAYLOAD)
  assert.deepEqual(allowedV5ActionsFor(state, 'agent'), [
    V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
  ])
  state = reduce(state, V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW, 'agent', PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD)
  assert.deepEqual(allowedV5ActionsFor(state, 'agent'), [
    V5_ACTIONS.SYNC_LISTING_TO_PLATFORMS,
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
  ])
  state = reduce(
    state,
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  )
  assert.deepEqual(allowedV5ActionsFor(state, 'agent'), [])
  assert.deepEqual(allowedV5ActionsFor(state, 'vmls'), [
    V5_ACTIONS.SYNC_TRANSACTION_FROM_357,
    V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
  ])
  state = reduce(state, V5_ACTIONS.SYNC_TRANSACTION_FROM_357, 'vmls', TRANSACTION_357_FIXTURE)
  assert.deepEqual(allowedV5ActionsFor(state, 'vmls'), [
    V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
  ])
})

test('every command is an atomic no-op for every unauthorized account', () => {
  const roleIds = [...V5_ROLES.map(({ id }) => id), 'unknown-role']
  const initial = createV5InitialState()

  for (const actor of roleIds.filter((roleId) => roleId !== 'agent')) {
    assert.strictEqual(reduce(
      initial,
      V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
      actor,
      PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
    ), initial)
  }

  const requested = reduce(
    initial,
    V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
    'agent',
    PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  )
  for (const actor of roleIds.filter((roleId) => roleId !== 'seller')) {
    assert.strictEqual(reduce(
      requested,
      V5_ACTIONS.CONFIRM_REPRESENTATION,
      actor,
      { accepted: true },
    ), requested)
  }

  const listed = reduce(requested, V5_ACTIONS.CONFIRM_REPRESENTATION, 'seller', {
    accepted: true,
  })
  for (const actor of roleIds.filter((roleId) => roleId !== 'seller')) {
    assert.strictEqual(reduce(
      listed,
      V5_ACTIONS.CONFIRM_LISTING_SHARING,
      actor,
      PRIMARY_LISTING_SHARING_PAYLOAD,
    ), listed)
  }
  const sharingConfirmed = reduce(
    listed,
    V5_ACTIONS.CONFIRM_LISTING_SHARING,
    'seller',
    PRIMARY_LISTING_SHARING_PAYLOAD,
  )
  for (const actor of roleIds.filter((roleId) => roleId !== 'agent')) {
    assert.strictEqual(reduce(
      sharingConfirmed,
      V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
      actor,
      PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
    ), sharingConfirmed)
  }
  const published = reduce(
    sharingConfirmed,
    V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
    'agent',
    PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  )
  for (const actor of roleIds.filter((roleId) => roleId !== 'agent')) {
    assert.strictEqual(reduce(
      published,
      V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
      actor,
      PRIMARY_DECLARATION_PAYLOAD,
    ), published)
  }

  const submitted = reduce(
    published,
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  )
  for (const actor of roleIds.filter((roleId) => roleId !== 'vmls')) {
    assert.strictEqual(reduce(
      submitted,
      V5_ACTIONS.SYNC_TRANSACTION_FROM_357,
      actor,
      TRANSACTION_357_FIXTURE,
    ), submitted)
    assert.strictEqual(reduce(
      submitted,
      V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
      actor,
      {},
    ), submitted)
  }

  let notified = reduce(submitted, V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING, 'vmls', {})
  notified = reduce(notified, V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING, 'vmls', {})
  for (const actor of roleIds.filter((roleId) => roleId !== 'seller')) {
    assert.strictEqual(reduce(
      notified,
      V5_ACTIONS.MARK_NOTIFICATION_READ,
      actor,
      { notificationId: 'NOTIF-SELLER-TAX-DUE' },
    ), notified)
  }
})

test('V5 persistence replays accepted commands and fails closed for old or invalid logs', () => {
  const requestOnly = reduce(
    createV5InitialState(),
    V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
    'agent',
    PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  )
  assert.deepEqual(restoreV5State(serializeV5State(requestOnly)), requestOnly)
  const confirmedOnly = reduce(
    requestOnly,
    V5_ACTIONS.CONFIRM_REPRESENTATION,
    'seller',
    { accepted: true },
  )
  assert.deepEqual(restoreV5State(serializeV5State(confirmedOnly)), confirmedOnly)

  const sharingOnly = reduce(
    confirmedOnly,
    V5_ACTIONS.CONFIRM_LISTING_SHARING,
    'seller',
    PRIMARY_LISTING_SHARING_PAYLOAD,
  )
  assert.deepEqual(restoreV5State(serializeV5State(sharingOnly)), sharingOnly)
  const publishedOnly = reduce(
    sharingOnly,
    V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
    'agent',
    PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  )
  assert.deepEqual(restoreV5State(serializeV5State(publishedOnly)), publishedOnly)

  let state = reduce(
    publishedOnly,
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  )
  state = reduce(state, V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING, 'vmls', {})
  state = reduce(state, V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING, 'vmls', {})
  state = reduce(state, V5_ACTIONS.MARK_NOTIFICATION_READ, 'seller', {
    notificationId: 'NOTIF-SELLER-TAX-DUE',
  })
  state = reduce(state, V5_ACTIONS.SYNC_TRANSACTION_FROM_357, 'vmls', TRANSACTION_357_FIXTURE)

  const serialized = serializeV5State(state)
  assert.deepEqual(restoreV5State(serialized), state)
  assert.deepEqual(restoreV5State('{not-json'), createV5InitialState())
  assert.deepEqual(restoreV5State(JSON.stringify({
    version: 4,
    schema: 'vmls-operations-v4',
    caseId: 'phu-thuong-title-transfer',
    actionLog: [],
  })), createV5InitialState())

  const envelope = JSON.parse(serialized)
  envelope.actionLog[0].actor = 'brokerage'
  assert.deepEqual(restoreV5State(JSON.stringify(envelope)), createV5InitialState())
  envelope.actionLog[0].actor = 'agent'
  envelope.unexpected = true
  assert.deepEqual(restoreV5State(JSON.stringify(envelope)), createV5InitialState())
})

test('a 357 record with omitted comparison fields survives an exact V5 round-trip', () => {
  let state = reduce(
    createListedState(),
    V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    'agent',
    PRIMARY_DECLARATION_PAYLOAD,
  )
  const sourceWithMissingField = { ...TRANSACTION_357_FIXTURE }
  delete sourceWithMissingField.buyerMasked
  state = reduce(
    state,
    V5_ACTIONS.SYNC_TRANSACTION_FROM_357,
    'vmls',
    sourceWithMissingField,
  )

  assert.equal(state.records.reconciliation.status, 'review_required')
  assert.deepEqual(restoreV5State(serializeV5State(state)), state)
})

test('a malformed V5 state fails closed to the fixture instead of partially progressing', () => {
  const malformed = {
    ...createV5InitialState(),
    notifications: null,
  }
  assert.deepEqual(v5Reducer(malformed, {
    type: V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    actor: 'agent',
    payload: PRIMARY_DECLARATION_PAYLOAD,
  }), createV5InitialState())

  const inconsistentListing = createListedState()
  inconsistentListing.records.listing.propertyId = 'NPID-KHONG-KHOP'
  assert.deepEqual(v5Reducer(inconsistentListing, {
    type: V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
    actor: 'agent',
    payload: PRIMARY_DECLARATION_PAYLOAD,
  }), createV5InitialState())

  const inconsistentRepresentation = reduce(
    createV5InitialState(),
    V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
    'agent',
    PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  )
  inconsistentRepresentation.records.representation.request = null
  assert.deepEqual(v5Reducer(inconsistentRepresentation, {
    type: V5_ACTIONS.CONFIRM_REPRESENTATION,
    actor: 'seller',
    payload: { accepted: true },
  }), createV5InitialState())
})

test('the Seller can decline representation, the Agent is notified and can ask again', () => {
  let state = reduce(
    createV5InitialState(),
    V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
    'agent',
    PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  )
  assert.strictEqual(reduce(state, V5_ACTIONS.DECLINE_REPRESENTATION, 'agent', {}), state)
  assert.strictEqual(reduce(state, V5_ACTIONS.REQUEST_REPRESENTATION_AGAIN, 'agent', {}), state)

  for (let round = 1; round <= 2; round += 1) {
    state = reduce(state, V5_ACTIONS.DECLINE_REPRESENTATION, 'seller', {})
    assert.equal(state.records.representation.status, 'Đã từ chối')
    assert.equal(state.records.listing, null)
    assert.deepEqual(allowedV5ActionsFor(state, 'seller'), [])
    assert.deepEqual(allowedV5ActionsFor(state, 'agent'), [
      V5_ACTIONS.REQUEST_REPRESENTATION_AGAIN,
      V5_ACTIONS.MARK_NOTIFICATION_READ,
    ])
    const declinedNotices = state.notifications.filter(({ recipientRole }) => recipientRole === 'agent')
    assert.equal(declinedNotices.length, 1, `round ${round} keeps one Agent notification`)
    assert.equal(declinedNotices[0].title, 'Người bán từ chối cấp quyền đại diện')
    assert.equal(getUnreadNotificationCount(state, 'agent'), 1)
    assert.equal(getUnreadNotificationCount(state, 'seller'), 0)
    assert.equal(restoreV5State(serializeV5State(state)).records.representation.status, 'Đã từ chối')

    state = reduce(state, V5_ACTIONS.REQUEST_REPRESENTATION_AGAIN, 'agent', {})
    assert.equal(state.records.representation.status, 'Chờ xác nhận')
    assert.equal(getUnreadNotificationCount(state, 'agent'), 0)
    const sellerNotices = state.notifications.filter(({ recipientRole }) => recipientRole === 'seller')
    assert.equal(sellerNotices.length, 1)
    assert.equal(sellerNotices[0].title, 'Môi giới gửi lại yêu cầu xác nhận quyền đại diện')
    assert.equal(sellerNotices[0].readAt, null)
    assert.deepEqual(allowedV5ActionsFor(state, 'seller').slice(0, 2), [
      V5_ACTIONS.CONFIRM_REPRESENTATION,
      V5_ACTIONS.DECLINE_REPRESENTATION,
    ])
  }

  state = reduce(state, V5_ACTIONS.CONFIRM_REPRESENTATION, 'seller', { accepted: true })
  assert.equal(state.records.representation.status, 'Đã xác nhận')
  assert.equal(state.records.listing.id, PRIMARY_LISTING_ID)
  state = reduce(state, V5_ACTIONS.CONFIRM_LISTING_SHARING, 'seller', PRIMARY_LISTING_SHARING_PAYLOAD)
  assert.deepEqual(allowedV5ActionsFor(state, 'agent'), [V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW])
  assert.equal(restoreV5State(serializeV5State(state)).records.listingSharing.status, 'Đã xác nhận')
})

test('shared price, areas and address must match the groups the Seller switched on', () => {
  let listed = reduce(
    createV5InitialState(),
    V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
    'agent',
    PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  )
  listed = reduce(listed, V5_ACTIONS.CONFIRM_REPRESENTATION, 'seller', { accepted: true })
  const share = (visibleGroups, details) => reduce(
    listed,
    V5_ACTIONS.CONFIRM_LISTING_SHARING,
    'seller',
    { accepted: true, visibleGroups, details },
  )
  const all = ['identity', 'property', 'price', 'landArea', 'builtArea', 'address', 'content', 'brokerage']
  const details = {
    desiredPrice: 18_250_000_000,
    landArea: 72.5,
    builtArea: 290,
    address: { ward: 'Phường Phú Thượng', street: 'Số 12 ngõ 45 An Dương Vương' },
  }

  const accepted = share(all, details)
  assert.deepEqual(accepted.records.listingSharing.details, details)
  assert.deepEqual(share(['identity', 'property', 'brokerage'], {}).records.listingSharing.details, {})

  for (const [label, groups, invalid] of [
    ['value for a group left off', ['identity', 'property', 'brokerage'], { desiredPrice: 1 }],
    ['missing value for a group on', all, { ...details, builtArea: undefined }],
    ['fractional price', all, { ...details, desiredPrice: 1.5 }],
    ['zero area', all, { ...details, landArea: 0 }],
    ['ward outside Hà Nội', all, { ...details, address: { ward: 'Phường Bến Nghé', street: 'Số 1' } }],
    ['former district name', all, { ...details, address: { ward: 'Tây Hồ', street: 'Số 1' } }],
    ['blank street', all, { ...details, address: { ward: 'Phường Phú Thượng', street: '' } }],
  ]) {
    const payloadDetails = JSON.parse(JSON.stringify(invalid))
    assert.strictEqual(share(groups, payloadDetails), listed, label)
  }
})

test('an owner posting carries their terms; a direct assignment skips the Môi giới request and sharing step', () => {
  const unposted = journeyForCase('hnre-case-131637')
  const fresh = unposted.createV5InitialState()
  const terms = { askingPrice: 7_900_000_000, landArea: 92.5, builtArea: 88, bedrooms: 3 }
  const post = (state, payload, actor = 'seller') => unposted.v5Reducer(state, { type: V5_ACTIONS.POST_LISTING, actor, payload })

  // Public: the Môi giới registers as before, and HNRE's Tin bán carries the poster's price and area.
  let state = post(fresh, { mode: 'public', ...terms })
  assert.equal(state.records.representation.status, 'Chưa gửi')
  assert.deepEqual(unposted.allowedV5ActionsFor(state, 'agent'), [V5_ACTIONS.REQUEST_SELLER_CONFIRMATION])
  state = unposted.v5Reducer(state, { type: V5_ACTIONS.REQUEST_SELLER_CONFIRMATION, actor: 'agent', payload: { propertyId: 'CH2629131637', scope: 'Độc quyền', startsOn: '2026-11-03', expiresOn: '2026-12-03' } })
  state = unposted.v5Reducer(state, { type: V5_ACTIONS.CONFIRM_REPRESENTATION, actor: 'seller', payload: { accepted: true } })
  assert.deepEqual(state.records.listing.askingPrice, { value: 7_900_000_000, currency: 'VND' })
  assert.deepEqual(state.records.listing.area, { value: 92.5, unit: 'm²' })
  assert.deepEqual(unposted.allowedV5ActionsFor(state, 'seller'), [V5_ACTIONS.CONFIRM_LISTING_SHARING, V5_ACTIONS.MARK_NOTIFICATION_READ])

  // Assign: found by certificate code; selling rights and sharing are confirmed in one step.
  const assignment = { mode: 'assign', ...terms, brokerCode: '29001090012345320', scope: 'Không độc quyền', startsOn: '2026-11-04', expiresOn: '2027-01-04', visibleGroups: ['identity', 'property', 'price', 'brokerage'], details: { desiredPrice: 7_900_000_000 } }
  const assigned = post(fresh, assignment)
  assert.equal(assigned.records.representation.status, 'Đã xác nhận')
  assert.equal(assigned.records.listingSharing.status, 'Đã xác nhận')
  assert.ok(unposted.allowedV5ActionsFor(assigned, 'agent').includes(V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW))
  const published = unposted.v5Reducer(assigned, { type: V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW, actor: 'agent', payload: { listingId: assigned.records.listing.id } })
  assert.equal(unposted.projectV5Public(published).listings[0].askingPrice.value, 7_900_000_000)
  assert.equal(unposted.restoreV5State(unposted.serializeV5State(published)).actionLog.length, 2)

  // Unknown Môi giới code, a shared price that differs from the posted one, a second posting, and
  // a property already offered on Tin bán are all rejected.
  assert.equal(post(fresh, { ...assignment, brokerCode: '000000000000' }), fresh)
  assert.equal(post(fresh, { ...assignment, details: { desiredPrice: 1_000_000_000 } }), fresh)
  const posted = post(fresh, { mode: 'public', ...terms })
  assert.equal(post(posted, { mode: 'public', ...terms }), posted)
  const registrable = journeyForCase('hnre-case-609855')
  const registrableState = registrable.createV5InitialState()
  assert.equal(registrable.v5Reducer(registrableState, { type: V5_ACTIONS.POST_LISTING, actor: 'seller', payload: { mode: 'public', ...terms } }), registrableState)
})

test('a HouseNow posting with an NPID links once; PLID needs the Seller, who may then edit the posting', () => {
  const linked = journeyForCase('hnre-case-696626')
  const fx = linked.createV5InitialState()
  const act = (state, type, actor, payload = {}) => linked.v5Reducer(state, { type, actor, payload })
  const content = { title: 'Căn hộ S2-12A 3 PN, 96 m²', askingPrice: 8_450_000_000, area: 96, bedrooms: 3 }
  const request = { propertyId: 'CH2629696626', scope: 'Độc quyền', startsOn: '2026-11-03', expiresOn: '2026-12-03' }

  // The Môi giới cannot ask for representation until the HouseNow posting has synced.
  assert.equal(act(fx, V5_ACTIONS.REQUEST_SELLER_CONFIRMATION, 'agent', request), fx)
  // Only the fixture's own HouseNow listing code links; a second sync is a no-op, not a new dossier.
  assert.equal(act(fx, V5_ACTIONS.SYNC_HOUSENOW_POSTING, 'agent', { houseNowListingId: 'HN-LST-00001', propertyId: 'CH2629696626', content }), fx)
  let state = act(fx, V5_ACTIONS.SYNC_HOUSENOW_POSTING, 'agent', { houseNowListingId: 'HN-LST-79517', propertyId: 'CH2629696626', content })
  assert.equal(state.records.incomingListing.content.title, content.title)
  assert.equal(act(state, V5_ACTIONS.SYNC_HOUSENOW_POSTING, 'agent', { houseNowListingId: 'HN-LST-79517', propertyId: 'CH2629696626', content }), state)
  assert.equal(state.records.listing, null)

  state = act(state, V5_ACTIONS.REQUEST_SELLER_CONFIRMATION, 'agent', request)
  assert.equal(linked.projectHouseNowListing(state).verification, null)
  assert.equal(state.records.listing, null)
  assert.equal(act(state, V5_ACTIONS.EDIT_HOUSENOW_LISTING, 'seller', { content: { ...content, askingPrice: 1 } }), state)

  state = act(state, V5_ACTIONS.CONFIRM_REPRESENTATION, 'seller', { accepted: true })
  const verification = linked.projectHouseNowListing(state).verification
  assert.equal(verification.listingId, 'PLID-HN-00317')
  assert.equal(verification.propertyId, 'CH2629696626')
  assert.equal(JSON.stringify(linked.projectHouseNowListing(state)).includes('Trần'), false)

  // Only the Người bán edits, only after confirming; the edited values replace the Môi giới's on
  // HouseNow and on the Tin bán, and saving the same content again changes nothing.
  const edited = { ...content, title: 'Căn hộ S2-12A view hồ Tây', askingPrice: 8_200_000_000, area: 97 }
  assert.equal(act(state, V5_ACTIONS.EDIT_HOUSENOW_LISTING, 'agent', { content: edited }), state)
  state = act(state, V5_ACTIONS.EDIT_HOUSENOW_LISTING, 'seller', { content: edited })
  assert.equal(linked.projectHouseNowListing(state).content.title, 'Căn hộ S2-12A view hồ Tây')
  assert.deepEqual(state.records.listing.askingPrice, { value: 8_200_000_000, currency: 'VND' })
  assert.equal(linked.projectV5Public(state).listings[0].area.value, 97)
  assert.equal(act(state, V5_ACTIONS.EDIT_HOUSENOW_LISTING, 'seller', { content: edited }), state)

  // The Người bán keeps the price and title off the public listing: HouseNow and the Tin bán drop
  // them, HNRE keeps them, and an unknown field name is rejected.
  assert.equal(act(state, V5_ACTIONS.EDIT_HOUSENOW_LISTING, 'seller', { content: edited, hiddenFields: ['phone'] }), state)
  state = act(state, V5_ACTIONS.EDIT_HOUSENOW_LISTING, 'seller', { content: edited, hiddenFields: ['title', 'askingPrice'] })
  const publicPosting = linked.projectHouseNowListing(state).content
  assert.equal('askingPrice' in publicPosting || 'title' in publicPosting, false)
  assert.equal(publicPosting.area, 97)
  const tinBan = linked.projectV5Public(state).listings[0]
  assert.equal(tinBan.askingPrice, null)
  assert.equal(tinBan.title.includes('hồ Tây'), false)
  assert.equal(state.records.incomingListing.content.askingPrice, 8_200_000_000)
  state = act(state, V5_ACTIONS.EDIT_HOUSENOW_LISTING, 'seller', { content: edited, hiddenFields: [] })
  assert.equal(linked.projectHouseNowListing(state).content.askingPrice, 8_200_000_000)

  // The declaration follows the original flow straight after confirmation; edits stop once it is in.
  const caseFixtures = caseForId('CH2629696626')
  state = act(state, V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION, 'agent', caseFixtures.declarationPayload)
  assert.equal(state.records.transaction.id, 'PTID-HN-00117')
  assert.equal(act(state, V5_ACTIONS.EDIT_HOUSENOW_LISTING, 'seller', { content }), state)
  assert.equal(linked.restoreV5State(linked.serializeV5State(state)).actionLog.length, 7)
})
