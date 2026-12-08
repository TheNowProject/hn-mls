import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Buildings,
  CalendarCheck,
  ChartBar,
  ChartLineUp,
  CheckCircle,
  ClockCounterClockwise,
  Compass,
  FolderOpen,
  Handshake,
  House,
  Info,
  MagnifyingGlass,
  MapPin,
  Newspaper,
  Path,
  ShieldCheck,
  SignIn,
  TreeStructure,
} from '@phosphor-icons/react'
import BrandMark from './BrandMark.jsx'
import PublicListingCard from './PublicListingCard.jsx'
import { EXTERNAL_SYSTEMS } from '../demo/appCatalog.js'
import { isActivePublicListing, summarizeMarket } from '../demo/publicMarket.js'
import { ARTICLE_AUTHOR, ARTICLE_CATEGORIES, ARTICLE_DATE, PUBLIC_ARTICLES, findArticle } from '../demo/publicArticles.js'
import '../styles/public-home.css'

// Sign-in continuation tokens understood by App: the signed-in role's workspace or its inbox.
const RETURN_WORKSPACE = 'khong-gian-lam-viec'
const RETURN_NOTIFICATIONS = 'thong-bao'
const ACTIVE_LISTINGS_HASH = '#/tin-ban?trang-thai=dang-ban'
const TUTORIAL_URL = '/demo/vmls/'
const FEATURED_LISTING_LIMIT = 6

const PERSONAS = Object.freeze([
  {
    id: 'buyer',
    icon: MagnifyingGlass,
    title: 'Tôi muốn mua',
    points: ['Tìm Tin bán đang chào bán.', 'Xem thông tin và nguồn dữ liệu của từng Tin bán.', 'Kết nối Môi giới, đề nghị lịch xem.'],
    cta: 'Tìm Tin bán',
    action: { href: ACTIVE_LISTINGS_HASH },
  },
  {
    id: 'seller',
    icon: House,
    title: 'Tôi muốn bán',
    points: ['Theo dõi hồ sơ Bất động sản của bạn.', 'Xác nhận quyền đại diện và thông tin được chia sẻ.', 'Theo dõi Tin bán và tiến độ giao dịch.'],
    cta: 'Đăng nhập để theo dõi hồ sơ',
    action: { login: RETURN_WORKSPACE },
  },
  {
    id: 'agent',
    icon: Handshake,
    title: 'Tôi là môi giới',
    points: ['Truy cập ứng dụng nghiệp vụ.', 'Quản lý quyền đại diện và Tin bán.', 'Lập báo cáo NCTT và theo dõi hồ sơ.'],
    cta: 'Mở cổng ứng dụng',
    action: { href: '#/ung-dung' },
  },
])

const JOURNEY_STEPS = Object.freeze([
  { icon: MagnifyingGlass, title: 'Tra cứu hồ sơ', text: 'Tìm Bất động sản theo NPID, PLID hoặc khu vực và xem nguồn của từng thông tin.' },
  { icon: Handshake, title: 'Kết nối môi giới', text: 'Người bán giao quyền đại diện cho Môi giới; người mua liên hệ qua Môi giới của Tin bán.' },
  { icon: ShieldCheck, title: 'Xác nhận thông tin', text: 'Người bán xác nhận quyền đại diện và chọn thông tin được chia sẻ trước khi đăng Tin bán.' },
  { icon: Path, title: 'Theo dõi giao dịch', text: 'Sau khi công chứng, các bên theo dõi hồ sơ giao dịch qua từng mốc Thuế và đăng ký đất đai.' },
])

const SERVICES = Object.freeze([
  { id: 'living-registry', icon: TreeStructure, name: 'Hồ sơ Bất động sản', description: 'Xem một hồ sơ nối Bất động sản, Tin bán và Giao dịch của bạn.', access: 'Cần đăng nhập', login: RETURN_WORKSPACE },
  { id: 'property-history', icon: ClockCounterClockwise, name: 'Lịch sử thông tin được phép xem', description: 'Xem lịch sử chuyển nhượng và thế chấp theo đúng phạm vi tài khoản.', access: 'Cần đăng nhập', login: RETURN_WORKSPACE },
  { id: 'nctt-report', icon: ChartLineUp, name: 'Báo cáo nghiên cứu thị trường', description: 'Môi giới lập báo cáo NCTT từ Tin bán được đại diện để tư vấn giá.', access: 'Dành cho Môi giới', login: '#/vai-tro/agent/cma' },
  { id: 'showings', icon: CalendarCheck, name: 'Lịch xem bất động sản', description: 'Điều phối lịch xem và phản hồi sau buổi xem.', access: 'Bản giới thiệu', intro: true },
  { id: 'transaction-dossier', icon: FolderOpen, name: 'Hồ sơ giao dịch', description: 'Theo dõi một hồ sơ cho mỗi giao dịch, mở theo phạm vi của bạn.', access: 'Cần đăng nhập', login: RETURN_WORKSPACE },
  { id: 'notifications', icon: Bell, name: 'Thông báo và việc cần làm', description: 'Nhận yêu cầu xác nhận, nghĩa vụ Thuế và việc cần làm tiếp theo.', access: 'Cần đăng nhập', login: RETURN_NOTIFICATIONS },
])

const dateFormatter = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' })
const timeFormatter = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' })

function formatDate(value) {
  const parsed = value ? new Date(value) : null
  return parsed && !Number.isNaN(parsed.getTime()) ? dateFormatter.format(parsed) : null
}

function formatTime(value) {
  const parsed = value ? new Date(value) : null
  return parsed && !Number.isNaN(parsed.getTime()) ? timeFormatter.format(parsed) : null
}

function listingsHash(params) {
  const search = new URLSearchParams(Object.entries(params).filter(([, value]) => value && value !== 'all'))
  return `#/tin-ban?${search.toString()}`
}

function percent(count, total) {
  return total ? Math.round((count / total) * 100) : 0
}

function SectionHeading({ id, eyebrow, title, children }) {
  return (
    <div className="landing-home-heading">
      <div>
        <p className="landing-v5-eyebrow"><span /> {eyebrow}</p>
        <h2 id={id}>{title}</h2>
      </div>
      {children ? <p>{children}</p> : null}
    </div>
  )
}

function HeroPreview({ listing }) {
  if (!listing) {
    return (
      <aside className="landing-portal-panel landing-home-preview" aria-label="Xem trước hồ sơ công khai" data-testid="hero-preview">
        <div className="landing-v5-empty">
          <TreeStructure aria-hidden="true" />
          <h3>Chưa có Tin bán công khai để xem trước</h3>
          <p>Hồ sơ xem trước sẽ hiện khi có Tin bán đang chào bán.</p>
        </div>
      </aside>
    )
  }
  const timeline = [
    { label: 'Hồ sơ Bất động sản', detail: `${listing.propertyId ?? 'Chưa cấp NPID'} · định danh giữ nguyên qua mọi lần bán` },
    { label: `Tin bán phát hành trên ${listing.source.name}`, detail: `${listing.listingId} · phiên bản ${listing.source.version}` },
    { label: 'HNRE nhận bản ghi nguồn', detail: listing.source.updatedAt },
    { label: listing.status ?? 'Chưa rõ trạng thái', detail: 'Trạng thái Tin bán hiện tại', current: true },
  ]
  return (
    <aside className="landing-portal-panel landing-home-preview" aria-labelledby="landing-home-preview-title" data-testid="hero-preview">
      <header className="landing-home-preview__header">
        <span className="landing-v5-listing-kind">Xem trước hồ sơ công khai</span>
        <ShieldCheck weight="duotone" aria-label="Dữ liệu công khai có nguồn" />
      </header>
      <h2 id="landing-home-preview-title">{listing.title}</h2>
      <p className="landing-home-preview__location"><MapPin aria-hidden="true" /> {listing.location}</p>
      <dl className="landing-v5-identifiers" aria-label="Định danh công khai">
        <div><dt>NPID</dt><dd>{listing.propertyId ?? 'Chưa cấp'}</dd></div>
        <div><dt>PLID</dt><dd>{listing.listingId}</dd></div>
      </dl>
      <dl className="landing-home-preview__facts">
        <div><dt>Giá chào</dt><dd>{listing.askingPriceDisplay}</dd></div>
        <div><dt>Diện tích</dt><dd>{listing.areaLabel ?? 'Chưa có'}</dd></div>
        <div><dt>Loại hình</dt><dd>{listing.propertyType}</dd></div>
      </dl>
      <ol className="landing-home-timeline" aria-label="Tiến độ công khai của hồ sơ">
        {timeline.map((item) => (
          <li key={item.label} className={item.current ? 'is-current' : undefined}>
            <strong>{item.label}</strong>
            <span>{item.detail}</span>
          </li>
        ))}
      </ol>
      <a className="landing-home-link" href={listingsHash({ q: listing.listingId })}>
        Xem Tin bán này trong Tra cứu <ArrowRight weight="bold" aria-hidden="true" />
      </a>
    </aside>
  )
}

function Hero({ listing, onNavigate, onExplore }) {
  const [query, setQuery] = useState('')
  return (
    <section id="muc-gioi-thieu" className="landing-home-hero" aria-labelledby="landing-home-title">
      <div className="landing-v5-container landing-home-hero__grid">
        <div className="landing-home-hero__copy">
          <p className="landing-v5-eyebrow"><span /> Hạ tầng giao dịch Bất động sản Hà Nội</p>
          <h1 id="landing-home-title">Hiểu rõ bất động sản.<br />Theo dõi từng bước giao dịch.</h1>
          <p className="landing-home-lede">Tra cứu thông tin có nguồn, kết nối môi giới và theo dõi hồ sơ bất động sản trên HNRE.</p>
          <form
            className="landing-home-hero__form"
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              onNavigate(query.trim() ? listingsHash({ q: query.trim() }) : '#/tin-ban')
            }}
          >
            <div className="landing-v5-search">
              <MagnifyingGlass aria-hidden="true" />
              <label className="sr-only" htmlFor="landing-home-search">Tìm theo NPID, PLID, tên Tin bán hoặc khu vực</label>
              <input
                id="landing-home-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm NPID, PLID, tên Tin bán hoặc khu vực…"
                autoComplete="off"
                data-testid="home-search"
              />
            </div>
            <div className="landing-home-actions">
              <button type="submit" className="landing-portal-primary" data-testid="hero-search">
                <MagnifyingGlass weight="bold" aria-hidden="true" /> Tra cứu bất động sản
              </button>
              <button type="button" className="landing-home-secondary" onClick={onExplore} data-testid="hero-explore">
                <Compass weight="bold" aria-hidden="true" /> Khám phá HNRE
              </button>
            </div>
          </form>
        </div>
        <HeroPreview listing={listing} />
      </div>
    </section>
  )
}

function Personas({ onNavigate, onLogin }) {
  return (
    <section id="muc-danh-cho-ban" className="landing-home-section" aria-labelledby="landing-home-personas">
      <div className="landing-v5-container">
        <SectionHeading id="landing-home-personas" eyebrow="HNRE dành cho bạn" title="Bắt đầu từ vai trò của bạn">
          Người mua và khách chưa đăng nhập đọc được dữ liệu công khai. Người bán và Môi giới dùng tài khoản được cấp sẵn trong bản demo.
        </SectionHeading>
        <div className="landing-home-personas">
          {PERSONAS.map(({ id, icon: Icon, title, points, cta, action }) => (
            <article key={id} className="landing-portal-panel landing-home-persona" data-testid={`persona-${id}`}>
              <span className="landing-portal-tile__icon" aria-hidden="true"><Icon weight="duotone" /></span>
              <h3>{title}</h3>
              <ul>
                {points.map((point) => <li key={point}><CheckCircle weight="fill" aria-hidden="true" /> {point}</li>)}
              </ul>
              <button
                type="button"
                className="landing-home-secondary"
                onClick={() => (action.login ? onLogin(action.login) : onNavigate(action.href))}
                data-testid={`persona-${id}-cta`}
              >
                {action.login ? <SignIn weight="bold" aria-hidden="true" /> : null} {cta} {action.login ? null : <ArrowRight weight="bold" aria-hidden="true" />}
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function BarTooltip({ title, lines }) {
  return (
    <span className="landing-home-tooltip" role="presentation">
      <strong>{title}</strong>
      {lines.map((line) => <span key={line}>{line}</span>)}
    </span>
  )
}

function Market({ listings, onNavigate }) {
  const [district, setDistrict] = useState('all')
  const [propertyType, setPropertyType] = useState('all')
  const summary = useMemo(() => summarizeMarket(listings, { district, propertyType }), [district, listings, propertyType])
  const maxArea = Math.max(1, ...summary.areaGroups.map(({ count }) => count))
  const maxBand = Math.max(1, ...summary.priceBands.map(({ count }) => count))
  const latestDate = formatDate(summary.latestUpdate)
  const areaUnit = summary.areaGroupBy === 'ward' ? 'Phường/Xã' : 'Quận/Huyện'
  const hasSupply = summary.districtOptions.length > 0
  const filterLabel = [district !== 'all' ? district : 'Tất cả khu vực', propertyType !== 'all' ? propertyType : 'Tất cả loại hình'].join(' · ')

  function openArea(label) {
    onNavigate(listingsHash({
      'trang-thai': 'dang-ban',
      'khu-vuc': summary.areaGroupBy === 'ward' ? district : label,
      phuong: summary.areaGroupBy === 'ward' ? label : null,
      loai: propertyType,
    }))
  }

  return (
    <section id="muc-thi-truong" className="landing-home-section landing-home-market" aria-labelledby="landing-home-market-title">
      <div className="landing-v5-container">
        <SectionHeading id="landing-home-market-title" eyebrow="Thị trường Hà Nội" title="Thị trường trên HNRE">
          Số liệu đếm Tin bán công khai đang chào bán trên HNRE. Bất động sản chưa chào bán không được tính vào nguồn cung.
        </SectionHeading>

        <div className="landing-portal-panel">
          <div className="landing-home-market__filters">
            <label className="landing-v5-ward-filter">
              <span>Khu vực</span>
              <select value={district} onChange={(event) => setDistrict(event.target.value)} data-testid="market-district">
                <option value="all">Tất cả Quận/Huyện</option>
                {summary.districtOptions.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            <div className="landing-portal-filters" role="group" aria-label="Lọc theo loại hình">
              {[{ id: 'all', label: 'Tất cả loại hình' }, ...summary.typeOptions.map((option) => ({ id: option, label: option }))].map((option) => (
                <button key={option.id} type="button" aria-pressed={propertyType === option.id} onClick={() => setPropertyType(option.id)} data-testid={`market-type-${option.id === 'all' ? 'all' : option.id}`}>
                  {option.label}
                </button>
              ))}
            </div>
            <span className="landing-portal-sample is-external">Dữ liệu minh họa (demo)</span>
          </div>

          <dl className="landing-home-metrics" data-testid="market-metrics">
            <div>
              <dt>Tin bán công khai đang bán</dt>
              <dd data-testid="metric-active">{summary.total}</dd>
              <small>Có PLID và trạng thái Đang bán</small>
            </div>
            <div>
              <dt>Khu vực có Tin bán</dt>
              <dd data-testid="metric-areas">{summary.districtCount}</dd>
              <small>{summary.districtCount} Quận/Huyện · {summary.wardCount} Phường/Xã</small>
            </div>
            <div>
              <dt>Loại hình đang có</dt>
              <dd data-testid="metric-types">{summary.typeCount}</dd>
              <small>{propertyType !== 'all' ? propertyType : summary.typeOptions.join(', ') || 'Chưa có'}</small>
            </div>
            <div>
              <dt>Cập nhật dữ liệu gần nhất</dt>
              <dd className="is-date" data-testid="metric-updated">{latestDate ?? 'Chưa có'}</dd>
              <small>{summary.latestUpdate ? `Lúc ${formatTime(summary.latestUpdate)} · giờ Hà Nội` : 'Chưa có thời điểm nhận dữ liệu'}</small>
            </div>
          </dl>

          {!hasSupply ? (
            <div className="landing-v5-empty" data-testid="market-empty">
              <ChartBar aria-hidden="true" />
              <h3>Chưa có Tin bán công khai đang bán</h3>
              <p>Biểu đồ sẽ hiện khi có Tin bán đủ điều kiện công khai.</p>
            </div>
          ) : summary.total === 0 ? (
            <div className="landing-v5-empty" data-testid="market-empty">
              <ChartBar aria-hidden="true" />
              <h3>Chưa có Tin bán phù hợp bộ lọc</h3>
              <p>{filterLabel} chưa có Tin bán đang chào bán.</p>
              <button type="button" onClick={() => { setDistrict('all'); setPropertyType('all') }}>Bỏ bộ lọc</button>
            </div>
          ) : (
            <div className="landing-home-charts">
              <figure className="landing-home-chart" aria-labelledby="chart-area-title">
                <figcaption>
                  <strong id="chart-area-title">Số Tin bán theo {areaUnit}</strong>
                  <span>{filterLabel} · {summary.total} Tin bán. Bấm vào một cột để mở danh sách.</span>
                </figcaption>
                <ul className="landing-home-hbars" data-testid="chart-area">
                  {summary.areaGroups.map(({ label, count }) => (
                    <li key={label}>
                      <button
                        type="button"
                        onClick={() => openArea(label)}
                        aria-label={`${label}: ${count} Tin bán, ${percent(count, summary.total)}% của ${summary.total} Tin bán. Mở danh sách.`}
                        data-testid={`chart-area-${label}`}
                      >
                        <span className="landing-home-hbars__label">{label}</span>
                        <span className="landing-home-hbars__track"><span style={{ width: `${(count / maxArea) * 100}%` }} /></span>
                        <span className="landing-home-hbars__value">{count}</span>
                        <BarTooltip title={`${label} · ${areaUnit}`} lines={[`${count} Tin bán đang bán`, `${percent(count, summary.total)}% số Tin bán đang lọc`, `Số mẫu: ${summary.total} Tin bán`]} />
                      </button>
                    </li>
                  ))}
                </ul>
              </figure>

              <figure className="landing-home-chart" aria-labelledby="chart-price-title">
                <figcaption>
                  <strong id="chart-price-title">Phân bố Tin bán theo khoảng giá chào</strong>
                  <span>Đơn vị: số Tin bán; giá chào tính bằng tỷ đồng. {summary.pricedCount} Tin bán có giá.</span>
                </figcaption>
                <div className="landing-home-vbars" data-testid="chart-price">
                  <span className="landing-home-vbars__axis" aria-hidden="true">Số Tin bán</span>
                  {summary.priceBands.map((band) => (
                    <button
                      key={band.id}
                      type="button"
                      disabled={!band.count}
                      onClick={() => onNavigate(listingsHash({ 'trang-thai': 'dang-ban', 'khu-vuc': district, loai: propertyType, gia: band.id }))}
                      aria-label={`Giá chào ${band.label}: ${band.count} Tin bán, ${percent(band.count, summary.pricedCount)}% của ${summary.pricedCount} Tin bán có giá.${band.count ? ' Mở danh sách.' : ''}`}
                      data-testid={`chart-price-${band.id}`}
                    >
                      <span className="landing-home-vbars__value">{band.count}</span>
                      <span className="landing-home-vbars__track"><span style={{ height: `${(band.count / maxBand) * 100}%` }} /></span>
                      <span className="landing-home-vbars__label">{band.label}</span>
                      <BarTooltip title={`Giá chào ${band.label} đồng`} lines={[`${band.count} Tin bán`, `${percent(band.count, summary.pricedCount)}% số Tin bán có giá`, `Số mẫu: ${summary.pricedCount} Tin bán có giá`]} />
                    </button>
                  ))}
                </div>
                {summary.missingPriceCount ? <p className="landing-home-chart__note">{summary.missingPriceCount} Tin bán chưa có giá chào nên không tính vào biểu đồ này.</p> : null}
              </figure>
            </div>
          )}

          <p className="landing-home-source" data-testid="market-source">
            <Info weight="fill" aria-hidden="true" />
            <span>
              Nguồn: Tin bán công khai trên HNRE, dữ liệu HouseNow trong ảnh chụp cấu hình sẵn của bản demo.
              {latestDate ? ` Kỳ dữ liệu: ảnh chụp ngày ${latestDate}.` : ''} HNRE chưa có chuỗi dữ liệu theo thời gian nên chưa hiển thị xu hướng hay lịch sử giá.
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}

function FeaturedListings({ listings, onNavigate }) {
  return (
    <section id="muc-tin-ban" className="landing-home-section" aria-labelledby="landing-home-listings-title">
      <div className="landing-v5-container">
        <SectionHeading id="landing-home-listings-title" eyebrow="Tra cứu công khai" title="Tin bán công khai">
          Tin bán đang chào bán và được phép công khai, cùng dữ liệu với trang Tra cứu bất động sản.
        </SectionHeading>
        {listings.length ? (
          <div className="landing-v5-listing-grid landing-home-listings" data-testid="home-listings">
            {listings.map((listing) => <PublicListingCard key={listing.key} listing={listing} />)}
          </div>
        ) : (
          <div className="landing-v5-empty">
            <MagnifyingGlass aria-hidden="true" />
            <h3>Chưa có Tin bán công khai đang chào bán</h3>
            <p>Tin bán sẽ hiện ở đây sau khi được phát hành.</p>
          </div>
        )}
        <div className="landing-home-center">
          <button type="button" className="landing-portal-more" onClick={() => onNavigate(ACTIVE_LISTINGS_HASH)} data-testid="home-all-listings">
            Xem tất cả Tin bán <ArrowRight weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}

function Journey() {
  return (
    <section id="muc-hanh-trinh" className="landing-home-section" aria-labelledby="landing-home-journey-title">
      <div className="landing-v5-container">
        <SectionHeading id="landing-home-journey-title" eyebrow="Hướng dẫn" title="Hành trình trên HNRE">
          Bốn bước của hành trình sản phẩm trong bản demo. Đây không phải quy trình pháp lý bắt buộc.
        </SectionHeading>
        <ol className="landing-home-steps">
          {JOURNEY_STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="landing-portal-panel">
              <span className="landing-home-steps__number">Bước {index + 1}</span>
              <span className="landing-portal-tile__icon" aria-hidden="true"><Icon weight="duotone" /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <div className="landing-home-center">
          <a className="landing-portal-more" href={TUTORIAL_URL} data-testid="journey-tutorial">
            Xem hướng dẫn hành trình <ArrowRight weight="bold" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  )
}

function Services({ appCount, onLogin, onIntro, onNavigate }) {
  return (
    <section id="muc-dich-vu" className="landing-home-section" aria-labelledby="landing-home-services-title">
      <div className="landing-v5-container">
        <SectionHeading id="landing-home-services-title" eyebrow="Dịch vụ nổi bật" title="Dịch vụ trên HNRE">
          Các dịch vụ cần đăng nhập sẽ mở tiếp đúng nơi bạn chọn sau khi đăng nhập.
        </SectionHeading>
        <ul className="landing-portal-grid landing-home-services">
          {SERVICES.map((service) => {
            const Icon = service.icon
            return (
              <li key={service.id}>
                <button
                  type="button"
                  className="landing-portal-tile"
                  onClick={() => (service.intro ? onIntro() : onLogin(service.login))}
                  data-testid={`service-${service.id}`}
                >
                  <span className="landing-portal-tile__icon" aria-hidden="true"><Icon weight="duotone" /></span>
                  <strong>{service.name}</strong>
                  <small>{service.description}</small>
                  <span className={`landing-portal-sample${service.intro ? ' is-external' : ''}`}>{service.access}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <div className="landing-home-center">
          <button type="button" className="landing-home-secondary" onClick={() => onNavigate('#/ung-dung')} data-testid="services-portal">
            Xem đủ {appCount} ứng dụng cho Môi giới và hội viên <ArrowRight weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}

function categoryLabel(categoryId) {
  return ARTICLE_CATEGORIES.find(({ id }) => id === categoryId)?.label ?? 'Thông tin'
}

function ArticleMedia({ article, large = false }) {
  if (article.image) {
    return <img className="landing-home-article-card__image" src={article.image.src} alt={article.image.alt} loading="lazy" />
  }
  const Icon = article.category === 'thi-truong' ? ChartBar : article.category === 'khu-vuc' ? MapPin : Newspaper
  return (
    <span className={`landing-home-article-card__placeholder${large ? ' is-large' : ''}`} aria-hidden="true">
      <Icon weight="duotone" />
    </span>
  )
}

function ArticleCard({ article, featured = false }) {
  return (
    <a className={`landing-home-article-card${featured ? ' is-featured' : ''}`} href={`#/kien-thuc/${article.id}`} data-testid={`article-${article.id}`}>
      <ArticleMedia article={article} large={featured} />
      <span className="landing-home-article-card__body">
        <span className="landing-home-article-card__tags">
          <span className="landing-portal-sample">{categoryLabel(article.category)}</span>
          <span className="landing-portal-sample is-external">Nội dung minh họa</span>
        </span>
        <strong>{article.title}</strong>
        <span className="landing-home-article-card__summary">{article.summary}</span>
        <span className="landing-home-article-card__meta">{ARTICLE_AUTHOR} · {formatDate(ARTICLE_DATE)}</span>
      </span>
    </a>
  )
}

function Knowledge() {
  const [category, setCategory] = useState('all')
  const articles = PUBLIC_ARTICLES.filter((article) => article.category !== 'thong-tin'
    && (category === 'all' || article.category === category))
  // Lead with an article that has an image; the rest follow in catalog order.
  const featured = articles.find((article) => article.image) ?? articles[0]
  const rest = articles.filter((article) => article !== featured)
  return (
    <section id="muc-kien-thuc" className="landing-home-section" aria-labelledby="landing-home-news-title">
      <div className="landing-v5-container">
        <SectionHeading id="landing-home-news-title" eyebrow="Tin tức và kiến thức" title="Kiến thức về giao dịch trên HNRE">
          Bài hướng dẫn do bản demo HNRE biên soạn để minh họa; không phải tin thời sự hay văn bản chính sách.
        </SectionHeading>
        <div className="landing-portal-filters" role="group" aria-label="Lọc theo nhóm nội dung">
          {[{ id: 'all', label: 'Tất cả' }, ...ARTICLE_CATEGORIES].map((option) => (
            <button key={option.id} type="button" aria-pressed={category === option.id} onClick={() => setCategory(option.id)} data-testid={`news-filter-${option.id}`}>
              {option.label}
            </button>
          ))}
        </div>
        <div className="landing-home-news" data-testid="home-news">
          {featured ? <ArticleCard article={featured} featured /> : null}
          <div className="landing-home-news__list">
            {rest.slice(0, 3).map((article) => <ArticleCard key={article.id} article={article} />)}
          </div>
        </div>
      </div>
    </section>
  )
}

function FinalCta({ onNavigate, onLogin }) {
  return (
    <section className="landing-home-final" aria-labelledby="landing-home-final-title">
      <div className="landing-v5-container landing-home-final__inner">
        <div>
          <h2 id="landing-home-final-title">Bắt đầu hành trình bất động sản của bạn cùng HNRE</h2>
          <p>HNRE chưa mở tự đăng ký. Bản demo dùng tài khoản được cấp sẵn cho Người bán, Người mua và Môi giới.</p>
        </div>
        <div className="landing-home-actions">
          <button type="button" className="landing-portal-primary" onClick={() => onNavigate(ACTIVE_LISTINGS_HASH)} data-testid="final-buy">
            <MagnifyingGlass weight="bold" aria-hidden="true" /> Tôi muốn mua
          </button>
          <button type="button" className="landing-home-secondary is-inverse" onClick={() => onLogin(RETURN_WORKSPACE)} data-testid="final-sell">
            <House weight="bold" aria-hidden="true" /> Tôi muốn bán
          </button>
        </div>
      </div>
    </section>
  )
}

/** Sections of the signed-out landing page, top to bottom below the header. */
export function PublicHome({ listings, appCount, onNavigate, onLogin, onIntro }) {
  const activeListings = useMemo(() => listings.filter(isActivePublicListing), [listings])
  const featured = activeListings.slice(0, FEATURED_LISTING_LIMIT)
  return (
    <>
      <Hero
        listing={featured[0] ?? null}
        onNavigate={onNavigate}
        onExplore={() => document.getElementById('muc-danh-cho-ban')?.scrollIntoView({ block: 'start' })}
      />
      <Personas onNavigate={onNavigate} onLogin={onLogin} />
      <Market listings={listings} onNavigate={onNavigate} />
      <FeaturedListings listings={featured} onNavigate={onNavigate} />
      <Journey />
      <Services appCount={appCount} onLogin={onLogin} onIntro={onIntro} onNavigate={onNavigate} />
      <Knowledge />
      <FinalCta onNavigate={onNavigate} onLogin={onLogin} />
    </>
  )
}

export function ArticleView({ articleId }) {
  const article = findArticle(articleId)
  if (!article) return null
  return (
    <div className="landing-v5-container landing-home-article-view">
      <a className="landing-home-link" href="#/?muc=kien-thuc"><ArrowLeft weight="bold" aria-hidden="true" /> Tin tức và kiến thức</a>
      <article className="landing-portal-panel" aria-labelledby="landing-article-title" data-testid="article-view">
        <p className="landing-v5-eyebrow"><span /> {categoryLabel(article.category)}</p>
        <h1 id="landing-article-title">{article.title}</h1>
        <p className="landing-home-article-view__meta">
          <span>{ARTICLE_AUTHOR}</span>
          <span>{formatDate(ARTICLE_DATE)}</span>
          <span className="landing-portal-sample is-external">Nội dung minh họa</span>
        </p>
        <p className="landing-home-article-view__summary">{article.summary}</p>
        {article.image ? (
          <figure>
            <img src={article.image.src} alt={article.image.alt} />
            <figcaption>{article.image.caption}</figcaption>
          </figure>
        ) : null}
        {article.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {article.links.length ? (
          <div className="landing-home-actions">
            {article.links.map((link) => (
              <a key={link.href} className="landing-home-secondary" href={link.href}>{link.label} <ArrowRight weight="bold" aria-hidden="true" /></a>
            ))}
          </div>
        ) : null}
      </article>
    </div>
  )
}

export function PublicFooter({ onLogin }) {
  return (
    <footer className="landing-v5-footer landing-home-footer">
      <div className="landing-v5-container landing-home-footer__grid">
        <div className="landing-home-footer__brand">
          <BrandMark compact ariaLabel="HNRE" />
          <p>Hạ tầng giao dịch Bất động sản Hà Nội. Hồ sơ Bất động sản cho một thị trường có thể truy vết.</p>
        </div>
        <nav aria-label="Thông tin HNRE">
          <h2>HNRE</h2>
          <a href="#/kien-thuc/gioi-thieu">Giới thiệu</a>
          <a href={TUTORIAL_URL}>Hướng dẫn và hỗ trợ</a>
          <a href="#/kien-thuc/nguon-du-lieu">Nguồn dữ liệu</a>
          <a href="#/kien-thuc/dieu-khoan-quyen-rieng-tu">Điều khoản và quyền riêng tư</a>
        </nav>
        <nav aria-label="Dành cho môi giới">
          <h2>Dành cho môi giới</h2>
          <a href="#/ung-dung">Cổng ứng dụng</a>
          <button type="button" onClick={() => onLogin()} data-testid="footer-login">Đăng nhập hội viên</button>
        </nav>
        <div className="landing-home-footer__systems">
          <h2>Hệ thống liên thông trong bản demo</h2>
          <ul>
            {EXTERNAL_SYSTEMS.map((system) => (
              <li key={system.id}><Buildings weight="duotone" aria-hidden="true" /> <span>{system.name}</span> <small>{system.mode}</small></li>
            ))}
          </ul>
          <p>Bản demo chỉ phát lại sự kiện hoặc ảnh chụp dữ liệu mẫu; chưa gọi API của hệ thống bên ngoài.</p>
        </div>
      </div>
      <div className="landing-v5-container landing-home-footer__bottom">
        <span>HNRE · Bản demo, dữ liệu minh họa</span>
        <button type="button" onClick={() => window.scrollTo({ top: 0 })}>Về đầu trang</button>
      </div>
    </footer>
  )
}
