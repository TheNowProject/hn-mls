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
