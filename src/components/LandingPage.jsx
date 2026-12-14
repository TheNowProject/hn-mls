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
  List,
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
  TreeStructure,
  UploadSimple,
  Users,
  X,
  BookOpenText,
  Certificate,
  ChalkboardTeacher,
  Exam,
  SealCheck,
  Student,
} from '@phosphor-icons/react'
import BrandMark from './BrandMark.jsx'
import '../styles/landing.css'
import PublicListingCard from './PublicListingCard.jsx'
import { normalizeText, toPublicListing } from '../demo/publicListings.js'
import { ArticleList, ArticleView, PublicFooter, PublicHome } from './PublicHome.jsx'
import { PRICE_BANDS, isActivePublicListing, matchesMarketFilter } from '../demo/publicMarket.js'
import { APP_GROUPS } from '../demo/appCatalog.js'
import { listingPhoto } from '../demo/v5Data.js'
import { ARTICLE_AUTHOR, ARTICLE_CATEGORIES, ARTICLE_DATE, PUBLIC_ARTICLES } from '../demo/publicArticles.js'
import { GuideCards, Panel } from './dashboard/DashboardParts.jsx'
import '../styles/dashboard.css'

// “Báo cáo, tin tức và hướng dẫn” beside the portal: the public knowledge articles, in the same
// cards Người mua and Người bán see on their dashboard.
const PORTAL_ARTICLES = PUBLIC_ARTICLES
  .filter((article) => article.category !== 'thong-tin')
  .map((article) => ({
    ...article,
    type: ARTICLE_CATEGORIES.find(({ id }) => id === article.category)?.label ?? 'Kiến thức',
    thumbnail: article.image?.src,
    source: ARTICLE_AUTHOR,
    date: ARTICLE_DATE,
    href: `#/kien-thuc/${article.id}`,
  }))

const APP_ICONS = Object.freeze({
  bank: Bank,
  bell: Bell,
  book: BookOpenText,
  certificate: Certificate,
  chalkboard: ChalkboardTeacher,
  exam: Exam,
  seal: SealCheck,
  student: Student,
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
  { id: 'active', label: 'Đang bán' },
  { id: 'registrable', label: 'Có thể đăng ký' },
])
// Filters a landing-page link can set on Tin bán; each shows as a removable chip.
const LISTING_URL_FILTERS = Object.freeze([
  { key: 'khu-vuc', label: 'Quận/Huyện', format: (value) => value },
  { key: 'loai', label: 'Loại hình', format: (value) => value },
  { key: 'gia', label: 'Giá chào', format: (value) => PRICE_BANDS.find(({ id }) => id === value)?.label ?? value },
])

function statusFromQuery(listingQuery) {
  if (listingQuery?.['trang-thai'] === 'dang-ban') return 'active'
  if (listingQuery?.['trang-thai'] === 'co-the-dang-ky') return 'registrable'
  return 'all'
}

function preferredScrollBehavior() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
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

      <img className="landing-v5-listing-photo" src={listingPhoto(property.id)} alt={property.title} loading="lazy" />

      <div className="landing-v5-listing-content">
        <h3>{property.title}</h3>
        <p><MapPin aria-hidden="true" /> <span>{property.location}{property.areaLabel ? ` · ${property.areaLabel}` : ''}</span></p>
        <strong className="landing-v5-price">{property.askingPriceDisplay ?? 'Chưa có giá chào bán'}</strong>
      </div>

      <dl className="landing-v5-identifiers" aria-label="Định danh">
        <div><dt>Mã định danh BĐS</dt><dd>{property.id}</dd></div>
        <div><dt>Mã rao bán</dt><dd>Chưa cấp</dd></div>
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

function initials(name) {
  const parts = String(name ?? '').split(/\s+/).filter(Boolean)
  return [parts[0], parts.length > 1 ? parts.at(-1) : null].filter(Boolean).map((part) => part[0]).join('').toLocaleUpperCase('vi')
}

export function LandingPage({
  listings = [],
  account = null,
  role = null,
  accountSummary = { unread: 0 },
  onLogin = () => {},
  onLogout = () => {},
  onOpenWorkspace = () => {},
  appsHash = '#/ung-dung',
  view = 'portal',
  onOpenHome = () => {},
  registrableProperties = [],
  onRegisterProperty = () => {},
  onOpenMarketReports = () => {},
  listingQuery = null,
  articleId = null,
  onNavigate = () => {},
}) {
  const [query, setQuery] = useState(listingQuery?.q ?? '')
  const [statusFilter, setStatusFilter] = useState(statusFromQuery(listingQuery))
  const [wardFilter, setWardFilter] = useState(listingQuery?.phuong ?? 'all')
  const [syncedQuery, setSyncedQuery] = useState(listingQuery)
  const [menuOpen, setMenuOpen] = useState(false)
  // Links from the landing page carry their filters in the URL; a new URL resets the lookup filters.
  if (listingQuery !== syncedQuery && JSON.stringify(listingQuery) !== JSON.stringify(syncedQuery)) {
    setSyncedQuery(listingQuery)
    if (listingQuery) {
      setQuery(listingQuery.q ?? '')
      setStatusFilter(statusFromQuery(listingQuery))
      setWardFilter(listingQuery.phuong ?? 'all')
    }
  }
  const urlFilters = LISTING_URL_FILTERS
    .filter(({ key }) => listingQuery?.[key])
    .map((filter) => ({ ...filter, value: listingQuery[filter.key] }))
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
  const visibleItems = useMemo(() => allItems.filter((item) => (statusFilter === 'all'
      || (statusFilter === 'registrable' && item.kind === 'registrable')
      || (statusFilter === 'active' && item.kind === 'listing' && isActivePublicListing(item)))
    && (wardFilter === 'all' || item.ward === wardFilter)
    && matchesMarketFilter({ ...item, propertyType: item.propertyType ?? item.type }, {
      district: listingQuery?.['khu-vuc'],
      propertyType: listingQuery?.loai,
      band: listingQuery?.gia,
    })
    && (!normalizedQuery || item.searchText.includes(normalizedQuery))), [allItems, listingQuery, normalizedQuery, statusFilter, wardFilter])
  const visibleRegistrable = visibleItems.filter(({ kind }) => kind === 'registrable')

  const normalizedAppQuery = normalizeText(appQuery).trim()
  const roleGroups = useMemo(() => APP_GROUPS.filter((group) => !group.roles || group.roles.includes(account?.roleId)), [account?.roleId])
  const matchingGroups = useMemo(() => roleGroups
    .filter((group) => groupFilter === 'all' || group.id === groupFilter)
    .map((group) => ({
      ...group,
      apps: normalizedAppQuery
        ? group.apps.filter((app) => normalizeText(`${app.name} ${app.description} ${group.label}`).includes(normalizedAppQuery))
        : group.apps,
    }))
    .filter((group) => group.apps.length), [groupFilter, normalizedAppQuery, roleGroups])
  const matchCount = matchingGroups.reduce((total, group) => total + group.apps.length, 0)
  const canCollapse = !normalizedAppQuery && matchingGroups.some((group) => group.apps.length > COLLAPSED_PER_GROUP)
  const showAll = expanded || !canCollapse
  const hiddenCount = showAll ? 0 : matchingGroups.reduce((total, group) => total + Math.max(0, group.apps.length - COLLAPSED_PER_GROUP), 0)

  const isListingsView = view === 'listings'
  const isPublicHome = view === 'home'
  const showAppSearch = view === 'portal'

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
    if (urlFilters.length) onNavigate('#/tin-ban')
  }

  function removeUrlFilter(key) {
    const next = new URLSearchParams(Object.entries(listingQuery ?? {}).filter(([name]) => name !== key))
    onNavigate(next.size ? `#/tin-ban?${next}` : '#/tin-ban')
  }

  // Section links scroll in place on the landing page and open it at that section elsewhere.
  function openSection(event, sectionId) {
    setMenuOpen(false)
    if (!isPublicHome) return
    const target = document.getElementById(`muc-${sectionId}`)
    if (!target) return
    event.preventDefault()
    target.scrollIntoView({ behavior: preferredScrollBehavior(), block: 'start' })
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
        <div className={`landing-v5-container landing-portal-header${account ? '' : ' is-public'}${showAppSearch ? '' : ' no-search'}`}>
          <button
            className="landing-v5-brand"
            type="button"
            onClick={() => (isPublicHome ? window.scrollTo({ top: 0, behavior: preferredScrollBehavior() }) : onOpenHome())}
            aria-label="Về trang chủ HNRE"
          >
            <BrandMark inverse ariaLabel="HNRE" />
          </button>
          {account ? (
            <nav aria-label="Điều hướng trang chủ">
              <a href="#/" aria-current={isPublicHome ? 'page' : undefined} data-testid="nav-home">Trang chủ</a>
              <a href={appsHash} aria-current={view === 'portal' ? 'page' : undefined} data-testid="nav-apps">Ứng dụng của tôi</a>
            </nav>
          ) : (
            <nav id="landing-public-nav" className={menuOpen ? 'is-open' : undefined} aria-label="Điều hướng chính" data-testid="public-nav">
              <a href="#/tin-ban" aria-current={isListingsView ? 'page' : undefined} onClick={() => setMenuOpen(false)} data-testid="nav-listings">
                <MagnifyingGlass weight="bold" aria-hidden="true" /> Tra cứu bất động sản
              </a>
              <a href="#/?muc=hanh-trinh" onClick={(event) => openSection(event, 'hanh-trinh')} data-testid="nav-guide">Hướng dẫn</a>
            </nav>
          )}
          {showAppSearch ? (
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
          ) : null}
          <div className="landing-portal-utilities">
            {account ? (
            <>
            <button type="button" className="landing-portal-icon-button dash-bell" onClick={() => onNavigate(`#/vai-tro/${account.roleId}/thong-bao`)} aria-label={`Thông báo, ${accountSummary.unread} chưa đọc`} title="Thông báo" data-testid="header-notifications">
              <Bell aria-hidden="true" />
              {accountSummary.unread ? <span className="landing-v5-unread" aria-hidden="true">{accountSummary.unread}</span> : null}
            </button>
            </>
            ) : null}
            {account ? (
              <div className="landing-portal-session" data-testid="header-account">
                <button type="button" className="landing-portal-session__workspace" onClick={onOpenWorkspace} title={`Không gian làm việc · ${account.displayName}`} data-testid="header-workspace">
                  <span className="landing-portal-avatar" aria-hidden="true">{initials(account.displayName)}</span>
                  <span className="landing-portal-session__name">
                    <strong>{account.displayName}</strong>
                    <small>{account.memberCode}</small>
                  </span>
                </button>
                <button type="button" className="landing-portal-icon-button" onClick={onLogout} aria-label="Đăng xuất" title="Đăng xuất" data-testid="logout">
                  <SignOut aria-hidden="true" />
                </button>
              </div>
            ) : (
              <>
                <button type="button" className="landing-v5-demo-trigger landing-portal-login" onClick={() => onLogin()} aria-label="Đăng nhập" data-testid="header-login">
                  <SignIn weight="bold" aria-hidden="true" /> <span>Đăng nhập</span>
                </button>
                <button
                  type="button"
                  className="landing-portal-icon-button landing-public-menu-toggle"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-expanded={menuOpen}
                  aria-controls="landing-public-nav"
                  aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
                  data-testid="menu-toggle"
                >
                  {menuOpen ? <X aria-hidden="true" /> : <List aria-hidden="true" />}
                </button>
              </>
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
            <p className="landing-v5-listings-lede">Chỉ hiển thị trường dữ liệu được phép công khai: Mã định danh BĐS, Mã rao bán, thông tin Tin bán và nguồn dữ liệu.</p>
          </div>

          <div className="landing-v5-container landing-v5-listings-body">
            <div className="landing-portal-panel">
              <div className="landing-v5-listings-toolbar">
                <form className="landing-v5-search" role="search" onSubmit={(event) => event.preventDefault()}>
                  <MagnifyingGlass aria-hidden="true" />
                  <label className="sr-only" htmlFor="landing-v5-search-input">Tìm theo Mã định danh BĐS, Mã rao bán, tên Tin bán hoặc địa điểm</label>
                  <input
                    ref={searchInputRef}
                    id="landing-v5-search-input"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Tìm Mã định danh BĐS, Mã rao bán, tên Tin bán hoặc địa điểm…"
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

              {urlFilters.length ? (
                <ul className="landing-v5-active-filters" aria-label="Bộ lọc từ trang chủ" data-testid="listing-url-filters">
                  {urlFilters.map((filter) => (
                    <li key={filter.key}>
                      <span>{filter.label}: {filter.format(filter.value)}</span>
                      <button type="button" onClick={() => removeUrlFilter(filter.key)} aria-label={`Bỏ lọc ${filter.label} ${filter.format(filter.value)}`} data-testid={`remove-filter-${filter.key}`}>
                        <X aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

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
                  <p>Thử lại bằng Mã định danh BĐS, Mã rao bán, tên Tin bán, địa điểm hoặc bỏ bớt bộ lọc.</p>
                  <button type="button" onClick={resetListingFilters}>Xem tất cả Tin bán</button>
                </div>
              )}
            </div>

            <aside className="landing-v5-privacy-note">
              <ShieldCheck weight="duotone" aria-hidden="true" />
              <div><strong>Dữ liệu công khai</strong><p>Thông tin về các bên, hợp đồng, Mã định danh giao dịch, hồ sơ Thuế và trạng thái xử lý không xuất hiện trên trang công khai.</p></div>
            </aside>
          </div>
        </section>
        ) : isPublicHome ? (
          <PublicHome
            listings={publicListings}
            onNavigate={onNavigate}
            onLogin={onLogin}
          />
        ) : view === 'article' ? (
          <ArticleView articleId={articleId} />
        ) : view === 'articles' ? (
          <ArticleList />
        ) : (
          <>
        <div className="landing-v5-container landing-portal-intro">
          <p className="landing-v5-eyebrow"><span /> {account ? 'Ứng dụng của tôi' : 'Cổng ứng dụng HNRE'}</p>
          <h1 data-testid="portal-greeting">{account ? `Chào ${account.displayName}` : 'Hạ tầng giao dịch Bất động sản Hà Nội'}</h1>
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
              {[{ id: 'all', label: 'Tất cả' }, ...roleGroups].map((group) => (
                <button
                  type="button"
                  key={group.id}
                  aria-pressed={groupFilter === group.id}
                  onClick={() => setGroupFilter(group.id)}
                  data-testid={`app-filter-${group.id}`}
                >
                  {group.filterLabel ?? group.label}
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
            <Panel id="dash-guides" title="Báo cáo, tin tức và hướng dẫn" testId="portal-guides">
              <GuideCards articles={PORTAL_ARTICLES} onOpen={(article) => onNavigate(article.href)} />
            </Panel>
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

      {account ? (
        <footer className="landing-v5-footer">
          <div className="landing-v5-container">
            <BrandMark compact ariaLabel="HNRE" />
            <p>Hồ sơ Bất động sản cho một thị trường có thể truy vết.</p>
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: preferredScrollBehavior() })}>Về đầu trang</button>
          </div>
        </footer>
      ) : <PublicFooter onLogin={onLogin} />}
    </div>
  )
}

export default LandingPage
