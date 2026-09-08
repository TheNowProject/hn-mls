export const PROPERTY_FIXTURE = Object.freeze({
  address: '1842 Copper Finch Court',
  city: 'Arlington',
  state: 'TX',
  zip: '76005',
  county: 'Tarrant',
  parcelId: '42063179',
  subdivision: 'Viridian Village',
  beds: 4,
  baths: 3,
  sqft: '2,486',
  yearBuilt: 2021,
})

export const LISTING_FIXTURE = Object.freeze({
  mlsId: '20841763',
  price: '$485,000',
  agreementDate: '08/27/2026',
  listDate: '08/29/2026',
  expirationDate: '02/28/2027',
})

function freezeHistoryRecords(records) {
  return Object.freeze(records.map((record) => Object.freeze({
    ...record,
    ...(record.events
      ? { events: Object.freeze(record.events.map((event) => Object.freeze(event))) }
      : {}),
    ...(record.borrowerNames
      ? { borrowerNames: Object.freeze([...record.borrowerNames]) }
      : {}),
  })))
}

export const LISTING_HISTORY_FIXTURES = freezeHistoryRecords([
  {
    mlsId: LISTING_FIXTURE.mlsId,
    status: 'Active',
    listDate: LISTING_FIXTURE.listDate,
    listPrice: LISTING_FIXTURE.price,
    closeDate: null,
    closePrice: null,
    daysOnMarket: 10,
    agent: 'Avery Morgan',
    events: [
      { date: '08/29/2026', field: 'MlsStatus', previousValue: 'Incoming', newValue: 'ACT', dom: 0 },
      { date: '08/29/2026', field: 'ListPrice', previousValue: '—', newValue: '$485,000', dom: 0 },
    ],
  },
  {
    mlsId: '20511842',
    status: 'Closed',
    listDate: '02/16/2023',
    listPrice: '$459,000',
    closeDate: '04/18/2023',
    closePrice: '$452,000',
    daysOnMarket: 31,
    agent: 'Morgan Patel',
    events: [
      { date: '04/18/2023', field: 'MlsStatus', previousValue: 'PND', newValue: 'SLD ($452,000)', dom: 31 },
      { date: '03/10/2023', field: 'ListPrice', previousValue: '$459,000', newValue: '$455,000', dom: 22 },
      { date: '02/16/2023', field: 'MlsStatus', previousValue: 'Incoming', newValue: 'ACT', dom: 0 },
    ],
  },
  {
    mlsId: '20177605',
    status: 'Expired',
    listDate: '05/09/2022',
    listPrice: '$465,000',
    closeDate: null,
    closePrice: null,
    daysOnMarket: 126,
    agent: 'Taylor Brooks',
    events: [
      { date: '09/12/2022', field: 'MlsStatus', previousValue: 'ACT', newValue: 'EXP', dom: 126 },
      { date: '05/09/2022', field: 'MlsStatus', previousValue: 'Incoming', newValue: 'ACT', dom: 0 },
    ],
  },
  {
    mlsId: '19603441',
    status: 'Closed',
    listDate: '03/04/2021',
    listPrice: '$405,000',
    closeDate: '06/21/2021',
    closePrice: '$398,500',
    daysOnMarket: 22,
    agent: 'Riley Chen',
    events: [
      { date: '06/21/2021', field: 'MlsStatus', previousValue: 'PND', newValue: 'SLD ($398,500)', dom: 22 },
      { date: '03/04/2021', field: 'MlsStatus', previousValue: 'Incoming', newValue: 'ACT', dom: 0 },
    ],
  },
])

export const SALE_HISTORY_FIXTURES = freezeHistoryRecords([
  {
    recordingDate: '04/18/2023',
    nominal: false,
    buyerNames: 'Jordan Ellis',
    sellerNames: 'Blue Haven Homes LLC',
    documentNumber: 'D230418742',
    documentType: 'Special Warranty Deed',
  },
  {
    recordingDate: '06/21/2021',
    nominal: false,
    buyerNames: 'Blue Haven Homes LLC',
    sellerNames: 'Heritage Residential LLC',
    documentNumber: 'D210621305',
    documentType: 'Warranty Deed',
  },
  {
    recordingDate: '11/02/2018',
    nominal: true,
    buyerNames: 'Heritage Residential LLC',
    sellerNames: 'Cedar Mesa Holdings LLC',
    documentNumber: 'D181102184',
    documentType: 'Contract of Sale',
  },
])

export const MORTGAGE_HISTORY_FIXTURES = freezeHistoryRecords([
  {
    date: '09/08/2024',
    amount: '$344,000',
    lender: 'Trinity Home Lending',
    code: 'REFI',
    relatedSaleRecordingDate: null,
  },
  {
    date: '04/18/2023',
    amount: '$361,600',
    lender: 'Lone Star Community Bank',
    code: 'RESALE',
    relatedSaleRecordingDate: '04/18/2023',
  },
  {
    date: '06/21/2021',
    amount: '$318,800',
    lender: 'Prairie State Mortgage',
    code: 'RESALE',
    relatedSaleRecordingDate: '06/21/2021',
  },
])

export const FORECLOSURE_HISTORY_FIXTURES = freezeHistoryRecords([
  {
    recordType: 'Appointment of Substitute Trustee',
    status: 'Closed',
    filingDate: '01/12/2020',
    recordingDate: '01/16/2020',
    documentNumber: 'D200116092',
    originalDocumentNumber: 'D181102185',
    borrowerNames: ['Casey Rowan', 'Devon Rowan'],
    trusteeName: 'Alexis Monroe',
    lenderName: 'Mesa County Savings',
    mortgageAmount: '$192,000',
    resolutionDate: '03/02/2020',
    resolution: 'Notice withdrawn and record closed',
  },
])

export const AGENT_FIXTURE = Object.freeze({
  name: 'Avery Morgan',
  initials: 'AM',
  email: 'avery.morgan@example.com',
  brokerage: 'Northstar Realty',
})

export const SELLER_FIXTURE = Object.freeze({
  name: 'Jordan Ellis',
  email: 'jordan.ellis@example.com',
})

export const CMA_FIXTURE = Object.freeze({
  suggestedRange: '$470K–$505K',
  averagePrice: '$488,625',
  averagePricePerSqft: '$197',
})

export const COMPARABLE_FIXTURES = Object.freeze([
  Object.freeze({
    imagePath: '/assets/demos/mls-us/comp-01.webp',
    mlsId: '20809214',
    address: '1913 Canyon Robin Lane',
    subdivision: 'Canyon Creek',
    status: 'Closed',
    price: '$478,000',
    beds: 4,
    baths: 3,
    sqft: '2,440',
    yearBuilt: 2022,
    tone: 'sold',
  }),
  Object.freeze({
    imagePath: '/assets/demos/mls-us/comp-02.webp',
    mlsId: '20813642',
    address: '4205 Prairie Finch Road',
    subdivision: 'Prairie Oaks',
    status: 'Active',
    price: '$512,000',
    beds: 4,
    baths: 3,
    sqft: '2,568',
    yearBuilt: 2023,
    tone: 'active',
  }),
  Object.freeze({
    imagePath: '/assets/demos/mls-us/comp-03.webp',
    mlsId: '20788195',
    address: '1740 Cedar Waxwing Way',
    subdivision: 'Avian Park',
    status: 'Closed',
    price: '$469,500',
    beds: 4,
    baths: 3,
    sqft: '2,388',
    yearBuilt: 2021,
    tone: 'sold',
  }),
  Object.freeze({
    imagePath: '/assets/demos/mls-us/comp-04.webp',
    mlsId: '20792408',
    address: '2108 Meadowlark Drive',
    subdivision: 'Meadow Park',
    status: 'Closed',
    price: '$495,000',
    beds: 4,
    baths: 3,
    sqft: '2,521',
    yearBuilt: 2022,
    tone: 'sold',
  }),
])

export function formatPropertyLocation(property = PROPERTY_FIXTURE) {
  return `${property.city}, ${property.state} ${property.zip}`
}
