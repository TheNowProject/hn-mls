import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import DemoLoginDialog from './components/DemoLoginDialog.jsx'
import CmaWorkspace from './components/cma/CmaWorkspace.jsx'
import CmaPublicView from './components/cma/CmaPublicView.jsx'
import LandingPage from './components/LandingPage.jsx'
import V5Workspace from './components/V5Workspace.jsx'
import { OwnerDeclarationPage, SignalSimulator } from './components/OwnerDeclaration.jsx'
import PersonalDashboard from './components/dashboard/PersonalDashboard.jsx'
import { DASHBOARD_HASH, DASHBOARD_ROLES } from './components/dashboard/dashboardFormat.js'
import VNeIDSessionControl from './components/VNeIDSession.jsx'
import HouseNowPosting from './components/housenow/HouseNowPosting.jsx'
import HouseNowDetail from './components/housenow/HouseNowDetail.jsx'
import { HouseNowMyListings } from './components/housenow/HouseNowShell.jsx'
import {
  BROKER_DIRECTORY,
  PRIMARY_LISTING_ID,
  PUBLIC_LISTINGS,
  V5_ROLES,
  V5_STORAGE_KEY,
  EXTRA_CASES_STORAGE_KEY,
  EXTRA_REGISTRATIONS_STORAGE_KEY,
} from './demo/v5Data.js'
import { OWNER_DECLARED_CASES, PRIMARY_CASE, V5_CASES } from './demo/v5Cases.js'
import { V5_ACTIONS, caseForId, journeyForCase } from './demo/v5Journey.js'
import { clearHouseNowPostings, loadHouseNowPostings } from './demo/houseNowPostings.js'
import { clearListingMedia } from './components/housenow/houseNowMedia.js'
import {
  AUTH_SESSION_STORAGE_KEY,
  authenticateDemoAccount,
  restoreAuthSession,
  serializeAuthSession,
} from './demo/demoAccounts.js'
import {
  VNEID_SESSION_ACTIONS,
  VNEID_SESSION_STORAGE_KEY,
  restoreVneidSession,
  serializeVneidSession,
  vneidSessionReducer,
} from './demo/vneidSession.js'
import { findArticle } from './demo/publicArticles.js'
import {
  DECLARATION_STATUS,
  OWNER_DECLARATION_ACTIONS,
  OWNER_DECLARATION_STORAGE_KEY,
  declarationNotifications,
  ownerDeclarationReducer,
  restoreOwnerDeclarationState,
  serializeOwnerDeclarationState,
  signalById,
} from './demo/ownerDeclaration.js'

const LEGACY_DEMO_KEYS = Object.freeze([
  'vmls:operations:2026-08:v4',
  'vmls:represented-market:2026-08:v2',
  'vmls:phu-thuong:2026-08:v5',
  'vmls:phu-thuong:2026-08:v6',
  'vmls:phu-thuong:2026-08:v7',
  EXTRA_REGISTRATIONS_STORAGE_KEY,
])

const ROLE_IDS = new Set(V5_ROLES.map(({ id }) => id))
const LOGIN_HASH = '#/dang-nhap'
const LISTINGS_HASH = '#/tin-ban'
const PORTAL_HASH = '#/ung-dung'
const LOGIN_DELAY_MS = 450

function workspaceHash(roleId) {
  return `#/vai-tro/${roleId}/bat-dong-san`
}

// “Ứng dụng của tôi”: the personal dashboard for Người mua and Người bán, the application portal for
// every other role. `#/` is the public landing page for everyone.
function homeHash(roleId) {
  return DASHBOARD_ROLES.includes(roleId) ? DASHBOARD_HASH : PORTAL_HASH
}

// Workspace screens; `cong-viec` is the former name of the property list and still resolves to it.
// `dang-tin` (Người bán, Người mua) posts a Tin bán; `dang-ky` (Môi giới) registers one by NPID.
const WORKSPACE_SECTIONS = Object.freeze({
  'bat-dong-san': 'list',
  'cong-viec': 'list',
  'thong-bao': 'notifications',
  'dang-tin': 'post',
  'dang-ky': 'register-npid',
  'tin-hieu-nguon': 'signals',
})
const SECTION_ROLES = Object.freeze({ post: ['seller', 'buyer'], 'register-npid': ['agent'], signals: ['vmls'] })

function subscribeToHash(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function getHash() {
  return window.location.hash || '#/'
}

// Where a sign-in continues: a role-neutral workspace token, or an in-app hash.
const RETURN_WORKSPACE = 'khong-gian-lam-viec'
const RETURN_NOTIFICATIONS = 'thong-bao'

function loginHash(returnTo) {
  return returnTo ? `${LOGIN_HASH}?tiep=${encodeURIComponent(returnTo)}` : LOGIN_HASH
}

function resolveReturn(returnTo, roleId) {
  if (returnTo === RETURN_WORKSPACE) return DASHBOARD_ROLES.includes(roleId) ? DASHBOARD_HASH : workspaceHash(roleId)
  if (returnTo === RETURN_NOTIFICATIONS) return `#/vai-tro/${roleId}/thong-bao`
  if (typeof returnTo === 'string' && returnTo.startsWith('#/') && !returnTo.startsWith(LOGIN_HASH)) return returnTo
  return homeHash(roleId)
}

function parseRoute(rawHash) {
  if (rawHash === DASHBOARD_HASH || rawHash?.startsWith(`${DASHBOARD_HASH}/`) || rawHash?.startsWith(`${DASHBOARD_HASH}?`)) {
    return { page: 'dashboard', path: rawHash.slice(DASHBOARD_HASH.length).replace(/^\//, ''), valid: true }
  }
  const [hash, queryString = ''] = (rawHash ?? '').split('?')
  const query = Object.fromEntries(new URLSearchParams(queryString))
  if (!hash || hash === '#' || hash === '#/') return { page: 'landing', section: query.muc ?? null, valid: true }
  if (hash === LOGIN_HASH) return { page: 'login', returnTo: query.tiep ?? null, valid: true }
  if (hash === LISTINGS_HASH) return { page: 'listings', query, valid: true }
  if (hash === PORTAL_HASH) return { page: 'portal', valid: true }
  if (hash === '#/kien-thuc') return { page: 'articles', valid: true }
  const articleMatch = hash.match(/^#\/kien-thuc\/([a-z0-9-]+)$/)
  if (articleMatch) return findArticle(articleMatch[1]) ? { page: 'article', articleId: articleMatch[1], valid: true } : { page: 'landing', valid: false }
  if (queryString) return { page: 'landing', valid: false }
  const cmaPublicMatch = hash.match(/^#\/cma\/(live|pdf)\/([A-Z0-9-]+)\/v(\d+)$/)
  if (cmaPublicMatch) return { page: 'cma-public', kind: cmaPublicMatch[1], reportId: cmaPublicMatch[2], version: Number(cmaPublicMatch[3]), valid: true }
  const cmaMatch = hash.match(/^#\/vai-tro\/(agent)\/cma(?:\/([A-Za-z0-9-]+))?(?:\/([a-z-]+))?$/)
  if (cmaMatch) return { page: 'workspace', section: 'cma', roleId: cmaMatch[1], reportId: cmaMatch[2] ?? null, stepId: cmaMatch[3] ?? null, valid: true }
  const workMatch = hash.match(/^#\/vai-tro\/([^/]+)\/([a-z-]+)$/)
  if (workMatch && ROLE_IDS.has(workMatch[1]) && WORKSPACE_SECTIONS[workMatch[2]]
    && (SECTION_ROLES[WORKSPACE_SECTIONS[workMatch[2]]] ?? [workMatch[1]]).includes(workMatch[1])) {
    return { page: 'workspace', section: WORKSPACE_SECTIONS[workMatch[2]], roleId: workMatch[1], valid: true }
  }
  const registerMatch = hash.match(/^#\/vai-tro\/([^/]+)\/dang-ky\/([^/]+)$/)
  if (registerMatch && ROLE_IDS.has(registerMatch[1])) {
    return { page: 'register', roleId: registerMatch[1], propertyId: registerMatch[2], valid: true }
  }
  // HouseNow (the listing platform): the Môi giới's listings, Đăng tin, and a public tin đăng.
  if (hash === '#/housenow') return { page: 'housenow', view: 'mine', valid: true }
  if (hash === '#/housenow/dang-tin') return { page: 'housenow', view: 'post', valid: true }
  const houseNowListingMatch = hash.match(/^#\/housenow\/tin\/(HN-LST-\d{5})$/)
  if (houseNowListingMatch) return { page: 'housenow', view: 'detail', listingId: houseNowListingMatch[1], valid: true }
  const declarationMatch = hash.match(/^#\/vai-tro\/(seller)\/khai-bao\/([A-Z0-9-]+)$/)
  if (declarationMatch && signalById(declarationMatch[2])) {
    return { page: 'workspace', section: 'declaration', roleId: declarationMatch[1], signalId: declarationMatch[2], valid: true }
  }
  const dossierMatch = hash.match(/^#\/vai-tro\/([^/]+)\/ho-so\/([^/]+)$/)
  if (dossierMatch && ROLE_IDS.has(dossierMatch[1])) {
    return {
      page: 'ho-so',
      section: 'dossier',
      roleId: dossierMatch[1],
      dossierId: dossierMatch[2],
      valid: true,
    }
  }
  return { page: 'landing', valid: false }
}

function navigate(hash) {
  if (window.location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    return
  }
  window.location.hash = hash
}

function freshStates() {
  return Object.fromEntries(V5_CASES.map(({ caseId }) => [caseId, journeyForCase(caseId).createV5InitialState()]))
}

// The journey action that turns a seller's submitted declaration into its case's Tin bán and PTID.
function ownerDeclarationAction(signalId, declaration) {
  return {
    type: 'RECORD_OWNER_DECLARATION',
    actor: 'seller',
    payload: {
      signalId,
      declaredAt: declaration.submittedAt,
      transactionDate: declaration.transactionDate,
      transactionValue: declaration.transactionValue,
      buyerName: declaration.buyerName,
      broker: declaration.broker
        ? { memberId: declaration.broker.memberId, name: declaration.broker.name, brokerage: declaration.broker.brokerage }
        : null,
    },
  }
}

// Each owner-declared case follows its invitation: declared invitations have their transaction,
// every other invitation leaves the case unborn.
function alignOwnerCases(states, declarations) {
  const aligned = { ...states }
  for (const { caseId, ownerDeclared } of OWNER_DECLARED_CASES) {
    const journey = journeyForCase(caseId)
    const record = declarations.signals[ownerDeclared.signalId]
    const declared = record?.status === DECLARATION_STATUS.declared
    if (!declared) {
      if (aligned[caseId].actionLog.length) aligned[caseId] = journey.createV5InitialState()
    } else if (!aligned[caseId].records.ownerDeclaration) {
      aligned[caseId] = journey.v5Reducer(journey.createV5InitialState(), ownerDeclarationAction(ownerDeclared.signalId, record.declaration))
    }
  }
  return aligned
}

// The primary case keeps its original storage key; every other case is stored by case ID.
function initialStates(declarations) {
  const states = freshStates()
  try {
    const primary = PRIMARY_CASE.caseId
    states[primary] = journeyForCase(primary).restoreV5State(window.localStorage.getItem(V5_STORAGE_KEY))
    const stored = JSON.parse(window.localStorage.getItem(EXTRA_CASES_STORAGE_KEY) ?? '{}')
    for (const { caseId } of V5_CASES) {
      if (caseId !== primary && typeof stored?.[caseId] === 'string') {
        states[caseId] = journeyForCase(caseId).restoreV5State(stored[caseId])
      }
    }
  } catch {
    // Unreadable storage starts every case fresh.
  }
  return alignOwnerCases(states, declarations)
}

function initialDeclarations() {
  try {
    return restoreOwnerDeclarationState(window.localStorage.getItem(OWNER_DECLARATION_STORAGE_KEY))
  } catch {
    return restoreOwnerDeclarationState(null)
  }
}

function initialAccount() {
  try {
    return restoreAuthSession(window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY))
  } catch {
    return null
  }
}

function initialVneidSession() {
  try {
    return restoreVneidSession(window.localStorage.getItem(VNEID_SESSION_STORAGE_KEY))
  } catch {
    return restoreVneidSession(null)
  }
}

function displayMoney(value) {
  const amount = typeof value === 'number' ? value : value?.value
  if (!Number.isFinite(amount)) return null
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

function displayTimestamp(value) {
  if (!value) return 'Dữ liệu HNRE Hà Nội'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(parsed)
}

function normalizeLandingListing(record) {
  const provenance = record.provenance ?? {}
  const area = record.area ?? record.areas?.[0]
  const price = typeof record.askingPrice === 'number' ? record.askingPrice : record.askingPrice?.value
  const updatedAtIso = provenance.sourceUpdatedAt ?? provenance.retrievedAt ?? provenance.updatedAt ?? null
  return {
    id: record.id,
    listingId: record.id,
    propertyId: record.propertyId,
    title: record.title,
    propertyType: record.propertyType,
    status: record.status,
    ward: typeof record.location === 'string' ? null : record.location?.ward ?? null,
    district: typeof record.location === 'string' ? null : record.location?.district ?? null,
    askingPriceValue: Number.isFinite(price) ? price : null,
    bedrooms: Number.isFinite(record.bedrooms) ? record.bedrooms : null,
    updatedAtIso,
    location: typeof record.location === 'string'
      ? record.location
      : [record.location?.ward, 'Hà Nội'].filter(Boolean).join(', '),
    askingPriceDisplay: record.askingPrice?.displayValue ?? displayMoney(record.askingPrice),
    areaLabel: area?.displayValue ?? (area?.value ? `${area.value} ${area.unit ?? 'm²'}` : null),
    source: {
      name: provenance.sourceName ?? provenance.source ?? 'HouseNow',
      recordId: provenance.sourceRecordId ?? provenance.sourceKey ?? provenance.recordId ?? record.id,
      version: provenance.version ?? provenance.sourceVersion ?? 'snapshot-v1',
      updatedAt: displayTimestamp(updatedAtIso),
    },
    isPrimary: record.id === PRIMARY_LISTING_ID,
  }
}

export default function App() {
  const hash = useSyncExternalStore(subscribeToHash, getHash, () => '#/')
  const route = parseRoute(hash)
  const [declarations, setDeclarations] = useState(initialDeclarations)
  const [states, setStates] = useState(() => initialStates(declarations))
  const declarationsRef = useRef(declarations)
  const [vneidSession, setVneidSession] = useState(initialVneidSession)
  const [account, setAccount] = useState(initialAccount)
  const statesRef = useRef(states)
  const [announcement, setAnnouncement] = useState('')
  const [notice, setNotice] = useState('')
  // Each property runs its own case. A dossier opens by its PTID once the transaction exists,
  // or by the property's NPID before that; registration opens by NPID.
  const routeCase = route.page === 'ho-so' ? caseForId(route.dossierId)
    : route.page === 'register' ? (caseForId(route.propertyId)?.houseNowOrigin ? null : caseForId(route.propertyId))
      : null
  const routeState = routeCase ? states[routeCase.caseId] : null
  const validDossierRoute = route.page !== 'ho-so'
    || (routeCase && (route.dossierId === routeState.records.property.id
      || (Boolean(routeState.records.transaction.id) && route.dossierId === routeState.records.transaction.id)))
  const hasProgress = V5_CASES.some(({ caseId }) => states[caseId].actionLog.length > 0)
  // The case behind the workspace: the routed one, else the last dossier opened (so Báo cáo NCTT
  // started from a dossier drafts for that property), else the primary case.
  const [lastCaseId, setLastCaseId] = useState(PRIMARY_CASE.caseId)
  if (routeCase && route.page === 'ho-so' && validDossierRoute && routeCase.caseId !== lastCaseId) setLastCaseId(routeCase.caseId)
  const selectedCase = routeCase ?? V5_CASES.find(({ caseId }) => caseId === lastCaseId)
  const selectedJourney = journeyForCase(selectedCase.caseId)
  const state = states[selectedCase.caseId]

  useEffect(() => {
    statesRef.current = states
  }, [states])

  useEffect(() => {
    declarationsRef.current = declarations
  }, [declarations])

  useEffect(() => {
    if (route.valid && validDossierRoute) return
    const timeout = window.setTimeout(() => {
      if (hasProgress) {
        const fresh = alignOwnerCases(freshStates(), declarationsRef.current)
        statesRef.current = fresh
        setStates(fresh)
        setAnnouncement('Đường dẫn không hợp lệ; đã đặt lại dữ liệu ban đầu.')
      }
      navigate('#/')
    }, 0)
    return () => window.clearTimeout(timeout)
  }, [route.valid, hasProgress, validDossierRoute])

  // Session guard: workspaces need a signed-in account, and only the account's own role.
  // Redirects never touch business state, so a journey continues across sign-ins.
  const guardRedirect = !route.valid ? null
    : (route.roleId || route.page === 'dashboard') && !account ? loginHash(hash)
      : route.page === 'dashboard' && !DASHBOARD_ROLES.includes(account.roleId) ? PORTAL_HASH
        : route.page === 'portal' && account && DASHBOARD_ROLES.includes(account.roleId) ? DASHBOARD_HASH
        : route.roleId && route.roleId !== account.roleId ? workspaceHash(account.roleId)
          : route.page === 'register' && (account.roleId !== 'agent' || !routeCase) ? workspaceHash(account.roleId)
            : route.page === 'ho-so' && routeCase && !journeyForCase(routeCase.caseId).projectV5StateForRole(routeState, account.roleId) ? workspaceHash(account.roleId)
            : route.section === 'declaration' && (signalById(route.signalId).sellerUsername !== account.username || !declarations.signals[route.signalId]) ? `#/vai-tro/${account.roleId}/thong-bao`
            : route.page === 'login' && account ? resolveReturn(route.returnTo, account.roleId)
              : null

  useEffect(() => {
    if (!guardRedirect) return undefined
    const timeout = window.setTimeout(() => {
      if (guardRedirect.startsWith(LOGIN_HASH)) {
        setNotice(route.page === 'dashboard' ? 'Đăng nhập để mở Ứng dụng của tôi.' : 'Đăng nhập để mở không gian làm việc.')
      } else if (route.page === 'dashboard') {
        setNotice('Trang này dành cho tài khoản Người mua và Người bán.')
      } else if (route.page === 'portal') {
        // Người mua and Người bán have their own “Ứng dụng của tôi”; no notice needed.
      } else if (route.roleId && route.roleId === account?.roleId) {
        setNotice('Không tìm thấy Bất động sản để đăng ký quyền bán.')
      } else if (route.roleId) {
        setNotice('Tài khoản đang đăng nhập không có quyền mở không gian làm việc của vai trò khác.')
      }
      navigate(guardRedirect)
    }, 0)
    return () => window.clearTimeout(timeout)
  }, [account?.roleId, guardRedirect, hash, route.page, route.roleId])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(''), 5000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  useEffect(() => {
    try {
      if (account) window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, serializeAuthSession(account))
      else window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
    } catch {
      // The runtime stays usable in privacy modes that deny localStorage writes.
    }
  }, [account])

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (!route.roleId) {
        const section = route.section ? document.getElementById(`muc-${route.section}`) : null
        if (section) section.scrollIntoView({ block: 'start', behavior: 'auto' })
        else window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
        return
      }
      // Every workspace screen, the dossier included, opens at the top so its heading and actions show first.
      document.getElementById(route.page === 'ho-so' ? 'dossier' : 'workspace-main')?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [hash, route.page, route.roleId, route.section])

  useEffect(() => {
    try {
      const primary = PRIMARY_CASE.caseId
      window.localStorage.setItem(V5_STORAGE_KEY, journeyForCase(primary).serializeV5State(states[primary]))
      window.localStorage.setItem(EXTRA_CASES_STORAGE_KEY, JSON.stringify(Object.fromEntries(V5_CASES
        .filter(({ caseId }) => caseId !== primary && states[caseId].actionLog.length > 0)
        .map(({ caseId }) => [caseId, journeyForCase(caseId).serializeV5State(states[caseId])]))))
      for (const key of LEGACY_DEMO_KEYS) window.localStorage.removeItem(key)
    } catch {
      // The runtime stays usable in privacy modes that deny localStorage writes.
    }
  }, [states])

  useEffect(() => {
    try {
      window.localStorage.setItem(OWNER_DECLARATION_STORAGE_KEY, serializeOwnerDeclarationState(declarations))
    } catch {
      // The runtime stays usable in privacy modes that deny localStorage writes.
    }
  }, [declarations])

  useEffect(() => {
    try {
      window.localStorage.setItem(VNEID_SESSION_STORAGE_KEY, serializeVneidSession(vneidSession))
    } catch {
      // The runtime stays usable in privacy modes that deny localStorage writes.
    }
  }, [vneidSession])

  // Tin bán: the primary case's catalog plus every other case's listing once HouseNow publishes it.
  const publicListings = useMemo(() => V5_CASES.flatMap(({ caseId }) => (
    journeyForCase(caseId).projectV5Public(states[caseId]).listings
  )), [states])
  const landingListings = useMemo(() => publicListings.map(normalizeLandingListing), [publicListings])
  const accountRole = account ? V5_ROLES.find(({ id }) => id === account.roleId) : null
  const caseProjections = useMemo(() => (account ? V5_CASES.map(({ caseId }) => ({
    caseId,
    isPrimary: caseId === PRIMARY_CASE.caseId,
    projection: journeyForCase(caseId).projectV5StateForRole(states[caseId], account.roleId),
  })) : []), [account, states])
  const accountProjection = caseProjections.find(({ caseId }) => caseId === selectedCase.caseId)?.projection ?? null
  const accountDeclarationNotifications = useMemo(() => declarationNotifications(declarations, account), [account, declarations])
  const unreadCount = caseProjections.reduce((total, { projection }) => (
    total + (projection?.notifications?.filter(({ readAt }) => !readAt).length ?? 0)
  ), accountDeclarationNotifications.filter(({ readAt }) => !readAt).length)
  // Properties nobody represents yet, listed on Tin bán with `Đăng ký quyền bán`. The primary
  // Phú Thượng property is shown only to the Agent who may register it; the registry properties
  // are shown to every visitor until an Agent requests selling rights. A property its owner has
  // not posted stays off Tin bán; once posted it shows the poster's price and area.
  const registrableProperties = V5_CASES
    .filter(({ houseNowOrigin }) => !houseNowOrigin)
    .filter(({ ownerDeclared }) => !ownerDeclared)
    .filter(({ caseId }) => states[caseId].records.representation.status === 'Chưa gửi')
    .filter(({ caseId, requiresPosting }) => !requiresPosting || states[caseId].records.sellerPosting)
    .filter(({ caseId }) => caseId !== PRIMARY_CASE.caseId || accountRole?.id === 'agent')
    .map(({ caseId, property }) => {
      const posting = states[caseId].records.sellerPosting
      return {
        id: property.id,
        title: property.label,
        type: property.type,
        certificateStatus: property.certificateStatus,
        ward: property.location?.ward ?? null,
        district: property.location?.district ?? null,
        location: [property.location?.ward, 'Hà Nội'].filter(Boolean).join(', '),
        areaLabel: posting ? `${posting.landArea} m²` : property.area?.value ? `${property.area.value} ${property.area.unit ?? 'm²'}` : null,
        askingPriceDisplay: posting ? displayMoney(posting.askingPrice) : null,
        inJourney: true,
      }
    })

  // An NPID can start a new Tin bán only while nobody has put it up for sale: no Tin bán, no
  // posting, no selling rights. Unknown codes do not exist in the registry.
  function lookupNpid(rawNpid) {
    const npid = String(rawNpid ?? '').trim().toLocaleUpperCase('vi')
    const fixtures = V5_CASES.find(({ property }) => property.id === npid)
    const records = fixtures ? statesRef.current[fixtures.caseId].records : null
    if (fixtures?.requiresPosting && !records.sellerPosting && records.representation.status === 'Chưa gửi') {
      return { caseId: fixtures.caseId, property: fixtures.property }
    }
    if (fixtures || PUBLIC_LISTINGS.some(({ propertyId }) => propertyId === npid)) {
      return { error: 'Bất động sản này đã được đăng ký bán, không thể tạo.' }
    }
    return { error: 'Mã định danh BĐS không tồn tại.' }
  }
  // Báo cáo NCTT subjects: every property whose Người bán confirmed this Agent's representation.
  const confirmedCases = caseProjections
    .filter(({ caseId, projection }) => caseId !== selectedCase.caseId && projection?.representation?.status === 'Đã xác nhận')
    .map(({ projection }) => ({ property: projection.property, ...projection.representation }))

  function dispatchAction(action, caseId = selectedCase.caseId) {
    const current = statesRef.current[caseId]
    if (!current) return false
    const next = journeyForCase(caseId).v5Reducer(current, action)
    if (next === current) return false
    const updated = { ...statesRef.current, [caseId]: next }
    statesRef.current = updated
    setStates(updated)
    setAnnouncement(action.type === 'MARK_NOTIFICATION_READ' ? 'Đã đánh dấu thông báo là đã đọc.' : 'Đã cập nhật hồ sơ.')
    return true
  }

  async function login(identifier, password) {
    await new Promise((resolve) => { window.setTimeout(resolve, LOGIN_DELAY_MS) })
    const next = authenticateDemoAccount(identifier, password)
    if (!next) return false
    setAccount(next)
    setNotice('')
    setAnnouncement(`Đã đăng nhập: ${next.displayName}.`)
    navigate(resolveReturn(route.returnTo, next.roleId))
    return true
  }

  function logout() {
    setAccount(null)
    setVneidSession((current) => vneidSessionReducer(current, { type: VNEID_SESSION_ACTIONS.LOGOUT }))
    setNotice('Đã đăng xuất. Tiến độ hồ sơ vẫn được giữ nguyên.')
    setAnnouncement('Đã đăng xuất.')
    navigate('#/')
  }

  // HouseNow listings: the Môi giới's postings without an NPID, plus each tin đăng linked to an HNRE
  // case by its NPID (kept in that case, so its badge follows the Người bán's confirmation).
  const [plainPostings, setPlainPostings] = useState(loadHouseNowPostings)
  // Each "Đăng tin" or reset starts a new, empty posting form.
  const [postingRun, setPostingRun] = useState(0)
  function openHouseNow(target) {
    if (target === '#/housenow/dang-tin') setPostingRun((run) => run + 1)
    navigate(target)
  }
  const houseNowBroker = BROKER_DIRECTORY[0]
  const houseNowListings = useMemo(() => [
    ...V5_CASES.filter(({ houseNowOrigin }) => houseNowOrigin).flatMap(({ caseId }) => {
      const linked = journeyForCase(caseId).projectHouseNowListing(states[caseId])
      return linked ? [{ ...linked, id: linked.houseNowListingId, verified: Boolean(linked.verification) }] : []
    }),
    ...plainPostings.map((posting) => ({
      ...posting,
      broker: { maskedName: houseNowBroker.maskedName, organization: houseNowBroker.organization },
      verification: null,
    })),
  ], [states, plainPostings, houseNowBroker])

  // Hoàn tất with an NPID: link the tin đăng to the Property's HNRE case. A repeat (retry, or the
  // same NPID posted again) returns the existing link instead of creating another.
  function syncHouseNowPosting(rawNpid, content) {
    const npid = String(rawNpid ?? '').trim().toLocaleUpperCase('vi')
    const fixtures = V5_CASES.find(({ property }) => property.id === npid)
    if (!fixtures) {
      return { status: PUBLIC_LISTINGS.some(({ propertyId }) => propertyId === npid) ? 'unavailable' : 'not-found' }
    }
    const records = statesRef.current[fixtures.caseId].records
    if (!fixtures.houseNowOrigin) return { status: 'unavailable' }
    const outcome = (existing) => ({
      status: 'synced',
      existing,
      listingId: fixtures.snapshot.externalListingId,
      propertyId: fixtures.property.id,
      representationStatus: statesRef.current[fixtures.caseId].records.representation.status,
    })
    if (records.incomingListing) return outcome(true)
    const accepted = dispatchAction({
      type: V5_ACTIONS.SYNC_HOUSENOW_POSTING,
      actor: 'agent',
      payload: { houseNowListingId: fixtures.snapshot.externalListingId, propertyId: fixtures.property.id, content },
    }, fixtures.caseId)
    if (!accepted) return { status: 'failed' }
    // The Môi giới does not sign in to HNRE to ask for rights: syncing sends the Người bán the
    // representation request with the standard scope and term.
    dispatchAction({
      type: V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
      actor: 'agent',
      payload: { propertyId: fixtures.property.id, scope: 'Độc quyền', startsOn: '2026-11-03', expiresOn: '2026-12-03' },
    }, fixtures.caseId)
    return outcome(false)
  }

  function resetHouseNow() {
    clearHouseNowPostings()
    clearListingMedia()
    setPlainPostings([])
    const next = freshStates()
    statesRef.current = next
    setStates(next)
    setAnnouncement('Đã đặt lại dữ liệu ban đầu.')
    openHouseNow('#/housenow/dang-tin')
  }

  // A submitted declaration also creates its case's Tin bán and PTID; a reset clears both.
  const dispatchDeclaration = useCallback((action) => {
    const current = declarationsRef.current
    const next = ownerDeclarationReducer(current, { ...action, at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') })
    if (next === current) return
    declarationsRef.current = next
    setDeclarations(next)
    if (action.type === OWNER_DECLARATION_ACTIONS.SUBMIT_DECLARATION || action.type === OWNER_DECLARATION_ACTIONS.RESET) {
      const updated = alignOwnerCases(statesRef.current, next)
      statesRef.current = updated
      setStates(updated)
    }
    if (action.type === OWNER_DECLARATION_ACTIONS.SUBMIT_DECLARATION) setAnnouncement('Đã tiếp nhận khai báo giao dịch.')
    if (action.type === OWNER_DECLARATION_ACTIONS.RESET) setAnnouncement('Đã đặt lại hai tình huống.')
  }, [])

  function resetDemo() {
    const next = freshStates()
    statesRef.current = next
    setStates(next)
    const declarationsNext = ownerDeclarationReducer(declarationsRef.current, { type: OWNER_DECLARATION_ACTIONS.RESET })
    declarationsRef.current = declarationsNext
    setDeclarations(declarationsNext)
    setAnnouncement('Đã đặt lại dữ liệu ban đầu.')
    navigate('#/')
  }

  function confirmVneidLogin() {
    setVneidSession((current) => vneidSessionReducer(current, {
      type: VNEID_SESSION_ACTIONS.CONFIRM_LOGIN,
      payload: { accepted: true },
    }))
    setAnnouncement('Đã bắt đầu phiên VNeID.')
  }

  function logoutVneid() {
    setVneidSession((current) => vneidSessionReducer(current, {
      type: VNEID_SESSION_ACTIONS.LOGOUT,
    }))
    setAnnouncement('Đã kết thúc phiên VNeID.')
  }

  const vneidIdentity = vneidSession.status === 'authenticated' ? vneidSession.identity : null
  const vneidControl = (
    <VNeIDSessionControl
      session={vneidIdentity}
      identityPreview={{
        reference: 'VNEID-HN-0001',
        displayName: 'N••• H••• N••',
        status: 'Đã xác thực',
      }}
      scopes={['Mã phiên định danh', 'Họ tên đã che', 'Kết quả xác thực']}
      onLogin={confirmVneidLogin}
      onLogout={logoutVneid}
      variant="header"
    />
  )

  const noticeToast = notice ? (
    <div className="landing-portal-toast" role="status" data-testid="app-notice">
      <span>{notice}</span>
    </div>
  ) : null

  if (route.page === 'cma-public') {
    return <CmaPublicView key={hash} kind={route.kind} reportId={route.reportId} version={route.version} />
  }

  if (route.page === 'housenow') {
    const listing = route.view === 'detail' ? houseNowListings.find(({ id }) => id === route.listingId) : null
    return (
      <>
        {route.view === 'post' ? (
          <HouseNowPosting
            key={postingRun}
            onSync={syncHouseNowPosting}
            onPosted={() => setPlainPostings(loadHouseNowPostings())}
            onNavigate={openHouseNow}
            onReset={resetHouseNow}
          />
        ) : listing ? (
          <HouseNowDetail key={listing.id} listing={listing} onNavigate={openHouseNow} onReset={resetHouseNow} />
        ) : (
          <HouseNowMyListings listings={houseNowListings} onNavigate={openHouseNow} onReset={resetHouseNow} />
        )}
        <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      </>
    )
  }

  if (route.page === 'dashboard' && !guardRedirect && accountRole) {
    return (
      <>
        <PersonalDashboard
          key={account.username}
          account={account}
          role={accountRole}
          caseProjections={caseProjections}
          publicListings={publicListings}
          unreadCount={unreadCount}
          declarationNotifications={accountDeclarationNotifications}
          path={route.path}
          onNavigate={navigate}
          onLogout={logout}
        />
        {noticeToast}
        <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      </>
    )
  }

  if (!route.roleId || !validDossierRoute || guardRedirect) {
    // `#/` is the public landing page for everyone; the application portal lives at `#/ung-dung`.
    const landingView = route.page === 'listings' ? 'listings'
      : route.page === 'article' ? 'article'
        : route.page === 'articles' ? 'articles'
          : route.page === 'portal' ? 'portal'
            : 'home'
    return (
      <>
        <LandingPage
          listings={landingListings}
          account={account}
          role={accountRole}
          accountSummary={{ unread: unreadCount }}
          onLogin={(returnTo) => navigate(loginHash(typeof returnTo === 'string' ? returnTo : null))}
          onLogout={logout}
          onOpenWorkspace={() => account && navigate(DASHBOARD_ROLES.includes(account.roleId) ? DASHBOARD_HASH : workspaceHash(account.roleId))}
          appsHash={account ? homeHash(account.roleId) : PORTAL_HASH}
          view={landingView}
          listingQuery={route.page === 'listings' ? route.query : null}
          articleId={route.page === 'article' ? route.articleId : null}
          onNavigate={navigate}
          onOpenHome={() => navigate('#/')}
          registrableProperties={registrableProperties}
          onOpenMarketReports={() => navigate('#/vai-tro/agent/cma')}
          onRegisterProperty={(propertyId) => navigate(`#/vai-tro/agent/dang-ky/${propertyId}`)}
        />
        {route.page === 'login' && !account ? (
          <DemoLoginDialog open onSubmit={login} onCancel={() => navigate('#/')} />
        ) : null}
        {noticeToast}
        <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      </>
    )
  }

  const role = accountRole
  const projection = accountProjection
  if (!role || !projection) return null

  return (
    <>
      <V5Workspace
        key={`${role.id}:${route.page === 'register' ? 'register' : route.section}:${selectedCase.caseId}`}
        role={role}
        account={account}
        projection={projection}
        unreadCount={unreadCount}
        nextMilestone={role.id === 'vmls' ? selectedJourney.getNextExternalMilestone(state) : null}
        caseProjections={caseProjections}
        source357={selectedCase.source357}
        declarationDefaults={selectedCase.declarationPayload}
        onDispatch={dispatchAction}
        onLogout={logout}
        onOpenDossier={(transactionId) => navigate(`#/vai-tro/${role.id}/ho-so/${transactionId}`)}
        onOpenLanding={() => navigate('#/')}
        appsHash={homeHash(role.id)}
        onReset={resetDemo}
        vneidControl={vneidControl}
        section={route.page === 'register' ? 'register' : route.section}
        lookupNpid={lookupNpid}
        extraNotifications={accountDeclarationNotifications}
        declarationView={route.section === 'signals'
          ? <SignalSimulator state={declarations} onDispatch={dispatchDeclaration} />
          : route.section === 'declaration'
            ? <OwnerDeclarationPage key={route.signalId} signalId={route.signalId} state={declarations} onDispatch={dispatchDeclaration} onBack={() => navigate(`#/vai-tro/${role.id}/thong-bao`)} onOpenDossier={(transactionId) => navigate(`#/vai-tro/${role.id}/ho-so/${transactionId}`)} />
            : null}
        cmaView={route.section === 'cma' ? (
          <CmaWorkspace
            key={route.reportId ?? 'recent'}
            roleId={role.id}
            account={account}
            role={role}
            projection={projection}
            publicListings={publicListings}
            confirmedExtras={confirmedCases}
            reportId={route.reportId}
            stepId={route.stepId}
            onNavigate={(target, replace = false) => {
              if (replace) window.location.replace(target)
              else navigate(target)
            }}
          />
        ) : null}
        onNavigate={(target, id) => navigate(
          target === 'listings' ? LISTINGS_HASH
            : target === 'notifications' ? `#/vai-tro/${role.id}/thong-bao`
              : target === 'dossier' ? `#/vai-tro/${role.id}/ho-so/${id}`
                : target === 'post' ? `#/vai-tro/${role.id}/dang-tin`
                  : target === 'declaration' ? `#/vai-tro/${role.id}/khai-bao/${id}`
                  : target === 'register' ? (id ? `#/vai-tro/agent/dang-ky/${id}` : '#/vai-tro/agent/dang-ky')
                    : workspaceHash(role.id),
        )}
      />
      {noticeToast}
      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
    </>
  )
}
