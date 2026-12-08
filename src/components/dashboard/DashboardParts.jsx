import {
  ArrowRight,
  BookmarkSimple,
  BookOpenText,
  Buildings,
  CalendarCheck,
  CalendarX,
  ChartBar,
  CheckCircle,
  Circle,
  Database,
  FolderOpen,
  HouseLine,
  Info,
  MagnifyingGlass,
  MapPin,
  Scales,
} from '@phosphor-icons/react'
import { APPOINTMENT_STATUSES, transactionProgress } from '../../demo/personalDashboard.js'
import { V5_CASES } from '../../demo/v5Cases.js'
import { appointmentTone, formatArea, formatBillions, formatDate, formatDateTime, formatLocation, maskName } from './dashboardFormat.js'

// Shared building blocks of “Tổng quan của tôi”. They reuse the application portal's panel,
// tile, filter and button classes so new blocks share its look.

export function Panel({ id, title, eyebrow, meta, className = '', children, testId }) {
  return (
    <section id={id} className={`landing-portal-panel dash-panel ${className}`} aria-labelledby={id ? `${id}-title` : undefined} data-testid={testId}>
      <header className="landing-portal-panel__header">
        <div>
          {eyebrow ? <span className="dash-eyebrow">{eyebrow}</span> : null}
          <h2 id={id ? `${id}-title` : undefined}>{title}</h2>
        </div>
        {meta ? <span className="landing-portal-count">{meta}</span> : null}
      </header>
      {children}
    </section>
  )
}

/** Explains an empty or blocked state and offers the next step. */
export function EmptyState({ icon: Icon = Info, title, children, action = null, testId }) {
  return (
    <div className="dash-empty" data-testid={testId}>
      <Icon weight="duotone" aria-hidden="true" />
      <strong>{title}</strong>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  )
}

export function AppGrid({ apps, onOpen }) {
  return (
    <ul className="landing-portal-grid dash-app-grid">
      {apps.map((app) => {
        const { Icon } = app
        return (
          <li key={app.id}>
            <button type="button" className="landing-portal-tile" onClick={() => onOpen(app)} data-testid={`dash-app-${app.id}`}>
              <span className="landing-portal-tile__icon" aria-hidden="true"><Icon weight="duotone" /></span>
              <strong>{app.name}{app.badge ? <span className="dash-tile-badge">{app.badge}</span> : null}</strong>
              <small>{app.description}</small>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * One personal metric. `value` null means the data does not exist yet (for example no needs set),
 * which is shown as text, never as 0.
 */
export function Metric({ label, value, missing, hint, onOpen, testId }) {
  return (
    <button type="button" className="dash-metric" onClick={onOpen} data-testid={testId}>
      <span>{label}</span>
      {value === null ? <strong className="dash-metric__missing">{missing}</strong> : <strong>{value}</strong>}
      <small>{hint}</small>
      <ArrowRight weight="bold" aria-hidden="true" />
    </button>
  )
}

export function TaskList({ tasks, onOpen, emptyText, emptyAction = null }) {
  if (!tasks.length) {
    return <EmptyState icon={CheckCircle} title="Không có việc cần xử lý" action={emptyAction} testId="dash-tasks-empty">{emptyText}</EmptyState>
  }
  return (
    <ol className="dash-tasks">
      {tasks.map((task) => (
        <li key={task.id} className={`dash-task is-${task.tone ?? 'info'}`} data-testid={`dash-task-${task.id}`}>
          <div>
            <strong>{task.title}</strong>
            <span>{task.detail}</span>
            <small>{[task.record, task.at ? formatDateTime(task.at) : null].filter(Boolean).join(' · ')}</small>
          </div>
          <button type="button" className="dash-button" onClick={() => onOpen(task)}>{task.cta} <ArrowRight weight="bold" aria-hidden="true" /></button>
        </li>
      ))}
    </ol>
  )
}

export function Steps({ steps, testId }) {
  return (
    <ol className="dash-steps" data-testid={testId}>
      {steps.map((step) => (
        <li key={step.label} className={step.done ? 'is-done' : undefined}>
          {step.done ? <CheckCircle weight="fill" aria-hidden="true" /> : <Circle aria-hidden="true" />}
          <span><strong>{step.label}</strong><small>{[step.owner, step.done && step.at ? formatDateTime(step.at) : null].filter(Boolean).join(' · ')}</small></span>
        </li>
      ))}
    </ol>
  )
}

export function StatusPill({ children, tone = 'neutral' }) {
  return <span className={`dash-pill is-${tone}`}>{children}</span>
}

/**
 * Appointments in the account's scope, shared by both dashboards. `viewer` decides which
 * counterpart is shown and which actions are available.
 */
export function AppointmentList({ appointments, viewer, responsibleFor, onCancel, onRespond, onOpenListing, compact = false }) {
  if (!appointments.length) return null
  return (
    <ul className={`dash-appointments${compact ? ' is-compact' : ''}`}>
      {appointments.map((item) => (
        <li key={item.id} data-testid={`dash-appointment-${item.id}`}>
          <div className="dash-appointments__when">
            {item.status === APPOINTMENT_STATUSES.cancelled || item.status === APPOINTMENT_STATUSES.declined
              ? <CalendarX aria-hidden="true" /> : <CalendarCheck aria-hidden="true" />}
            <strong>{formatDateTime(item.scheduledAt)}</strong>
          </div>
          <div className="dash-appointments__body">
            <button type="button" className="dash-link" onClick={() => onOpenListing(item)}>{item.title}</button>
            <small className="landing-portal-mono">{item.listingId} · {item.id}</small>
            <StatusPill tone={appointmentTone(item.status)}>{item.status}</StatusPill>
            {compact ? null : (
              <dl className="dash-facts">
                <div><dt>Người phụ trách</dt><dd>{responsibleFor(item)}</dd></div>
                {viewer === 'seller' ? <div><dt>Người mua</dt><dd>{maskName(item.buyerName)}</dd></div> : null}
                <div><dt>Liên hệ</dt><dd>Chưa được chia sẻ trong bản demo</dd></div>
                {item.note ? <div><dt>Ghi chú</dt><dd>{item.note}</dd></div> : null}
              </dl>
            )}
            {!compact && viewer === 'buyer' && onCancel && (item.status === APPOINTMENT_STATUSES.requested || item.status === APPOINTMENT_STATUSES.confirmed) ? (
              <button type="button" className="dash-button is-quiet" onClick={() => onCancel(item)} data-testid={`dash-cancel-${item.id}`}>Hủy lịch</button>
            ) : null}
            {!compact && viewer === 'seller' && onRespond && item.status === APPOINTMENT_STATUSES.requested ? (
              <span className="dash-actions">
                <button type="button" className="landing-portal-primary" onClick={() => onRespond(item, 'confirm')} data-testid={`dash-confirm-${item.id}`}>Đồng ý lịch</button>
                <button type="button" className="dash-button is-quiet" onClick={() => onRespond(item, 'decline')} data-testid={`dash-decline-${item.id}`}>Từ chối</button>
              </span>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** A public Tin bán card for the buyer: only fields of the public projection. */
export function ListingCard({ listing, saved, compared, isNew, onOpen, onToggleSave, onToggleCompare, compareFull }) {
  const TypeIcon = listing.propertyType === 'Căn hộ chung cư' ? Buildings : HouseLine
  return (
    <article className="dash-listing" data-testid={`dash-listing-${listing.id}`}>
      <div className="dash-listing__media" aria-label="Chưa có ảnh từ nguồn">
        <TypeIcon weight="duotone" aria-hidden="true" />
        <small>Chưa có ảnh từ nguồn</small>
        {isNew ? <span className="dash-listing__new">Mới phù hợp</span> : null}
      </div>
      <div className="dash-listing__body">
        <span className="dash-eyebrow">{listing.propertyType} · {listing.status}</span>
        <h3><button type="button" className="dash-link" onClick={onOpen}>{listing.title}</button></h3>
        <p><MapPin aria-hidden="true" /> {formatLocation(listing.location)}</p>
        <div className="dash-listing__price">
          <strong>{formatBillions(listing.askingPrice?.value) ?? 'Chưa có giá chào'}</strong>
          <span>{formatArea(listing.area) ?? 'Chưa có diện tích'}</span>
        </div>
        <small className="dash-listing__source"><Database aria-hidden="true" /> {listing.provenance?.source ?? 'Nguồn chưa xác định'} · {listing.provenance?.sourceVersion ?? '—'} · <span className="landing-portal-mono">{listing.id}</span></small>
        <div className="dash-listing__actions">
          <button type="button" className={`dash-icon-toggle${saved ? ' is-on' : ''}`} aria-pressed={saved} onClick={onToggleSave} data-testid={`dash-save-${listing.id}`}>
            <BookmarkSimple weight={saved ? 'fill' : 'regular'} aria-hidden="true" /> {saved ? 'Đã lưu' : 'Lưu tin'}
          </button>
          <button type="button" className={`dash-icon-toggle${compared ? ' is-on' : ''}`} aria-pressed={compared} disabled={!compared && compareFull} onClick={onToggleCompare} data-testid={`dash-compare-${listing.id}`} title={!compared && compareFull ? 'Đã chọn đủ 4 Tin bán để so sánh' : undefined}>
            <Scales aria-hidden="true" /> {compared ? 'Đang so sánh' : 'So sánh'}
          </button>
          <button type="button" className="dash-button" onClick={onOpen}>Chi tiết <ArrowRight weight="bold" aria-hidden="true" /></button>
        </div>
      </div>
    </article>
  )
}

/** One article row; the featured one is larger and sits on top. */
function ArticleCard({ article, featured = false, onOpen }) {
  const tag = [article.type, article.illustrative ? 'Nội dung minh họa' : null].filter(Boolean).join(' · ')
  return (
    <button type="button" className={`dash-guide${featured ? ' is-featured' : ''}`} onClick={() => onOpen(article)} data-testid={`dash-guide-${article.id}`}>
      <img className="dash-guide__thumb" src={article.thumbnail} alt="" loading="lazy" />
      <span className="dash-guide__body">
        <span className="dash-eyebrow">{featured ? <BookOpenText aria-hidden="true" /> : null} {tag}</span>
        <strong>{article.title}</strong>
        {featured ? <span className="dash-guide__summary">{article.summary}</span> : null}
        <small>{[article.source, formatDate(article.date)].filter(Boolean).join(' · ')}</small>
      </span>
    </button>
  )
}

export function GuideCards({ articles, onOpen }) {
  const [first, ...rest] = articles.filter(Boolean).slice(0, 5)
  if (!first) return null
  return (
    <div className="dash-guides">
      <ArticleCard article={first} featured onOpen={onOpen} />
      {rest.length ? <ul>{rest.map((article) => <li key={article.id}><ArticleCard article={article} onOpen={onOpen} /></li>)}</ul> : null}
    </div>
  )
}

/**
 * A tracked deal: the property card, the broker and the channel where the Tin bán is offered,
 * then progress and the next step.
 */
export function DealCard({ property, broker, platform, status, statusTone = 'warning', steps = null, next = null, action = null, note = null, illustrative = false, testId }) {
  const TypeIcon = property.type === 'Căn hộ chung cư' ? Buildings : HouseLine
  return (
    <article className={`dash-deal${illustrative ? ' is-illustrative' : ''}`} data-testid={testId}>
      <div className="dash-deal__property">
        <div className="dash-listing__media" aria-label="Chưa có ảnh từ nguồn">
          <TypeIcon weight="duotone" aria-hidden="true" />
          <small>Chưa có ảnh từ nguồn</small>
          {illustrative ? <span className="dash-listing__new">Ví dụ minh họa</span> : null}
        </div>
        <div className="dash-listing__body">
          <span className="dash-eyebrow">{[property.type, property.listingStatus].filter(Boolean).join(' · ')}</span>
          <h3>{property.label}</h3>
          <p><MapPin aria-hidden="true" /> {formatLocation(property.location)}</p>
          <div className="dash-listing__price">
            <strong>{formatBillions(property.askingPrice) ?? 'Chưa có giá chào'}</strong>
            <span>{formatArea(property.area) ?? 'Chưa có diện tích'}</span>
          </div>
          <small className="dash-listing__source landing-portal-mono">{property.ids.filter(Boolean).join(' · ')}</small>
        </div>
      </div>
      <div className="dash-deal__info">
        <header>
          <StatusPill tone={statusTone}>{status}</StatusPill>
        </header>
        <dl className="dash-facts is-grid">
          <div><dt>Môi giới</dt><dd data-testid={testId ? `${testId}-broker` : undefined}>{broker.name}{broker.organization ? <small>{broker.organization}</small> : null}</dd></div>
          <div><dt>Nền tảng đang đăng bán</dt><dd data-testid={testId ? `${testId}-platform` : undefined}>{platform.name}{platform.detail ? <small>{platform.detail}</small> : null}</dd></div>
          {next ? <div className="is-wide"><dt>Việc tiếp theo</dt><dd>{next}</dd></div> : null}
        </dl>
        {steps ? <Steps steps={steps} /> : null}
        {note ? <p className="dash-muted">{note}</p> : null}
        {action}
      </div>
    </article>
  )
}

/**
 * One card of “Tin bán của tôi”. Both roles render this same card; only the data differs
 * (a saved public Tin bán for Người mua, a linked property and its Tin bán for Người bán).
 */
export function MyListingCard({ item }) {
  const TypeIcon = item.type === 'Căn hộ chung cư' ? Buildings : HouseLine
  const facts = [
    { label: 'PLID', value: item.plid ?? 'Chưa cấp', mono: true, testId: `dash-plid-${item.id}` },
    { label: 'Môi giới', value: item.broker, testId: `dash-broker-${item.id}` },
    { label: 'Kênh đăng', value: item.channel },
    item.next,
  ]
  return (
    <article className="dash-listing" data-testid={`dash-listing-card-${item.id}`}>
      <div className="dash-listing__media" aria-label="Chưa có ảnh từ nguồn">
        <TypeIcon weight="duotone" aria-hidden="true" />
        <small>Chưa có ảnh từ nguồn</small>
        {item.badge ? <span className="dash-listing__new">{item.badge}</span> : null}
      </div>
      <div className="dash-listing__body">
        <span className="dash-eyebrow"><StatusPill tone={item.statusTone}>{item.status}</StatusPill></span>
        <h3><button type="button" className="dash-link" onClick={item.onOpen}>{item.title}</button></h3>
        <p><MapPin aria-hidden="true" /> {formatLocation(item.location)}</p>
        <div className="dash-listing__price">
          <strong>{formatBillions(item.askingPrice) ?? 'Chưa có giá chào'}</strong>
          <span>{formatArea(item.area) ?? ''}</span>
        </div>
        <dl className="dash-card-facts">
          {facts.map((fact) => (
            <div key={fact.label}><dt>{fact.label}</dt><dd className={fact.mono ? 'landing-portal-mono' : undefined} data-testid={fact.testId}>{fact.value}</dd></div>
          ))}
        </dl>
        <small className="dash-listing__source landing-portal-mono">{item.propertyId}</small>
        <div className="dash-listing__actions">
          <button type="button" className="dash-button" onClick={item.onOpen}>Chi tiết <ArrowRight weight="bold" aria-hidden="true" /></button>
        </div>
      </div>
    </article>
  )
}

/**
 * One tracked deal, the same card for both roles. Người mua projections hide the representation
 * and HouseNow distribution, so their broker and platform come from the case fixture and the
 * Tin bán provenance instead.
 */
export function TrackedDeal({ caseId, roleId, projection, onNavigate }) {
  const progress = transactionProgress(caseId, projection)
  const listing = projection.listing
  const rep = projection.representation?.parties?.representative ?? V5_CASES.find((item) => item.caseId === caseId)?.representation.parties.representative
  const distribution = projection.houseNowDistribution
  const platform = distribution
    ? { name: distribution.status === 'Đã phát hành' ? 'HouseNow' : 'Chưa phát hành', detail: distribution.externalListingId }
    : { name: listing?.provenance?.source ?? 'Chưa phát hành', detail: listing?.provenance?.sourceKey }
  return (
    <DealCard
      testId={`dash-transaction-${projection.transaction.id}`}
      property={{ label: projection.property.label, type: listing?.propertyType, listingStatus: listing?.status, location: projection.property.location ?? listing?.location, askingPrice: listing?.askingPrice?.value, area: listing?.area, ids: [projection.property.id, listing?.id, projection.transaction.id] }}
      broker={{ name: rep?.maskedName ?? 'Chưa xác lập', organization: rep?.organization }}
      platform={platform}
      status={projection.transaction.status}
      statusTone={projection.transaction.completedAt ? 'success' : 'warning'}
      steps={progress.steps}
      next={progress.next ? `${progress.next.label} · ${progress.next.owner}` : 'Đã hoàn thành sang tên'}
      action={<button type="button" className="dash-button" onClick={() => onNavigate(`#/vai-tro/${roleId}/ho-so/${projection.transaction.id}`)} data-testid={`dash-open-dossier-${projection.transaction.id}`}>Mở hồ sơ giao dịch <ArrowRight aria-hidden="true" /></button>}
    />
  )
}

/** “Ứng dụng của tôi”: the same three apps for both roles; each role supplies where they open. */
const APPS = [
  { id: 'tra-cuu', Icon: MagnifyingGlass, name: 'Tra cứu Tin bán', description: 'Tin bán đang chào có PLID và giá chào.' },
  { id: 'bao-cao', Icon: ChartBar, name: 'Báo cáo NCTT được chia sẻ', description: 'Báo cáo nghiên cứu thị trường Môi giới chia sẻ với bạn.' },
  { id: 'giao-dich', Icon: FolderOpen, name: 'Hồ sơ giao dịch của tôi', description: 'Tiến độ Thuế và VPĐKĐĐ của giao dịch.' },
]

const METRICS = [
  { key: 'properties', label: 'Bất động sản của tôi' },
  { key: 'selling', label: 'Bất động sản đang bán' },
  { key: 'pending', label: 'Yêu cầu chờ xác nhận' },
  { key: 'completed', label: 'Giao dịch đã hoàn thành' },
]

/**
 * The one overview screen both roles share: greeting, then requests, the four metrics, apps,
 * “Tin bán của tôi” cards and tracked deals in the main column, with reports, news and guides
 * beside them. Sections, labels and card layout are fixed here; each role supplies only data.
 */
export function DashboardOverview({ eyebrow, account, context, tasks, emptyTasks, metrics, apps, listings, deals, articles, onOpenArticle }) {
  return (
    <>
      <section className="dash-greeting" data-testid="dash-greeting">
        <div>
          <p className="landing-v5-eyebrow"><span /> {eyebrow}</p>
          <h1>Chào {account.displayName}</h1>
          <p className="dash-greeting__context">{context}</p>
        </div>
      </section>

      <div className="dash-layout">
        <div className="dash-column">
          <Panel id="dash-tasks" title="Yêu cầu cần xử lý" meta={`${tasks.length} yêu cầu`} testId="dash-tasks">
            <TaskList tasks={tasks} onOpen={(task) => task.open()} emptyText={emptyTasks} />
          </Panel>

          <div className="dash-metrics" data-testid="dash-metrics">
            {METRICS.map(({ key, label }) => <Metric key={key} label={label} {...metrics[key]} testId={`dash-metric-${key}`} />)}
          </div>

          <Panel id="dash-apps" title="Ứng dụng của tôi" meta={`${APPS.length} ứng dụng`} testId="dash-apps">
            <AppGrid apps={APPS.map((app) => ({ ...app, ...apps[app.id] }))} onOpen={(app) => app.open()} />
          </Panel>

          <Panel id="dash-listings" title="Tin bán của tôi" meta={listings.meta} testId="dash-my-listings">
            {listings.items.length ? (
              <>
                <div className="dash-card-row">{listings.items.slice(0, 3).map((item) => <MyListingCard key={item.id} item={item} />)}</div>
                <button type="button" className="dash-button" onClick={listings.more.open} data-testid="dash-my-listings-all">{listings.more.label} <ArrowRight aria-hidden="true" /></button>
              </>
            ) : (
              <EmptyState icon={listings.empty.icon} title={listings.empty.title} action={listings.empty.action} testId="dash-my-listings-empty">{listings.empty.text}</EmptyState>
            )}
          </Panel>

          <Panel id="dash-deals" title="Giao dịch đang theo dõi" meta={deals.meta} testId="dash-transactions">
            <div className="dash-deals">{deals.content}</div>
          </Panel>
        </div>

        <aside className="dash-column">
          <Panel id="dash-guides" title="Báo cáo, tin tức và hướng dẫn" testId="dash-guides">
            <GuideCards articles={articles} onOpen={onOpenArticle} />
          </Panel>
        </aside>
      </div>
    </>
  )
}

/** Shown while the account has no transaction: one clearly labelled example of what a tracked deal holds. */
export function SampleDeal({ viewer }) {
  const sample = V5_CASES[0]
  const listing = sample.publicListing
  const rep = sample.representation.parties.representative
  return (
    <DealCard
      illustrative
      testId="dash-transaction-sample"
      property={{ label: listing.title, type: listing.propertyType, listingStatus: listing.status, location: listing.location, askingPrice: listing.askingPrice.value, area: listing.area, ids: [listing.propertyId, listing.id] }}
      broker={{ name: rep.maskedName, organization: rep.organization }}
      platform={{ name: listing.provenance.source, detail: listing.provenance.sourceKey }}
      status="Ví dụ minh họa"
      statusTone="neutral"
      note={`Đây là ví dụ, không phải giao dịch của bạn. Giao dịch thật hiển thị tại đây khi Môi giới khai báo hợp đồng đã công chứng ${viewer === 'buyer' ? 'có bạn là bên mua' : 'cho Bất động sản của bạn'}.`}
    />
  )
}
