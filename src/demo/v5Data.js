// @ts-check

export const V5_SCHEMA_VERSION = 10
export const V5_SCHEMA = 'vmls-phu-thuong-listing-publication-transaction-v10'
export const V5_STORAGE_KEY = 'vmls:phu-thuong:2026-08:v8'
// Selling-right requests for REGISTRABLE_PROPERTIES; kept beside the journey state, cleared with it.
export const EXTRA_REGISTRATIONS_STORAGE_KEY = 'hnre:extra-registrations:2026-12:v1'
export const EXTRA_CASES_STORAGE_KEY = 'hnre:property-cases:2026-12:v1'
export const V5_PRIMARY_CASE_ID = 'phu-thuong-title-transfer'
export const PRIMARY_PROPERTY_ID = 'CH2629522893'
export const PRIMARY_LISTING_ID = 'PLID-HN-00208'
export const HOUSING_MARKET_INFORMATION_SYSTEM_NAME = 'Hệ thống thông tin về nhà ở và thị trường bất động sản'

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}

/** The brokerage the Môi giới and Sàn môi giới accounts work for. */
export const BROKERAGE_NAME = 'Sàn giao dịch bất động sản Hưng Thịnh Phát'

export const V5_ROLES = deepFreeze([
  {
    id: 'agent',
    label: 'Môi giới',
    shortLabel: 'MG',
    organization: BROKERAGE_NAME,
    purpose: 'Xin quyền đại diện, phát hành Tin bán lên HouseNow và khai báo giao dịch đã công chứng.',
  },
  {
    id: 'brokerage',
    label: 'Sàn môi giới',
    shortLabel: 'SÀN',
    organization: BROKERAGE_NAME,
    purpose: 'Giám sát quyền đại diện, Tin bán và hồ sơ giao dịch trong phạm vi sàn.',
  },
  {
    id: 'seller',
    label: 'Người bán',
    shortLabel: 'NB',
    organization: null,
    accountContext: 'Tài khoản cá nhân',
    purpose: 'Xác nhận quyền đại diện, thông tin được chia sẻ và theo dõi thông báo liên quan.',
  },
  {
    id: 'buyer',
    label: 'Người mua',
    shortLabel: 'NM',
    organization: null,
    accountContext: 'Tài khoản cá nhân',
    purpose: 'Theo dõi kết quả sang tên và nhận thông báo trả kết quả.',
  },
  {
    id: 'vmls',
    label: 'Vận hành HNRE',
    shortLabel: 'HNRE',
    organization: 'HNRE Hà Nội',
    purpose: `Đồng bộ nguồn ${HOUSING_MARKET_INFORMATION_SYSTEM_NAME} và trạng thái xử lý ngoài HNRE.`,
  },
])

export const PUBLIC_LISTINGS = deepFreeze([
  {
    id: PRIMARY_LISTING_ID,
    propertyId: PRIMARY_PROPERTY_ID,
    title: 'Nhà phố Phú Thượng · Tây Hồ',
    propertyType: 'Nhà ở riêng lẻ',
    location: { ward: 'Phú Thượng', district: 'Tây Hồ', city: 'Hà Nội' },
    askingPrice: { value: 18_600_000_000, currency: 'VND' },
    area: { value: 72, unit: 'm²' },
    bedrooms: 4,
    status: 'Đang bán',
    provenance: {
      source: 'HouseNow',
      sourceKey: 'HN-LST-78421',
      sourceVersion: '2026.11.11-03',
      retrievedAt: '2026-11-12T08:30:00+07:00',
    },
  },
  {
    id: 'PLID-HN-00209',
    propertyId: 'CH2629102458',
    title: 'Căn hộ Ngoại Giao Đoàn · Bắc Từ Liêm',
    propertyType: 'Căn hộ chung cư',
    location: { ward: 'Xuân Tảo', district: 'Bắc Từ Liêm', city: 'Hà Nội' },
    askingPrice: { value: 8_950_000_000, currency: 'VND' },
    area: { value: 118, unit: 'm²' },
    bedrooms: 3,
    status: 'Đang bán',
    provenance: {
      source: 'HouseNow',
      sourceKey: 'HN-LST-78435',
      sourceVersion: '2026.11.10-01',
      retrievedAt: '2026-11-12T08:30:00+07:00',
    },
  },
  {
    id: 'PLID-HN-00210',
    propertyId: 'CH2629350961',
    title: 'Nhà phố Việt Hưng · Long Biên',
    propertyType: 'Nhà ở riêng lẻ',
    location: { ward: 'Việt Hưng', district: 'Long Biên', city: 'Hà Nội' },
    askingPrice: { value: 15_200_000_000, currency: 'VND' },
    area: { value: 84, unit: 'm²' },
    bedrooms: 5,
    status: 'Đang bán',
    provenance: {
      source: 'HouseNow',
      sourceKey: 'HN-LST-78394',
      sourceVersion: '2026.11.09-02',
      retrievedAt: '2026-11-12T08:30:00+07:00',
    },
  },
  {
    id: 'PLID-HN-00211',
    propertyId: 'CH2629491583',
    title: 'Căn hộ Mỹ Đình · Nam Từ Liêm',
    propertyType: 'Căn hộ chung cư',
    location: { ward: 'Mỹ Đình 1', district: 'Nam Từ Liêm', city: 'Hà Nội' },
    askingPrice: { value: 6_780_000_000, currency: 'VND' },
    area: { value: 96, unit: 'm²' },
    bedrooms: 3,
    status: 'Đang bán',
    provenance: {
      source: 'HouseNow',
      sourceKey: 'HN-LST-78288',
      sourceVersion: '2026.11.08-04',
      retrievedAt: '2026-11-12T08:30:00+07:00',
    },
  },
  {
    id: 'PLID-HN-00212',
    propertyId: 'CH2629574730',
    title: 'Nhà phố Văn Quán · Hà Đông',
    propertyType: 'Nhà ở riêng lẻ',
    location: { ward: 'Văn Quán', district: 'Hà Đông', city: 'Hà Nội' },
    askingPrice: { value: 13_500_000_000, currency: 'VND' },
    area: { value: 68, unit: 'm²' },
    bedrooms: 4,
    status: 'Đang bán',
    provenance: {
      source: 'HouseNow',
      sourceKey: 'HN-LST-78176',
      sourceVersion: '2026.11.07-01',
      retrievedAt: '2026-11-12T08:30:00+07:00',
    },
  },
])

/** Photo of a Property on its Tin bán card. @param {string} propertyId */
export function listingPhoto(propertyId) {
  return `/assets/listings/${propertyId}.webp`
}

// Properties in the registry that no Agent represents yet. They appear on Tin bán with
// `Đăng ký quyền bán`. An Agent can request selling rights for each; only the primary
// Phú Thượng property continues past the request into the full journey.
export const REGISTRABLE_PROPERTIES = deepFreeze([
  ['CH2629609855', 'Nhà phố Quảng An · Tây Hồ', 'Nhà ở riêng lẻ', 'Quảng An', 'Tây Hồ', 65],
  ['CH2629669388', 'Căn hộ Xuân La · Tây Hồ', 'Căn hộ chung cư', 'Xuân La', 'Tây Hồ', 88],
  ['CH2629789172', 'Nhà phố Nhật Tân · Tây Hồ', 'Nhà ở riêng lẻ', 'Nhật Tân', 'Tây Hồ', 54],
  ['CH2629258000', 'Căn hộ Dịch Vọng · Cầu Giấy', 'Căn hộ chung cư', 'Dịch Vọng', 'Cầu Giấy', 102],
  ['CH2629500147', 'Nhà phố Nghĩa Đô · Cầu Giấy', 'Nhà ở riêng lẻ', 'Nghĩa Đô', 'Cầu Giấy', 47],
  ['CH2629160305', 'Căn hộ Trung Hòa · Cầu Giấy', 'Căn hộ chung cư', 'Trung Hòa', 'Cầu Giấy', 76],
  ['CH2629598653', 'Nhà phố Kim Mã · Ba Đình', 'Nhà ở riêng lẻ', 'Kim Mã', 'Ba Đình', 41],
  ['CH2629400934', 'Căn hộ Mỹ Đình 2 · Nam Từ Liêm', 'Căn hộ chung cư', 'Mỹ Đình 2', 'Nam Từ Liêm', 92],
  ['CH2629930317', 'Nhà vườn Phú Thượng · Tây Hồ', 'Nhà ở riêng lẻ', 'Phú Thượng', 'Tây Hồ', 60],
  ['CH2629299578', 'Căn hộ Việt Hưng · Long Biên', 'Căn hộ chung cư', 'Việt Hưng', 'Long Biên', 71],
  ['CH2629924883', 'Nhà phố Bồ Đề · Long Biên', 'Nhà ở riêng lẻ', 'Bồ Đề', 'Long Biên', 58],
  ['CH2629448427', 'Căn hộ Văn Quán · Hà Đông', 'Căn hộ chung cư', 'Văn Quán', 'Hà Đông', 84],
  ['CH2629384266', 'Nhà phố Mộ Lao · Hà Đông', 'Nhà ở riêng lẻ', 'Mộ Lao', 'Hà Đông', 63],
].map(([id, label, type, ward, district, area]) => ({
  id,
  label,
  type,
  certificateStatus: 'Đã có Giấy chứng nhận',
  location: { ward, district, city: 'Hà Nội' },
  area: { value: area, unit: 'm²' },
})))

// Registry properties of Trần Văn An that nobody has put up for sale yet. They stay off Tin bán
// until the owner posts them (publicly or straight to a Môi giới), or a Môi giới enters the NPID
// to request selling rights. `registry` holds what the certificate record says; it carries no
// price or area, which the poster enters.
export const UNPOSTED_PROPERTIES = deepFreeze([
  {
    id: 'CH2629475522',
    label: 'Nhà phố Thụy Khuê · Tây Hồ',
    type: 'Nhà ở riêng lẻ',
    certificateStatus: 'Đã có Giấy chứng nhận',
    location: { ward: 'Thụy Khuê', district: 'Tây Hồ', city: 'Hà Nội' },
    registry: {
      certificateNumber: 'DE 418392',
      registryEntryNumber: 'CS 06218',
      parcelNumber: '142',
      mapSheetNumber: '18',
      project: null,
      building: null,
      unit: null,
      landUsePurpose: 'Đất ở tại đô thị',
      ownershipForm: 'Sử dụng riêng',
      ownerMasked: 'Trần V••• A•••',
    },
  },
  {
    id: 'CH2629131637',
    label: 'Căn hộ Starlake · Tây Hồ',
    type: 'Căn hộ chung cư',
    certificateStatus: 'Đã có Giấy chứng nhận',
    location: { ward: 'Xuân La', district: 'Tây Hồ', city: 'Hà Nội' },
    registry: {
      certificateNumber: 'DK 502716',
      registryEntryNumber: 'CS 07345',
      parcelNumber: '56',
      mapSheetNumber: '7',
      project: 'Khu đô thị Tây Hồ Tây (Starlake)',
      building: 'Tòa A2',
      unit: 'A2-1508',
      landUsePurpose: 'Đất ở tại đô thị',
      ownershipForm: 'Sử dụng chung',
      ownerMasked: 'Trần V••• A•••',
    },
  },
  {
    id: 'CH2629262917',
    label: 'Nhà phố Yên Hòa · Cầu Giấy',
    type: 'Nhà ở riêng lẻ',
    certificateStatus: 'Đã có Giấy chứng nhận',
    location: { ward: 'Yên Hòa', district: 'Cầu Giấy', city: 'Hà Nội' },
    registry: {
      certificateNumber: 'DG 371054',
      registryEntryNumber: 'CS 05129',
      parcelNumber: '318',
      mapSheetNumber: '24',
      project: null,
      building: null,
      unit: null,
      landUsePurpose: 'Đất ở tại đô thị',
      ownershipForm: 'Sử dụng riêng',
      ownerMasked: 'Trần V••• A•••',
    },
  },
])

// Registry properties a Môi giới links by NPID from a HouseNow posting. They stay off Tin bán: the
// HouseNow posting syncs into HNRE, then the Môi giới asks the Người bán for representation rights.
export const HOUSENOW_LINKED_PROPERTIES = deepFreeze([
  {
    id: 'CH2629696626',
    label: 'Căn hộ S2-12A · Thụy Khuê',
    type: 'Căn hộ chung cư',
    certificateStatus: 'Đã có Giấy chứng nhận',
    location: { ward: 'Thụy Khuê', district: 'Tây Hồ', city: 'Hà Nội' },
    area: { value: 96, unit: 'm²' },
  },
])

// Môi giới a Người bán can assign directly, found by either identification code.
export const BROKER_DIRECTORY = deepFreeze([
  {
    personalId: '001090012345',
    certificateId: '29001090012345320',
    reference: '14067095123456',
    name: 'Phạm Quang Minh',
    maskedName: 'Phạm Q••• M•••',
    organization: BROKERAGE_NAME,
  },
])

/** The Môi giới whose personal or certificate identification code matches, or null. @param {string} code */
export function findBroker(code) {
  const key = String(code ?? '').trim().toUpperCase()
  return BROKER_DIRECTORY.find(({ personalId, certificateId }) => key && (personalId === key || certificateId === key)) ?? null
}

export const PRIMARY_PROPERTY = deepFreeze({
  id: PRIMARY_PROPERTY_ID,
  label: 'Nhà phố Phú Thượng · Tây Hồ',
  type: 'Nhà ở riêng lẻ',
  certificateStatus: 'Đã có Giấy chứng nhận',
  location: {
    ward: 'Phú Thượng',
    district: 'Tây Hồ',
    city: 'Hà Nội',
  },
})

const sampleSource = (sourceKey, sourceUpdatedAt, receivedAt) => ({
  name: 'Dữ liệu HNRE Hà Nội',
  sourceKey,
  sourceUpdatedAt,
  receivedAt,
})

const vnd = (value) => ({ value, currency: 'VND' })

export const PRIMARY_PROPERTY_HISTORY = deepFreeze({
  propertyId: PRIMARY_PROPERTY_ID,
  transfers: [
    {
      id: 'TRANSFER-HISTORY-PT-2014-001',
      propertyId: PRIMARY_PROPERTY_ID,
      transactionType: 'Mua bán',
      contractNumber: 'HĐMB-HN-2014-0918',
      contractDate: '2014-09-18',
      recordedAt: '2014-09-26',
      transactionValue: vnd(6_800_000_000),
      seller: 'Nguyễn V••• H•••',
      buyer: 'Lê T••• H•••',
      notaryOffice: 'Văn phòng công chứng Hồ Tây',
      source: sampleSource(
        'HN-TRANSFER-2014-0918',
        '2026-11-10T09:10:00+07:00',
        '2026-11-10T09:12:00+07:00',
      ),
    },
    {
      id: 'TRANSFER-HISTORY-PT-2020-002',
      propertyId: PRIMARY_PROPERTY_ID,
      transactionType: 'Chuyển nhượng',
      contractNumber: 'HĐCN-HN-2020-0625',
      contractDate: '2020-06-25',
      recordedAt: '2020-07-03',
      transactionValue: vnd(12_600_000_000),
      seller: 'Lê T••• H•••',
      buyer: 'Trần V••• A•••',
      notaryOffice: 'Văn phòng công chứng Tây Hồ',
      source: sampleSource(
        'HN-TRANSFER-2020-0625',
        '2026-11-10T09:14:00+07:00',
        '2026-11-10T09:16:00+07:00',
      ),
    },
  ],
  securityInterests: [
    {
      id: 'SECURITY-HISTORY-PT-2024-002',
      propertyId: PRIMARY_PROPERTY_ID,
      type: 'Thế chấp quyền sử dụng đất và tài sản gắn liền với đất',
      registeredOn: '2024-03-15',
      releasedOn: null,
      securedParty: 'Ngân hàng Minh Việt',
      grantor: 'Trần V••• A•••',
      securedAmount: vnd(5_100_000_000),
      status: 'Đang hiệu lực',
      loanId: 'LOAN-HISTORY-PT-2024-002',
      source: sampleSource(
        'HN-SECURITY-2024-002',
        '2026-11-10T09:24:00+07:00',
        '2026-11-10T09:26:00+07:00',
      ),
    },
  ],
  loans: [
    {
      id: 'LOAN-HISTORY-PT-2024-002',
      propertyId: PRIMARY_PROPERTY_ID,
      purpose: 'Vay thế chấp',
      originalPrincipal: vnd(5_100_000_000),
      outstandingBalance: {
        ...vnd(4_760_000_000),
        asOf: '2026-11-12',
      },
      interestRate: {
        annualPercent: 8.4,
        type: 'Thả nổi',
      },
      termMonths: 180,
      disbursedOn: '2024-03-15',
      closedOn: null,
      status: 'Đang hiệu lực',
      refinancesLoanId: null,
      milestones: [
        {
          type: 'DISBURSEMENT',
          occurredOn: '2024-03-15',
          label: 'Giải ngân khoản vay thế chấp',
          amount: vnd(5_100_000_000),
        },
        {
          type: 'PRINCIPAL_PAYMENT',
          occurredOn: '2026-11-12',
          label: 'Gốc đã thanh toán lũy kế',
          amount: vnd(340_000_000),
        },
      ],
      source: sampleSource(
        'HN-LOAN-2024-002',
        '2026-11-12T08:00:00+07:00',
        '2026-11-12T08:02:00+07:00',
      ),
    },
  ],
})

export const PRIMARY_REPRESENTATION = deepFreeze({
  id: 'REP-HN-00044',
  propertyId: PRIMARY_PROPERTY_ID,
  confirmationId: 'XND-HN-00044',
  confirmationChannel: 'Tài khoản HNRE',
  allowedScopes: ['Độc quyền', 'Không độc quyền'],
  parties: {
    seller: {
      reference: 'PARTY-SELLER-HN-0312',
      maskedName: 'Trần V••• A•••',
    },
    representative: {
      reference: '14067095123456',
      maskedName: 'Phạm Q••• M•••',
      organization: BROKERAGE_NAME,
    },
  },
})

export const PRIMARY_REPRESENTATION_REQUEST_PAYLOAD = deepFreeze({
  propertyId: PRIMARY_PROPERTY_ID,
  scope: 'Độc quyền',
  startsOn: '2026-11-03',
  expiresOn: '2026-12-03',
})

// `detail` names the value the Seller enters when sharing that group (see the sharing payload).
export const LISTING_SHARING_GROUPS = deepFreeze([
  { id: 'identity', label: 'Mã định danh BĐS và Mã rao bán', required: true },
  { id: 'property', label: 'Thông tin Bất động sản', required: true },
  { id: 'price', label: 'Giá mong muốn', required: false, detail: 'desiredPrice' },
  { id: 'landArea', label: 'Diện tích sổ đỏ', required: false, detail: 'landArea' },
  { id: 'builtArea', label: 'Diện tích xây dựng', required: false, detail: 'builtArea' },
  { id: 'address', label: 'Địa chỉ chính xác', required: false, detail: 'address' },
  { id: 'content', label: 'Nội dung và hình ảnh Tin bán', required: false },
  { id: 'brokerage', label: 'Thông tin Môi giới và Sàn', required: true },
])

export const PRIMARY_LISTING_SHARING_PAYLOAD = deepFreeze({
  accepted: true,
  visibleGroups: ['identity', 'property', 'price', 'content', 'brokerage'],
  details: { desiredPrice: 18_600_000_000 },
})

// The listing platform a Môi giới posts a Tin bán to. Every Tin bán goes to HouseNow only: the
// Môi giới no longer picks platforms, and the declaration is matched against the HouseNow record.
export const LISTING_PLATFORMS = deepFreeze([
  { id: 'housenow', label: 'HouseNow', required: true },
])

export const PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD = deepFreeze({
  listingId: PRIMARY_LISTING_ID,
  platforms: ['housenow'],
})

export const PRIMARY_LISTING = deepFreeze({
  ...PUBLIC_LISTINGS.find(({ id }) => id === PRIMARY_LISTING_ID),
  representationId: PRIMARY_REPRESENTATION.id,
  seller: PRIMARY_REPRESENTATION.parties.seller,
})

export const HOUSE_NOW_SNAPSHOT = deepFreeze({
  id: 'HNSNAP-PLID-HN-00208-20261112',
  listingId: PRIMARY_LISTING_ID,
  propertyId: PRIMARY_PROPERTY_ID,
  externalListingId: 'HN-LST-78421',
  source: 'HouseNow',
  sourceVersion: '2026.11.11-03',
  sourceUpdatedAt: '2026-11-11T17:45:00+07:00',
  retrievedAt: '2026-11-12T08:30:00+07:00',
  payload: {
    title: 'Nhà phố Phú Thượng · Tây Hồ',
    askingPrice: { value: 18_600_000_000, currency: 'VND' },
    status: 'Đang bán',
  },
})

export const PRIMARY_DECLARATION_PAYLOAD = deepFreeze({
  listingId: PRIMARY_LISTING_ID,
  // Người mua's CCCD number: province 001 (Hà Nội), 1 = female born 1900s, year 89, serial.
  buyerRef: '001189005180',
  transactionValue: 18_400_000_000,
  contractNumber: 'HDCN-2026-1111-PT',
  contractDate: '2026-11-11',
  notaryOffice: 'Văn phòng công chứng Thủ Đô',
  documents: {
    transferContract: {
      fileName: 'hop-dong-chuyen-nhuong-cong-chung.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2_480_128,
    },
  },
})

export const TRANSACTION_357_FIXTURE = deepFreeze({
  transactionCode: '357-GD-2026-000812',
  npid: PRIMARY_PROPERTY_ID,
  contractNumber: 'HDCN-2026-1111-PT',
  transactionValue: 18_400_000_000,
  buyerMasked: 'Nguyễn H••• M•••',
  sellerMasked: 'Trần V••• A•••',
  notaryOffice: 'Văn phòng công chứng Thủ Đô',
  sourceUpdatedAt: '2026-11-13T09:05:00+07:00',
})

// Quy trình giải quyết hồ sơ đăng ký biến động (sang tên) tại VPĐKĐĐ, gồm cả bước chuyển
// thông tin sang Cơ quan Thuế. Mỗi lần đồng bộ nhận bước hiện tại của hồ sơ từ hệ thống nguồn.
export const V5_PROCESSING_STEPS = deepFreeze([
  { step: 1, source: 'landRegistry', label: 'Tiếp nhận hồ sơ' },
  { step: 2, source: 'landRegistry', label: 'Lãnh đạo Phòng chuyên môn giao Chuyên viên thụ lý' },
  { step: 3, source: 'landRegistry', label: 'Chuyên viên xử lý hồ sơ' },
  { step: 4, source: 'landRegistry', label: 'Lãnh đạo Phòng chuyên môn phê duyệt' },
  { step: 5, source: 'landRegistry', label: 'Lãnh đạo UBND Phê duyệt' },
  { step: 6, source: 'landRegistry', label: 'Niêm yết công khai kết quả kiểm tra' },
  { step: 7, source: 'landRegistry', label: 'Chuyên viên dự thảo Phiếu chuyển thông tin đến cơ quan thuế' },
  { step: 8, source: 'landRegistry', label: 'Lãnh đạo Phòng chuyên môn Kiểm tra kết quả' },
  { step: 9, source: 'landRegistry', label: 'Lãnh đạo UBND Phê duyệt kết quả giải quyết' },
  { step: 10, source: 'landRegistry', label: 'Văn thư lấy số, vào sổ... - Gửi Phiếu chuyển sang Cơ quan Thuế' },
  { step: 11, source: 'tax', label: 'Cơ quan Thuế Phát hành Thông báo thuế' },
  { step: 12, source: 'tax', label: 'Chờ công dân thực hiện NVTC' },
  { step: 13, source: 'landRegistry', label: 'Chuyên viên Lập tờ trình, in GCN - Trình Lãnh đạo Phòng chuyên môn phê duyệt' },
  { step: 14, source: 'landRegistry', label: 'Lãnh đạo Phòng chuyên môn phê duyệt - Trình Lãnh đạo UBND Ký duyệt' },
  { step: 15, source: 'landRegistry', label: 'Lãnh đạo UBND Phê duyệt kết quả giải quyết TTHC' },
  { step: 16, source: 'landRegistry', label: 'Kết thúc hồ sơ' },
  { step: 17, source: 'landRegistry', label: 'Trả kết quả' },
])

export const V5_EXTERNAL_MILESTONES = deepFreeze([
  {
    sequence: 1,
    step: 1,
    id: 'LAND-EVT-PT-001',
    source: 'landRegistry',
    label: 'Bước 1: Tiếp nhận hồ sơ',
    rawStatus: 'Tiếp nhận hồ sơ',
    normalizedStatus: 'Đã tiếp nhận hồ sơ',
    sourceUpdatedAt: '2026-11-13T10:15:00+07:00',
    receivedAt: '2026-11-13T10:16:00+07:00',
  },
  {
    sequence: 2,
    step: 6,
    id: 'LAND-EVT-PT-002',
    source: 'landRegistry',
    label: 'Bước 6: Niêm yết công khai kết quả kiểm tra',
    rawStatus: 'Niêm yết công khai kết quả kiểm tra',
    normalizedStatus: 'Niêm yết công khai kết quả kiểm tra',
    sourceUpdatedAt: '2026-11-14T09:10:00+07:00',
    receivedAt: '2026-11-14T09:12:00+07:00',
  },
  {
    sequence: 3,
    step: 10,
    id: 'LAND-EVT-PT-003',
    source: 'landRegistry',
    label: 'Bước 10: Gửi Phiếu chuyển sang Cơ quan Thuế',
    rawStatus: 'Văn thư lấy số, vào sổ... - Gửi Phiếu chuyển sang Cơ quan Thuế',
    normalizedStatus: 'Đã gửi Phiếu chuyển sang Cơ quan Thuế',
    sourceUpdatedAt: '2026-11-17T14:20:00+07:00',
    receivedAt: '2026-11-17T14:22:00+07:00',
  },
  {
    sequence: 4,
    step: 12,
    id: 'TAX-EVT-PT-001',
    source: 'tax',
    label: 'Bước 12: Chờ công dân thực hiện NVTC',
    rawStatus: 'Cơ quan Thuế đã phát hành Thông báo thuế; chờ công dân thực hiện NVTC',
    normalizedStatus: 'Cần thực hiện nghĩa vụ tài chính',
    sourceUpdatedAt: '2026-11-18T08:45:00+07:00',
    receivedAt: '2026-11-18T08:47:00+07:00',
  },
  {
    sequence: 5,
    step: 13,
    id: 'LAND-EVT-PT-004',
    source: 'landRegistry',
    label: 'Bước 13: Lập tờ trình, in GCN',
    rawStatus: 'Chuyên viên Lập tờ trình, in GCN - Trình Lãnh đạo Phòng chuyên môn phê duyệt',
    normalizedStatus: 'Đã hoàn thành nghĩa vụ tài chính',
    sourceUpdatedAt: '2026-11-20T11:30:00+07:00',
    receivedAt: '2026-11-20T11:32:00+07:00',
  },
  {
    sequence: 6,
    step: 17,
    id: 'LAND-EVT-PT-005',
    source: 'landRegistry',
    label: 'Bước 17: Trả kết quả',
    rawStatus: 'Trả kết quả',
    normalizedStatus: 'Đã hoàn thành',
    sourceUpdatedAt: '2026-11-27T15:00:00+07:00',
    receivedAt: '2026-11-27T15:02:00+07:00',
  },
])
