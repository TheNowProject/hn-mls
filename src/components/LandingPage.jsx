import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Bank,
  Bell,
  Broadcast,
  Buildings,
  CalendarCheck,
  CaretDown,
  CaretUp,
  ChartLineUp,
  CheckSquare,
  ClockCounterClockwise,
  Database,
  Door,
  Eye,
  Fingerprint,
  FolderOpen,
  GitDiff,
  GraduationCap,
  Handshake,
  IdentificationCard,
  Info,
  ListChecks,
  MagnifyingGlass,
  MapPin,
  MapTrifold,
  NotePencil,
  Notebook,
  Path,
  Plug,
  Receipt,
  ShareNetwork,
  ShieldCheck,
  SignIn,
  SignOut,
  Signpost,
  SquaresFour,
  Stack,
  Stamp,
  Storefront,
  ArrowsClockwise,
  Sparkle,
  TreeStructure,
  UploadSimple,
  UserCircle,
  Users,
  X,
} from '@phosphor-icons/react'
import BrandMark from './BrandMark.jsx'
import { APP_GROUPS, EXTERNAL_SYSTEMS } from '../demo/appCatalog.js'
import '../styles/landing.css'

const APP_ICONS = Object.freeze({
  bank: Bank,
  bell: Bell,
  broadcast: Broadcast,
  buildings: Buildings,
  calendar: CalendarCheck,
  chart: ChartLineUp,
  checklist: CheckSquare,
  compare: GitDiff,
  database: Database,
  door: Door,
  eye: Eye,
  fingerprint: Fingerprint,
  folder: FolderOpen,
  graduation: GraduationCap,
  handshake: Handshake,
  history: ClockCounterClockwise,
  idcard: IdentificationCard,
  list: ListChecks,
  log: Notebook,
  map: MapTrifold,
  pencil: NotePencil,
  plug: Plug,
  receipt: Receipt,
  registry: TreeStructure,
  route: Path,
  search: MagnifyingGlass,
  share: ShareNetwork,
  shield: ShieldCheck,
  signpost: Signpost,
  stack: Stack,
  stamp: Stamp,
  storefront: Storefront,
  sync: ArrowsClockwise,
  upload: UploadSimple,
  users: Users,
})

const INTRO_NOTICE = 'Ứng dụng đang ở bản giới thiệu, chưa kết nối luồng'
const LOGIN_REQUIRED_NOTICE = 'Bạn chưa đăng nhập. Vui lòng đăng nhập để sử dụng tính năng này.'
const AGENT_ONLY_NOTICE = 'Chỉ tài khoản Môi giới được đăng ký quyền bán.'
const NCTT_AGENT_ONLY_NOTICE = 'Báo cáo NCTT dành cho tài khoản Môi giới.'
const COLLAPSED_PER_GROUP = 4
const LISTING_STATUS_FILTERS = Object.freeze([
  { id: 'all', label: 'Tất cả' },
  { id: 'registrable', label: 'Có thể đăng ký' },
])

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLocaleLowerCase('vi')
}

function preferredScrollBehavior() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

function toPublicListing(listing, index) {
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
    areaLabel: listing?.areaLabel ?? null,
    source: {
      name: source.name ?? 'Nguồn chưa xác định',
      recordId: source.recordId ?? '—',
      version: source.version ?? '—',
      updatedAt: source.updatedAt ?? 'Dữ liệu HNRE Hà Nội',
    },
    ward: listing?.ward ?? null,
    isPrimary: Boolean(listing?.isPrimary || isPhuThuong),
    searchText: normalizeText([propertyId, listingId, title, location].filter(Boolean).join(' ')),
  }
}

function PublicListingCard({ listing }) {
  return (
    <article className={`landing-v5-listing-card${listing.isPrimary ? ' is-primary' : ''}`} data-testid={`public-listing-${listing.listingId ?? listing.key}`}>
      <header>
        <div>
          {listing.isPrimary ? <span className="landing-v5-primary-label"><Sparkle weight="fill" aria-hidden="true" /> Phú Thượng · hồ sơ chính</span> : <span className="landing-v5-listing-kind">Tin bán công khai</span>}
          <span className="landing-v5-property-type">{listing.propertyType}{listing.status ? ` · ${listing.status}` : ''}</span>
        </div>
        <ShieldCheck weight="duotone" aria-label="Dữ liệu công khai có nguồn" />
      </header>

      <div className="landing-v5-listing-content">
        <h3>{listing.title}</h3>
        <p><MapPin aria-hidden="true" /> <span>{listing.location}{listing.areaLabel ? ` · ${listing.areaLabel}` : ''}</span></p>
        <strong className="landing-v5-price">{listing.askingPriceDisplay}</strong>
      </div>

      <dl className="landing-v5-identifiers" aria-label="Định danh công khai">
        <div><dt>NPID</dt><dd>{listing.propertyId ?? 'Chưa cấp'}</dd></div>
        <div><dt>PLID</dt><dd>{listing.listingId ?? 'Chưa cấp'}</dd></div>
      </dl>

      <div className="landing-v5-provenance">
        <span><Database aria-hidden="true" /> Nguồn dữ liệu</span>
        <dl>
          <div><dt>Nguồn</dt><dd>{listing.source.name}</dd></div>
          <div><dt>Mã nguồn</dt><dd>{listing.source.recordId}</dd></div>
          <div><dt>Phiên bản</dt><dd>{listing.source.version}</dd></div>
          <div><dt>Cập nhật</dt><dd>{listing.source.updatedAt}</dd></div>
        </dl>
      </div>

      <p className="landing-v5-listing-scope">
        {listing.isPrimary
          ? 'Hành trình giao dịch mở qua tài khoản hội viên.'
          : 'Tin bán công khai · chưa có hành trình giao dịch.'}
      </p>
    </article>
  )
}

function RegistrableCard({ property, onRegister }) {
  return (
    <article className="landing-v5-listing-card is-registrable" data-testid={`registrable-${property.id}`}>
      <header>
        <div>
          <span className="landing-v5-primary-label"><Handshake weight="fill" aria-hidden="true" /> Có thể đăng ký quyền bán</span>
          <span className="landing-v5-property-type">{property.type}{property.certificateStatus ? ` · ${property.certificateStatus}` : ''}</span>
        </div>
        <ShieldCheck weight="duotone" aria-label="Có trong Hồ sơ Bất động sản" />
      </header>

      <div className="landing-v5-listing-content">
        <h3>{property.title}</h3>
        <p><MapPin aria-hidden="true" /> <span>{property.location}{property.areaLabel ? ` · ${property.areaLabel}` : ''}</span></p>
        <strong className="landing-v5-price">Chưa có giá chào bán</strong>
      </div>

      <dl className="landing-v5-identifiers" aria-label="Định danh">
        <div><dt>NPID</dt><dd>{property.id}</dd></div>
        <div><dt>PLID</dt><dd>Chưa cấp</dd></div>
      </dl>

      <div className="landing-v5-provenance">
        <span><Database aria-hidden="true" /> Nguồn dữ liệu</span>
        <dl>
          <div><dt>Nguồn</dt><dd>Hồ sơ Bất động sản</dd></div>
          <div><dt>Môi giới đại diện</dt><dd>Chưa có</dd></div>
        </dl>
      </div>

      <div className="landing-v5-listing-action">
        <button type="button" className="landing-portal-primary" onClick={onRegister} data-testid={`register-property-${property.id}`}>
          <Handshake weight="bold" aria-hidden="true" /> Đăng ký quyền bán
        </button>
      </div>
    </article>
  )
}

function AppTile({ app, onSelect }) {
  const Icon = APP_ICONS[app.icon] ?? SquaresFour
  return (
    <li>
      <button type="button" className="landing-portal-tile" onClick={onSelect} data-testid={`app-tile-${app.id}`}>
        <span className="landing-portal-tile__icon" aria-hidden="true"><Icon weight="duotone" /></span>
        <strong>{app.name}</strong>
        <small>{app.description}</small>
      </button>
    </li>
  )
}

function AccountOverview({ account, role, summary, onLogin, onOpenWorkspace }) {
  if (!account) {
    return (
      <section className="landing-portal-panel landing-portal-account" aria-labelledby="landing-account-title" data-testid="account-overview">
        <header className="landing-portal-panel__header">
          <h2 id="landing-account-title">Tài khoản hội viên</h2>
        </header>
        <div className="landing-portal-account__empty">
          <UserCircle weight="duotone" aria-hidden="true" />
          <strong>Chưa đăng nhập</strong>
          <p>Đăng nhập để xem tổng quan hội viên và mở không gian làm việc của vai trò được gán sẵn.</p>
          <button type="button" className="landing-portal-primary" onClick={onLogin} data-testid="account-login">
            <SignIn weight="bold" aria-hidden="true" /> Đăng nhập
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="landing-portal-panel landing-portal-account" aria-labelledby="landing-account-title" data-testid="account-overview">
      <header className="landing-portal-panel__header">
        <h2 id="landing-account-title">Tài khoản hội viên</h2>
      </header>
      <div className="landing-portal-account__identity">
        <span className="landing-portal-avatar" aria-hidden="true">{initials(account.displayName)}</span>
        <span>
          <strong>{account.displayName}</strong>
          <small>{role?.label}{role?.organization ? ` · ${role.organization}` : ''}</small>
        </span>
      </div>
      <dl className="landing-portal-account__facts">
        <div><dt>Mã hội viên</dt><dd className="landing-portal-mono">{account.memberCode}</dd></div>
        <div><dt>Trạng thái</dt><dd>Đang hoạt động</dd></div>
        <div><dt>Thông báo chưa đọc</dt><dd>{summary.unread}</dd></div>
        <div><dt>Hồ sơ hiện tại</dt><dd>{summary.status}</dd></div>
        <div><dt>Phí hội viên</dt><dd>Không có khoản cần thanh toán</dd></div>
      </dl>
      <button type="button" className="landing-portal-primary" onClick={onOpenWorkspace} data-testid="account-open-workspace">
        <SquaresFour weight="bold" aria-hidden="true" /> Mở Không gian làm việc
      </button>
    </section>
  )
}

function initials(name) {
  const parts = String(name ?? '').split(/\s+/).filter(Boolean)
  return [parts[0], parts.length > 1 ? parts.at(-1) : null].filter(Boolean).map((part) => part[0]).join('').toLocaleUpperCase('vi')
}

export function LandingPage({
  listings = [],
  account = null,
  role = null,
  accountSummary = { unread: 0, status: '' },
  onLogin = () => {},
  onLogout = () => {},
  onOpenWorkspace = () => {},
  view = 'portal',
  onOpenHome = () => {},
  onOpenListings = () => {},
  registrableProperties = [],
  onRegisterProperty = () => {},
  onOpenMarketReports = () => {},
}) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [wardFilter, setWardFilter] = useState('all')
  const [appQuery, setAppQuery] = useState('')
  const [groupFilter, setGroupFilter] = useState('all')
  const [expanded, setExpanded] = useState(false)
  const [introNotice, setIntroNotice] = useState(null)
  const searchInputRef = useRef(null)
  const noticeTimer = useRef(0)

  useEffect(() => () => window.clearTimeout(noticeTimer.current), [])

  const publicListings = useMemo(() => listings
    .map(toPublicListing)
    .sort((left, right) => Number(right.isPrimary) - Number(left.isPrimary)
      || left.title.localeCompare(right.title, 'vi')), [listings])

  const normalizedQuery = normalizeText(query).trim()
  // Registrable properties and public Listings share one grid; filters apply to both.
  const allItems = useMemo(() => [
    ...registrableProperties.map((property) => ({
      ...property,
      kind: 'registrable',
      searchText: normalizeText([property.id, property.title, property.location].join(' ')),
    })),
    ...publicListings.map((listing) => ({ ...listing, kind: 'listing' })),
  ], [publicListings, registrableProperties])
  const wardOptions = useMemo(() => [...new Set(allItems.map(({ ward }) => ward).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right, 'vi')), [allItems])
  const visibleItems = useMemo(() => allItems.filter((item) => (statusFilter === 'all' || item.kind === 'registrable')
    && (wardFilter === 'all' || item.ward === wardFilter)
    && (!normalizedQuery || item.searchText.includes(normalizedQuery))), [allItems, normalizedQuery, statusFilter, wardFilter])
  const visibleRegistrable = visibleItems.filter(({ kind }) => kind === 'registrable')

  const normalizedAppQuery = normalizeText(appQuery).trim()
  const matchingGroups = useMemo(() => APP_GROUPS
    .filter((group) => groupFilter === 'all' || group.id === groupFilter)
    .map((group) => ({
      ...group,
      apps: normalizedAppQuery
        ? group.apps.filter((app) => normalizeText(`${app.name} ${app.description} ${group.label}`).includes(normalizedAppQuery))
        : group.apps,
    }))
    .filter((group) => group.apps.length), [groupFilter, normalizedAppQuery])
  const matchingExternal = useMemo(() => (normalizedAppQuery
    ? EXTERNAL_SYSTEMS.filter((system) => normalizeText(`${system.name} ${system.description} ${system.mode}`).includes(normalizedAppQuery))
    : EXTERNAL_SYSTEMS), [normalizedAppQuery])
  const matchCount = matchingGroups.reduce((total, group) => total + group.apps.length, 0)
  const canCollapse = !normalizedAppQuery && matchingGroups.some((group) => group.apps.length > COLLAPSED_PER_GROUP)
  const showAll = expanded || !canCollapse
  const hiddenCount = showAll ? 0 : matchingGroups.reduce((total, group) => total + Math.max(0, group.apps.length - COLLAPSED_PER_GROUP), 0)

  const isListingsView = view === 'listings'

  // Signed-out visitors are asked to sign in; signed-in members see the introduction notice.
  function showIntroNotice(text = INTRO_NOTICE) {
    const next = account
      ? { text, needsLogin: false }
      : { text: LOGIN_REQUIRED_NOTICE, needsLogin: true }
    setIntroNotice(null)
    window.clearTimeout(noticeTimer.current)
    window.requestAnimationFrame(() => setIntroNotice(next))
    noticeTimer.current = window.setTimeout(() => setIntroNotice(null), 5000)
  }

  // Hồ sơ Bất động sản and Báo cáo NCTT are the tiles wired to the runtime.
  function openApp(app) {
    if (app.id === 'living-registry' && account) {
      onOpenWorkspace()
      return
    }
    if (app.id === 'nctt-report' && account) {
      if (account.roleId === 'agent') onOpenMarketReports()
      else showIntroNotice(NCTT_AGENT_ONLY_NOTICE)
      return
    }
    showIntroNotice()
  }

  function resetListingFilters() {
    setQuery('')
    setStatusFilter('all')
    setWardFilter('all')
  }

  // Only an Agent registers selling rights; each card opens its registration form.
  function registerProperty(property) {
    if (account && role?.id !== 'agent') {
      showIntroNotice(AGENT_ONLY_NOTICE)
      return
    }
    if (account && property.inJourney) {
      onRegisterProperty(property.id)
      return
    }
    showIntroNotice()
  }

  function focusMain() {
    document.getElementById('landing-v5-main')?.focus()
  }

  function scrollToId(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: preferredScrollBehavior(), block: 'start' })
  }

  function handleAppSearch(value) {
    setAppQuery(value)
    if (value.trim()) {
      if (isListingsView) onOpenHome()
      window.requestAnimationFrame(() => scrollToId('landing-apps'))
    }
  }

  useEffect(() => {
    if (!isListingsView) return undefined
    const frame = window.requestAnimationFrame(() => searchInputRef.current?.focus({ preventScroll: true }))
    return () => window.cancelAnimationFrame(frame)
  }, [isListingsView])

  return (
    <div className="landing-v5 landing-portal" data-testid="landing-page">
      <button className="landing-v5-skip" type="button" onClick={focusMain}>Bỏ qua điều hướng</button>

      <header className="landing-v5-header">
        <div className="landing-v5-container landing-portal-header">
          <button
            className="landing-v5-brand"
            type="button"
            onClick={() => (isListingsView ? onOpenHome() : window.scrollTo({ top: 0, behavior: preferredScrollBehavior() }))}
            aria-label="Về trang chủ HNRE"
          >
            <BrandMark inverse ariaLabel="HNRE" />
          </button>
          <nav aria-label="Điều hướng trang chủ">
            <a href="#/" aria-current={isListingsView ? undefined : 'page'}>Trang chủ</a>
            <a href="#/tin-ban" aria-current={isListingsView ? 'page' : undefined} data-testid="nav-listings">Tin bán</a>
          </nav>
          <form className="landing-portal-app-search" role="search" onSubmit={(event) => event.preventDefault()}>
            <label className="sr-only" htmlFor="landing-app-search">Tìm ứng dụng</label>
            <input
              id="landing-app-search"
              type="search"
              value={appQuery}
              onChange={(event) => handleAppSearch(event.target.value)}
              placeholder="Tìm ứng dụng"
              autoComplete="off"
              data-testid="app-search"
            />
            <MagnifyingGlass aria-hidden="true" />
          </form>
          <div className="landing-portal-utilities">
            <button type="button" className="landing-portal-icon-button" onClick={onOpenListings} aria-label="Tin bán có định danh, dữ liệu có nguồn" title="Tin bán có định danh, dữ liệu có nguồn" aria-pressed={isListingsView} data-testid="header-listings">
              <Signpost aria-hidden="true" />
            </button>
            <button type="button" className="landing-portal-icon-button" onClick={() => (isListingsView ? onOpenHome() : scrollToId('landing-apps'))} aria-label="Danh mục ứng dụng" title="Danh mục ứng dụng">
              <SquaresFour aria-hidden="true" />
            </button>
            {account ? (
              <div className="landing-portal-session" data-testid="header-account">
                <button type="button" className="landing-portal-session__workspace" onClick={onOpenWorkspace} title={`Không gian làm việc · ${account.displayName} · ${role?.label ?? ''}`} data-testid="header-workspace">
                  <span className="landing-portal-avatar" aria-hidden="true">{initials(account.displayName)}</span>
                  <span className="landing-portal-session__name">
                    <strong>{account.displayName}</strong>
                    <small>{role?.label}</small>
                  </span>
                  <span className="landing-portal-session__cta">Không gian làm việc</span>
                  {accountSummary.unread ? <span className="landing-v5-unread" aria-label={`${accountSummary.unread} thông báo chưa đọc`}>{accountSummary.unread}</span> : null}
                </button>
                <button type="button" className="landing-portal-icon-button" onClick={onLogout} aria-label="Đăng xuất" title="Đăng xuất" data-testid="logout">
                  <SignOut aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button type="button" className="landing-v5-demo-trigger landing-portal-login" onClick={onLogin} data-testid="header-login">
                <SignIn weight="bold" aria-hidden="true" /> <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="landing-v5-main" tabIndex="-1">
        {isListingsView ? (
        <section id="landing-v5-search" className="landing-v5-search-section" aria-labelledby="landing-v5-search-title">
          <div className="landing-v5-container landing-portal-intro">
            <p className="landing-v5-eyebrow"><span /> Tra cứu công khai</p>
            <h1 id="landing-v5-search-title">Tin bán có định danh, dữ liệu có nguồn</h1>
            <p className="landing-v5-listings-lede">Chỉ hiển thị trường dữ liệu được phép công khai: NPID, PLID, thông tin Tin bán và nguồn dữ liệu.</p>
          </div>

          <div className="landing-v5-container landing-v5-listings-body">
            <div className="landing-portal-panel">
              <div className="landing-v5-listings-toolbar">
                <form className="landing-v5-search" role="search" onSubmit={(event) => event.preventDefault()}>
                  <MagnifyingGlass aria-hidden="true" />
                  <label className="sr-only" htmlFor="landing-v5-search-input">Tìm theo NPID, PLID, tên Tin bán hoặc địa điểm</label>
                  <input
                    ref={searchInputRef}
                    id="landing-v5-search-input"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Tìm NPID, PLID, tên Tin bán hoặc địa điểm…"
                    autoComplete="off"
                    data-testid="landing-search"
                  />
                  {query ? <button type="button" onClick={() => setQuery('')}>Xóa</button> : null}
                </form>
                <div className="landing-portal-filters landing-v5-status-filter" role="group" aria-label="Lọc theo trạng thái">
                  {LISTING_STATUS_FILTERS.map((filter) => (
                    <button
                      key={filter.id}
                      type="button"
                      aria-pressed={statusFilter === filter.id}
                      onClick={() => setStatusFilter(filter.id)}
                      data-testid={`listing-status-${filter.id}`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
                <label className="landing-v5-ward-filter">
                  <span>Phường/Xã</span>
                  <select value={wardFilter} onChange={(event) => setWardFilter(event.target.value)} data-testid="listing-ward">
                    <option value="all">Tất cả Phường/Xã</option>
                    {wardOptions.map((ward) => <option key={ward} value={ward}>{ward}</option>)}
                  </select>
                </label>
              </div>

              <div className="landing-v5-result-meta" role="status" aria-live="polite">
                <strong data-testid="listing-count">{visibleItems.length} Bất động sản · {visibleRegistrable.length} có thể đăng ký</strong>
                <span className="landing-v5-listing-legend">
                  <span className="is-registrable">Có thể đăng ký quyền bán</span>
                  <span>Tin bán công khai</span>
                </span>
              </div>

              {visibleItems.length ? (
                <div className="landing-v5-listing-grid">
                  {visibleItems.map((item) => (item.kind === 'registrable'
                    ? <RegistrableCard key={item.id} property={item} onRegister={() => registerProperty(item)} />
                    : <PublicListingCard key={item.key} listing={item} />))}
                </div>
              ) : (
                <div className="landing-v5-empty">
                  <MagnifyingGlass aria-hidden="true" />
                  <h3>Chưa tìm thấy Tin bán phù hợp</h3>
                  <p>Thử lại bằng NPID, PLID, tên Tin bán, địa điểm hoặc bỏ bớt bộ lọc.</p>
                  <button type="button" onClick={resetListingFilters}>Xem tất cả Tin bán</button>
                </div>
              )}
            </div>

            <aside className="landing-v5-privacy-note">
              <ShieldCheck weight="duotone" aria-hidden="true" />
              <div><strong>Dữ liệu công khai</strong><p>Thông tin về các bên, hợp đồng, PTID, hồ sơ Thuế và trạng thái xử lý không xuất hiện trên trang công khai.</p></div>
            </aside>
          </div>
        </section>
        ) : (
          <>
        <div className="landing-v5-container landing-portal-intro">
          <p className="landing-v5-eyebrow"><span /> Cổng ứng dụng HNRE</p>
          <h1>Hạ tầng giao dịch Bất động sản Hà Nội</h1>
        </div>

        <div className="landing-v5-container landing-portal-layout">
          <section id="landing-apps" className="landing-portal-panel landing-portal-apps" aria-labelledby="landing-apps-title">
            <header className="landing-portal-panel__header">
              <h2 id="landing-apps-title">Ứng dụng và dịch vụ HNRE</h2>
              <span className="landing-portal-count" role="status" aria-live="polite" data-testid="app-count">
                {normalizedAppQuery ? `${matchCount} ứng dụng khớp “${appQuery.trim()}”` : `${matchCount} ứng dụng`}
              </span>
            </header>

            <div className="landing-portal-filters" role="group" aria-label="Lọc theo nhóm ứng dụng">
              {[{ id: 'all', label: 'Tất cả' }, ...APP_GROUPS].map((group) => (
                <button
                  type="button"
                  key={group.id}
                  aria-pressed={groupFilter === group.id}
                  onClick={() => setGroupFilter(group.id)}
                  data-testid={`app-filter-${group.id}`}
                >
                  {group.label}
                </button>
              ))}
            </div>

            {matchingGroups.length ? matchingGroups.map((group) => (
              <section className="landing-portal-group" key={group.id} aria-labelledby={`app-group-${group.id}`}>
                <h3 id={`app-group-${group.id}`}>{group.label}</h3>
                <ul className="landing-portal-grid">
                  {(showAll ? group.apps : group.apps.slice(0, COLLAPSED_PER_GROUP)).map((app) => (
                    <AppTile key={app.id} app={app} onSelect={() => openApp(app)} />
                  ))}
                </ul>
              </section>
            )) : (
              <div className="landing-v5-empty landing-portal-empty" data-testid="app-empty">
                <MagnifyingGlass aria-hidden="true" />
                <h3>Không tìm thấy ứng dụng phù hợp</h3>
                <button type="button" onClick={() => { setAppQuery(''); setGroupFilter('all') }}>Xem tất cả ứng dụng</button>
              </div>
            )}

            {canCollapse ? (
              <button type="button" className="landing-portal-more" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} data-testid="app-toggle">
                {expanded ? <>Thu gọn <CaretUp weight="bold" aria-hidden="true" /></> : <>Xem thêm {hiddenCount} ứng dụng <CaretDown weight="bold" aria-hidden="true" /></>}
              </button>
            ) : null}
          </section>

          <div className="landing-portal-aside">
            <AccountOverview account={account} role={role} summary={accountSummary} onLogin={onLogin} onOpenWorkspace={onOpenWorkspace} />

            <section className="landing-portal-panel landing-portal-external" aria-labelledby="landing-external-title">
              <header className="landing-portal-panel__header">
                <h2 id="landing-external-title">Hệ thống liên thông, dịch vụ bổ sung và đối tác</h2>
              </header>
              <p className="landing-portal-external__note">Các hệ thống bên ngoài HNRE trao đổi bản ghi, sự kiện xử lý và phản hồi với nền tảng.</p>
              {matchingExternal.length ? (
                <ul className="landing-portal-grid is-external">
                  {matchingExternal.map((system) => {
                    const Icon = APP_ICONS[system.icon] ?? Plug
                    return (
                      <li key={system.id}>
                        <button type="button" className="landing-portal-tile is-external" onClick={() => showIntroNotice()} data-testid={`external-tile-${system.id}`}>
                          <span className="landing-portal-tile__icon" aria-hidden="true"><Icon weight="duotone" /></span>
                          <strong>{system.name}</strong>
                          <small>{system.description}</small>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : <p className="landing-portal-external__note">Không có hệ thống liên thông khớp từ khóa.</p>}
            </section>
          </div>
        </div>

          </>
        )}
      </main>

      {introNotice ? (
        <div className="landing-portal-toast" role="status" data-testid="intro-notice">
          <Info weight="fill" aria-hidden="true" />
          <span>{introNotice.text}</span>
          {introNotice.needsLogin ? (
            <button type="button" className="landing-portal-toast__action" onClick={() => { setIntroNotice(null); onLogin() }} data-testid="intro-notice-login">Đăng nhập</button>
          ) : null}
          <button type="button" onClick={() => setIntroNotice(null)} aria-label="Đóng thông báo"><X aria-hidden="true" /></button>
        </div>
      ) : null}

      <footer className="landing-v5-footer">
        <div className="landing-v5-container">
          <BrandMark compact ariaLabel="HNRE" />
          <p>Hồ sơ Bất động sản cho một thị trường có thể truy vết.</p>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: preferredScrollBehavior() })}>Về đầu trang</button>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
