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
import { housenowSearchUrl, isActivePublicListing, summarizeHousenowMarket } from '../demo/publicMarket.js'
import { HOUSENOW_CAPTURED_AT, HOUSENOW_DISTRICTS, HOUSENOW_SITE, HOUSENOW_TYPES } from '../demo/housenowMarketData.js'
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

function SectionHeading({ id, eyebrow, title, as: Heading = 'h2', children }) {
  return (
    <div className="landing-home-heading">
      <div>
        <p className="landing-v5-eyebrow"><span /> {eyebrow}</p>
        <Heading id={id}>{title}</Heading>
      </div>
      {children ? <p>{children}</p> : null}
    </div>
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

const NEWS_ARTICLES = PUBLIC_ARTICLES.filter((article) => article.category !== 'thong-tin')
const HERO_NEWS_COUNT = 3

/** The latest news and guides beside the hero copy: one lead article and two more. */
function HeroNews() {
  const [featured, ...rest] = NEWS_ARTICLES.slice(0, HERO_NEWS_COUNT)
  return (
    <aside id="muc-kien-thuc" className="landing-portal-panel landing-home-hero-news" aria-labelledby="landing-home-news-title" data-testid="home-news">
      <header className="landing-home-hero-news__header">
        <h2 id="landing-home-news-title"><Newspaper weight="duotone" aria-hidden="true" /> Tin tức và kiến thức</h2>
        <span className="landing-portal-sample is-external">Bài do bản demo biên soạn</span>
      </header>
      <ArticleCard article={featured} featured />
      <div className="landing-home-news__list">
        {rest.map((article) => <ArticleCard key={article.id} article={article} />)}
      </div>
      <a className="landing-home-link landing-home-hero-news__more" href="#/kien-thuc" data-testid="news-more">
        Xem thêm tin tức <ArrowRight weight="bold" aria-hidden="true" />
      </a>
    </aside>
  )
}

/** Every news article and guide, filterable by category. */
export function ArticleList() {
  const [category, setCategory] = useState('all')
  const articles = NEWS_ARTICLES.filter((article) => category === 'all' || article.category === category)
  return (
    <div className="landing-v5-container landing-home-article-list" data-testid="article-list">
      <a className="landing-home-link" href="#/"><ArrowLeft weight="bold" aria-hidden="true" /> Trang chủ</a>
      <SectionHeading id="landing-article-list-title" eyebrow="Bài do bản demo biên soạn" title="Tin tức và kiến thức" as="h1">
        Các bài do bản demo HNRE biên soạn để giải thích cách đọc dữ liệu và hành trình giao dịch. Không phải tin thời sự hay văn bản chính sách.
      </SectionHeading>
      <div className="landing-portal-filters" role="group" aria-label="Lọc theo nhóm nội dung">
        {[{ id: 'all', label: 'Tất cả' }, ...ARTICLE_CATEGORIES].map((option) => (
          <button key={option.id} type="button" aria-pressed={category === option.id} onClick={() => setCategory(option.id)} data-testid={`news-filter-${option.id}`}>
            {option.label}
          </button>
        ))}
      </div>
      <div className="landing-home-article-list__grid">
        {articles.map((article) => <ArticleCard key={article.id} article={article} featured />)}
      </div>
    </div>
  )
}

function Hero({ onNavigate, onExplore }) {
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
        <HeroNews />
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

const numberFormatter = new Intl.NumberFormat('vi-VN')
const AREA_CHART_LIMIT = 10

function Market({ onNavigate }) {
  const [district, setDistrict] = useState('all')
  const [type, setType] = useState('all')
  const [showAllAreas, setShowAllAreas] = useState(false)
  const summary = useMemo(() => summarizeHousenowMarket({ district, type }), [district, type])
  const maxArea = Math.max(1, ...summary.areaGroups.map(({ count }) => count))
  const maxBand = Math.max(1, ...summary.priceBands.map(({ count }) => count))
  const capturedDate = formatDate(HOUSENOW_CAPTURED_AT)
  const districtName = HOUSENOW_DISTRICTS.find(({ slug }) => slug === district)?.label
  const typeName = HOUSENOW_TYPES.find(({ slug }) => slug === type)?.label
  const filterLabel = [districtName ?? 'Toàn Hà Nội', typeName ?? 'Tất cả loại hình'].join(' · ')
  const areaUnit = summary.groupBy === 'district' ? 'Quận/Huyện' : 'loại hình'
  const areaGroups = showAllAreas ? summary.areaGroups : summary.areaGroups.slice(0, AREA_CHART_LIMIT)
  // HouseNow pages hold one type; across all types the links open apartments, the largest group.
  const bandType = type === 'all' ? HOUSENOW_TYPES[0].slug : type
  const format = (value) => numberFormatter.format(value)

  return (
    <section id="muc-thi-truong" className="landing-home-section landing-home-market" aria-labelledby="landing-home-market-title">
      <div className="landing-v5-container">
        <SectionHeading id="landing-home-market-title" eyebrow="Thị trường Hà Nội" title="Nguồn cung đang rao bán tại Hà Nội">
          Số tin đăng bán đang hiển thị trên HouseNow, đếm theo loại hình, Quận/Huyện và khoảng giá chào. Đây là tin rao, không phải giao dịch đã thực hiện.
        </SectionHeading>

        <div className="landing-portal-panel">
          <div className="landing-home-market__filters">
            <label className="landing-v5-ward-filter">
              <span>Khu vực</span>
              <select value={district} onChange={(event) => { setDistrict(event.target.value); setShowAllAreas(false) }} data-testid="market-district">
                <option value="all">Toàn Hà Nội</option>
                {HOUSENOW_DISTRICTS.map((option) => <option key={option.slug} value={option.slug}>{option.label}</option>)}
              </select>
            </label>
            <div className="landing-portal-filters" role="group" aria-label="Lọc theo loại hình">
              {[{ slug: 'all', label: 'Tất cả loại hình' }, ...HOUSENOW_TYPES].map((option) => (
                <button key={option.slug} type="button" aria-pressed={type === option.slug} onClick={() => setType(option.slug)} data-testid={`market-type-${option.slug}`}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <dl className="landing-home-metrics" data-testid="market-metrics">
            <div>
              <dt>Tin đăng bán đang hiển thị</dt>
              <dd data-testid="metric-active">{format(summary.total)}</dd>
              <small>{filterLabel}</small>
            </div>
            <div>
              <dt>Quận/Huyện có tin đăng</dt>
              <dd data-testid="metric-areas">{summary.districtCount}</dd>
              <small>{summary.typeCount} loại hình có tin</small>
            </div>
            <div>
              <dt>Khoảng giá nhiều tin nhất</dt>
              <dd className="is-date" data-testid="metric-top-band">{summary.topBand.count ? summary.topBand.label : 'Chưa có'}</dd>
              <small>{summary.topBand.count ? `${percent(summary.topBand.count, summary.chartedCount)}% số tin có Quận/Huyện` : 'Chưa có tin phù hợp'}</small>
            </div>
            <div>
              <dt>Thời điểm lấy số liệu</dt>
              <dd className="is-date" data-testid="metric-updated">{capturedDate}</dd>
              <small>Lúc {formatTime(HOUSENOW_CAPTURED_AT)} · giờ Hà Nội</small>
            </div>
          </dl>

          {summary.total === 0 ? (
            <div className="landing-v5-empty" data-testid="market-empty">
              <ChartBar aria-hidden="true" />
              <h3>Chưa có tin đăng phù hợp bộ lọc</h3>
              <p>{filterLabel} chưa có tin đăng bán trên HouseNow tại thời điểm lấy số liệu.</p>
              <button type="button" onClick={() => { setDistrict('all'); setType('all') }}>Bỏ bộ lọc</button>
            </div>
          ) : (
            <div className="landing-home-charts">
              <figure className="landing-home-chart" aria-labelledby="chart-area-title">
                <figcaption>
                  <strong id="chart-area-title">Số tin đăng theo {areaUnit}</strong>
                  <span>{filterLabel}. Bấm vào một cột để xem các tin trên HouseNow.</span>
                </figcaption>
                <ul className="landing-home-hbars" data-testid="chart-area">
                  {areaGroups.map(({ slug, label, count }) => {
                    const href = summary.groupBy === 'district'
                      ? housenowSearchUrl(bandType, slug)
                      : housenowSearchUrl(slug, district)
                    return (
                      <li key={slug}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`${label}: ${format(count)} tin đăng, ${percent(count, summary.chartedCount)}%. Mở trên HouseNow.`}
                          data-testid={`chart-area-${slug}`}
                        >
                          <span className="landing-home-hbars__label">{label}</span>
                          <span className="landing-home-hbars__track"><span style={{ width: `${(count / maxArea) * 100}%` }} /></span>
                          <span className="landing-home-hbars__value">{format(count)}</span>
                          <BarTooltip title={`${label} · ${areaUnit}`} lines={[`${format(count)} tin đăng bán`, `${percent(count, summary.chartedCount)}% số tin đang lọc`, `Số mẫu: ${format(summary.chartedCount)} tin`]} />
                        </a>
                      </li>
                    )
                  })}
                </ul>
                {summary.areaGroups.length > AREA_CHART_LIMIT ? (
                  <button type="button" className="landing-home-link" onClick={() => setShowAllAreas(!showAllAreas)} aria-expanded={showAllAreas} data-testid="chart-area-toggle">
                    {showAllAreas ? `Thu gọn về ${AREA_CHART_LIMIT} ${areaUnit}` : `Xem đủ ${summary.areaGroups.length} ${areaUnit}`}
                  </button>
                ) : null}
              </figure>

              <figure className="landing-home-chart" aria-labelledby="chart-price-title">
                <figcaption>
                  <strong id="chart-price-title">Phân bố tin đăng theo khoảng giá chào</strong>
                  <span>Đơn vị: số tin đăng; giá chào tính bằng tỷ đồng. Mẫu: {format(summary.chartedCount)} tin.</span>
                </figcaption>
                <div className="landing-home-vbars" data-testid="chart-price">
                  <span className="landing-home-vbars__axis" aria-hidden="true">Số tin</span>
                  {summary.priceBands.map((band) => {
                    const share = percent(band.count, summary.chartedCount)
                    const body = (
                      <>
                        <span className="landing-home-vbars__value">{format(band.count)}</span>
                        <span className="landing-home-vbars__track"><span style={{ height: `${(band.count / maxBand) * 100}%` }} /></span>
                        <span className="landing-home-vbars__label">{band.label}</span>
                        <BarTooltip title={`Giá chào ${band.label} đồng`} lines={[`${format(band.count)} tin đăng`, `${share}% số tin đang lọc`, `Số mẫu: ${format(summary.chartedCount)} tin`]} />
                      </>
                    )
                    const label = `Giá chào ${band.label}: ${format(band.count)} tin đăng, ${share}%.`
                    return band.count ? (
                      <a key={band.id} href={housenowSearchUrl(bandType, district === 'all' ? null : district, band)} target="_blank" rel="noreferrer" aria-label={`${label} Mở trên HouseNow.`} data-testid={`chart-price-${band.id}`}>
                        {body}
                      </a>
                    ) : (
                      <span key={band.id} className="is-empty" role="img" aria-label={label} data-testid={`chart-price-${band.id}`}>{body}</span>
                    )
                  })}
                </div>
                {type === 'all' ? <p className="landing-home-chart__note">Với “Tất cả loại hình”, các cột mở danh sách căn hộ chung cư trên HouseNow; chọn một loại hình để mở đúng loại đó.</p> : null}
              </figure>
            </div>
          )}

          <p className="landing-home-source" data-testid="market-source">
            <Info weight="fill" aria-hidden="true" />
            <span>
              Nguồn: số kết quả tìm kiếm công khai trên <a href={`${HOUSENOW_SITE}/can-ho-chung-cu/ha-noi`} target="_blank" rel="noreferrer">HouseNow</a>, lấy ngày {capturedDate}.
              {summary.untaggedCount > 0 ? ` ${format(summary.untaggedCount)} tin chưa gắn Quận/Huyện nên chỉ tính vào tổng, không vào biểu đồ.` : ''}
              {' '}Khu vực theo địa giới Quận/Huyện HouseNow đang dùng. Một bất động sản có thể được rao ở nhiều tin. Chưa có chuỗi số liệu theo thời gian nên chưa hiển thị xu hướng giá.
            </span>
          </p>
          <button type="button" className="landing-home-link" onClick={() => onNavigate(ACTIVE_LISTINGS_HASH)} data-testid="market-hnre-listings">
            Xem Tin bán đang chào trên HNRE <ArrowRight weight="bold" aria-hidden="true" />
          </button>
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
        onNavigate={onNavigate}
        onExplore={() => document.getElementById('muc-danh-cho-ban')?.scrollIntoView({ block: 'start' })}
      />
      <Personas onNavigate={onNavigate} onLogin={onLogin} />
      <Market onNavigate={onNavigate} />
      <FeaturedListings listings={featured} onNavigate={onNavigate} />
      <Journey />
      <Services appCount={appCount} onLogin={onLogin} onIntro={onIntro} onNavigate={onNavigate} />
      <FinalCta onNavigate={onNavigate} onLogin={onLogin} />
    </>
  )
}

export function ArticleView({ articleId }) {
  const article = findArticle(articleId)
  if (!article) return null
  return (
    <div className="landing-v5-container landing-home-article-view">
      <a className="landing-home-link" href="#/kien-thuc"><ArrowLeft weight="bold" aria-hidden="true" /> Tin tức và kiến thức</a>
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
