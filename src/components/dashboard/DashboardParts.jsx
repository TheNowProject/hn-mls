import {
  ArrowRight,
  BookmarkSimple,
  BookOpenText,
  Buildings,
  CalendarCheck,
  CalendarX,
  CheckCircle,
  Circle,
  Database,
  HouseLine,
  Info,
  MapPin,
  Scales,
} from '@phosphor-icons/react'
import { APPOINTMENT_STATUSES } from '../../demo/personalDashboard.js'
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

export function AppGrid({ apps, icons, onOpen }) {
  return (
    <ul className="landing-portal-grid dash-app-grid">
      {apps.map((app) => {
        const Icon = icons[app.icon]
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

/** Frame every chart shares: scope, period, unit, sample, source and update time. */
export function ChartFrame({ title, meta, children, note = null, testId }) {
  return (
    <figure className="dash-chart" data-testid={testId}>
      <figcaption><strong>{title}</strong></figcaption>
      {children}
      <dl className="dash-chart__meta">
        {meta.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {note ? <p className="dash-chart__note"><Info aria-hidden="true" /> {note}</p> : null}
    </figure>
  )
}

/** Horizontal bars; each bar is a button that opens the matching list. */
export function BarChart({ rows, onSelect, highlightLabel = null, unit }) {
  const max = Math.max(1, ...rows.map(({ count }) => count))
  return (
    <ul className="dash-bars">
      {rows.map((row) => (
        <li key={row.id}>
          <button type="button" onClick={() => onSelect(row)} className={row.highlight ? 'is-highlight' : undefined} disabled={!row.count} data-testid={`dash-bar-${row.id}`} aria-label={`${row.label}: ${row.count} ${unit}${row.highlight && highlightLabel ? ` · ${highlightLabel}` : ''}`}>
            <span className="dash-bars__label">{row.label}</span>
            <span className="dash-bars__track"><span style={{ width: `${(row.count / max) * 100}%` }} /></span>
            <span className="dash-bars__value">{row.count}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function GuideCards({ featured, related, onOpen }) {
  const [first, ...rest] = [featured, ...related].filter(Boolean)
  if (!first) return null
  const tag = (guide) => [guide.type, guide.illustrative ? 'Nội dung minh họa' : null].filter(Boolean).join(' · ')
  return (
    <div className="dash-guides">
      <button type="button" className="dash-guide is-featured" onClick={() => onOpen(first)} data-testid={`dash-guide-${first.id}`}>
        <span className="dash-eyebrow"><BookOpenText aria-hidden="true" /> {tag(first)}</span>
        <strong>{first.title}</strong>
        <p>{first.summary}</p>
        <small>{[first.source, formatDate(first.date)].filter(Boolean).join(' · ')}</small>
      </button>
      <ul>
        {rest.map((guide) => (
          <li key={guide.id}>
            <button type="button" className="dash-guide" onClick={() => onOpen(guide)} data-testid={`dash-guide-${guide.id}`}>
              <span className="dash-eyebrow">{tag(guide)}</span>
              <strong>{guide.title}</strong>
              <small>{[guide.source, formatDate(guide.date)].filter(Boolean).join(' · ')}</small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
