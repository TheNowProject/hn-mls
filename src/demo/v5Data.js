// @ts-check

export const V5_SCHEMA_VERSION = 10
export const V5_SCHEMA = 'vmls-phu-thuong-listing-publication-transaction-v10'
export const V5_STORAGE_KEY = 'vmls:phu-thuong:2026-08:v8'
// Selling-right requests for REGISTRABLE_PROPERTIES; kept beside the journey state, cleared with it.
export const EXTRA_REGISTRATIONS_STORAGE_KEY = 'hnre:extra-registrations:2026-12:v1'
export const EXTRA_CASES_STORAGE_KEY = 'hnre:property-cases:2026-12:v1'
export const V5_PRIMARY_CASE_ID = 'phu-thuong-title-transfer'
export const PRIMARY_PROPERTY_ID = 'NPID-HN-10421'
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
      sourceVersion: '2026.08.19-03',
      retrievedAt: '2026-08-20T08:30:00+07:00',
    },
  },
  {
    id: 'PLID-HN-00209',
    propertyId: 'NPID-HN-10422',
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
      sourceVersion: '2026.08.18-01',
      retrievedAt: '2026-08-20T08:30:00+07:00',
    },
  },
  {
    id: 'PLID-HN-00210',
    propertyId: 'NPID-HN-10423',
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
      sourceVersion: '2026.08.17-02',
      retrievedAt: '2026-08-20T08:30:00+07:00',
    },
  },
  {
    id: 'PLID-HN-00211',
    propertyId: 'NPID-HN-10424',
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
      sourceVersion: '2026.08.16-04',
      retrievedAt: '2026-08-20T08:30:00+07:00',
    },
  },
  {
    id: 'PLID-HN-00212',
    propertyId: 'NPID-HN-10425',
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
      sourceVersion: '2026.08.15-01',
      retrievedAt: '2026-08-20T08:30:00+07:00',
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
  ['NPID-HN-10501', 'Nhà phố Quảng An · Tây Hồ', 'Nhà ở riêng lẻ', 'Quảng An', 'Tây Hồ', 65],
  ['NPID-HN-10502', 'Căn hộ Xuân La · Tây Hồ', 'Căn hộ chung cư', 'Xuân La', 'Tây Hồ', 88],
  ['NPID-HN-10503', 'Nhà phố Nhật Tân · Tây Hồ', 'Nhà ở riêng lẻ', 'Nhật Tân', 'Tây Hồ', 54],
  ['NPID-HN-10504', 'Căn hộ Dịch Vọng · Cầu Giấy', 'Căn hộ chung cư', 'Dịch Vọng', 'Cầu Giấy', 102],
  ['NPID-HN-10505', 'Nhà phố Nghĩa Đô · Cầu Giấy', 'Nhà ở riêng lẻ', 'Nghĩa Đô', 'Cầu Giấy', 47],
  ['NPID-HN-10506', 'Căn hộ Trung Hòa · Cầu Giấy', 'Căn hộ chung cư', 'Trung Hòa', 'Cầu Giấy', 76],
  ['NPID-HN-10507', 'Nhà phố Kim Mã · Ba Đình', 'Nhà ở riêng lẻ', 'Kim Mã', 'Ba Đình', 41],
  ['NPID-HN-10508', 'Căn hộ Mỹ Đình 2 · Nam Từ Liêm', 'Căn hộ chung cư', 'Mỹ Đình 2', 'Nam Từ Liêm', 92],
  ['NPID-HN-10509', 'Nhà vườn Phú Thượng · Tây Hồ', 'Nhà ở riêng lẻ', 'Phú Thượng', 'Tây Hồ', 60],
  ['NPID-HN-10510', 'Căn hộ Việt Hưng · Long Biên', 'Căn hộ chung cư', 'Việt Hưng', 'Long Biên', 71],
  ['NPID-HN-10511', 'Nhà phố Bồ Đề · Long Biên', 'Nhà ở riêng lẻ', 'Bồ Đề', 'Long Biên', 58],
  ['NPID-HN-10512', 'Căn hộ Văn Quán · Hà Đông', 'Căn hộ chung cư', 'Văn Quán', 'Hà Đông', 84],
  ['NPID-HN-10513', 'Nhà phố Mộ Lao · Hà Đông', 'Nhà ở riêng lẻ', 'Mộ Lao', 'Hà Đông', 63],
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
    id: 'NPID-HN-10601',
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
    id: 'NPID-HN-10602',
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
    id: 'NPID-HN-10603',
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
    id: 'NPID-HN-09876',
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
    certificateId: 'CCHN-MG-HN-0208',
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
        '2026-08-18T09:10:00+07:00',
        '2026-08-18T09:12:00+07:00',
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
        '2026-08-18T09:14:00+07:00',
        '2026-08-18T09:16:00+07:00',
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
        '2026-08-18T09:24:00+07:00',
        '2026-08-18T09:26:00+07:00',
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
        asOf: '2026-08-20',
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
          occurredOn: '2026-08-20',
          label: 'Gốc đã thanh toán lũy kế',
          amount: vnd(340_000_000),
        },
      ],
      source: sampleSource(
        'HN-LOAN-2024-002',
        '2026-08-20T08:00:00+07:00',
        '2026-08-20T08:02:00+07:00',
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
  startsOn: '2026-08-11',
  expiresOn: '2026-09-10',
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

// Listing platforms a Môi giới can post a Tin bán to, in display order. HouseNow is always
// included: the transaction declaration is matched against the Tin bán's HouseNow record.
// Other platforms get a listing code from their prefix and the PLID's number.
export const LISTING_PLATFORMS = deepFreeze([
  { id: 'housenow', label: 'HouseNow', required: true },
  { id: 'batdongsan', label: 'Batdongsan.com.vn', codePrefix: 'BDS-', listingUrl: 'https://batdongsan.com.vn/tin-dang/' },
  { id: 'nhatot', label: 'Nhà Tốt', codePrefix: 'NT-', listingUrl: 'https://www.nhatot.com/tin-dang/' },
  { id: 'alonhadat', label: 'Alonhadat', codePrefix: 'AND-', listingUrl: 'https://alonhadat.com.vn/tin-dang/' },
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
  id: 'HNSNAP-PLID-HN-00208-20260820',
  listingId: PRIMARY_LISTING_ID,
  propertyId: PRIMARY_PROPERTY_ID,
  externalListingId: 'HN-LST-78421',
  source: 'HouseNow',
  sourceVersion: '2026.08.19-03',
  sourceUpdatedAt: '2026-08-19T17:45:00+07:00',
  retrievedAt: '2026-08-20T08:30:00+07:00',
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
  contractNumber: 'HDCN-2026-0819-PT',
  contractDate: '2026-08-19',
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
  contractNumber: 'HDCN-2026-0819-PT',
  transactionValue: 18_400_000_000,
  buyerMasked: 'Nguyễn H••• M•••',
  sellerMasked: 'Trần V••• A•••',
  notaryOffice: 'Văn phòng công chứng Thủ Đô',
  sourceUpdatedAt: '2026-08-21T09:05:00+07:00',
})

export const V5_EXTERNAL_MILESTONES = deepFreeze([
  {
    sequence: 1,
    id: 'TAX-EVT-PT-001',
    source: 'tax',
    label: 'Thuế đã tiếp nhận hồ sơ',
    rawStatus: 'Đã tiếp nhận hồ sơ xác định nghĩa vụ tài chính',
    normalizedStatus: 'Chờ thông báo nghĩa vụ tài chính',
    sourceUpdatedAt: '2026-08-21T10:15:00+07:00',
    receivedAt: '2026-08-21T10:16:00+07:00',
  },
  {
    sequence: 2,
    id: 'TAX-EVT-PT-002',
    source: 'tax',
    label: 'Cần thực hiện nghĩa vụ tài chính',
    rawStatus: 'Đã phát hành thông báo nghĩa vụ tài chính',
    normalizedStatus: 'Cần thực hiện nghĩa vụ tài chính',
    sourceUpdatedAt: '2026-08-22T09:10:00+07:00',
    receivedAt: '2026-08-22T09:12:00+07:00',
  },
  {
    sequence: 3,
    id: 'TAX-EVT-PT-003',
    source: 'tax',
    label: 'Đã hoàn thành nghĩa vụ tài chính',
    rawStatus: 'Đã hoàn thành các nghĩa vụ tài chính',
    normalizedStatus: 'Đã hoàn thành nghĩa vụ tài chính',
    sourceUpdatedAt: '2026-08-25T14:20:00+07:00',
    receivedAt: '2026-08-25T14:22:00+07:00',
  },
  {
    sequence: 4,
    id: 'LAND-EVT-PT-001',
    source: 'landRegistry',
    label: 'VPĐKĐĐ đã tiếp nhận hồ sơ',
    rawStatus: 'Đã tiếp nhận hồ sơ TTHC đăng ký sang tên',
    normalizedStatus: 'Đã tiếp nhận',
    sourceUpdatedAt: '2026-08-26T08:45:00+07:00',
    receivedAt: '2026-08-26T08:47:00+07:00',
  },
  {
    sequence: 5,
    id: 'LAND-EVT-PT-002',
    source: 'landRegistry',
    label: 'VPĐKĐĐ đang xử lý TTHC',
    rawStatus: 'Đang xử lý TTHC đăng ký biến động',
    normalizedStatus: 'Đang xử lý TTHC',
    sourceUpdatedAt: '2026-08-28T11:30:00+07:00',
    receivedAt: '2026-08-28T11:32:00+07:00',
  },
  {
    sequence: 6,
    id: 'LAND-EVT-PT-003',
    source: 'landRegistry',
    label: 'Đã hoàn thành sang tên',
    rawStatus: 'Đã hoàn thành xử lý và có kết quả trả',
    normalizedStatus: 'Đã hoàn thành',
    sourceUpdatedAt: '2026-09-04T15:00:00+07:00',
    receivedAt: '2026-09-04T15:02:00+07:00',
  },
])
