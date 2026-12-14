import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowRight,
  ArrowsClockwise,
  Bell,
  Check,
  CheckCircle,
  Clock,
  Database,
  FileArrowUp,
  FilePdf,
  House,
  IdentificationCard,
  ListChecks,
  MagnifyingGlass,
  SignOut,
  Signpost,
  Storefront,
  User,
  Warning,
  X,
  ChartBar,
  Stamp,
} from '@phosphor-icons/react'
import BrandMark from './BrandMark.jsx'
import PropertyHistoryPanel from './PropertyHistoryPanel.jsx'
import { AgentNpidEntry, PostListingForm } from './ListingPosting.jsx'
import {
  BROKERAGE_NAME,
  HOUSING_MARKET_INFORMATION_SYSTEM_NAME,
  LISTING_PLATFORMS,
  LISTING_SHARING_GROUPS,
  PRIMARY_DECLARATION_PAYLOAD,
  TRANSACTION_357_FIXTURE,
} from '../demo/v5Data.js'
import { HOUSENOW_HIDEABLE_FIELDS, V5_ACTIONS } from '../demo/v5Journey.js'
import { HANOI_NOTARY_OFFICES, NOTARY_WARDS } from '../demo/notaryOffices.js'
import { HANOI_WARDS } from '../demo/hanoiWards.js'
import { useListingMedia } from './housenow/houseNowMedia.js'
import { BATHROOM_OPTIONS, BEDROOM_OPTIONS, SHEETS, bedroomFields } from './housenow/houseNowOptions.js'
import '../styles/governance.css'
import '../styles/v5.css'

const ROLE_ICONS = Object.freeze({
  agent: IdentificationCard,
  brokerage: Storefront,
  seller: House,
  buyer: User,
  vmls: Database,
})

function formatMoney(value) {
  if (!Number.isFinite(value)) return 'Chưa có'
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatTimestamp(value) {
  if (!value) return 'Chưa có'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(parsed)
}

function formatDate(value) {
  if (!value) return 'Chưa có'
  const parsed = new Date(`${value}T00:00:00+07:00`)
  if (Number.isNaN(parsed.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(parsed)
}

function formatFileSize(value) {
  if (!Number.isFinite(value) || value <= 0) return 'PDF'
  if (value < 1_000) return `${value} B`
  const divisor = value < 1_000_000 ? 1_000 : 1_000_000
  const unit = value < 1_000_000 ? 'KB' : 'MB'
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value / divisor)} ${unit}`
}

function guideLockAttributes(locked) {
  return locked ? { 'aria-disabled': true, 'data-guide-locked': 'true' } : {}
}

function readableStatus(value) {
  if (!value) return 'Chưa có'
  return typeof value === 'string' ? value : value.label ?? value.status ?? 'Chưa có'
}

function formatLocation(value) {
  if (!value) return 'Chưa có'
  if (typeof value === 'string') return value
  return [value.ward, value.district, value.city].filter(Boolean).join(', ')
}

function reconciliationLabel(value) {
  return {
    matched: 'Khớp',
    mismatched: 'Lệch',
    missing_in_vmls: 'Thiếu ở HNRE',
    missing_in_357: `Thiếu ở ${HOUSING_MARKET_INFORMATION_SYSTEM_NAME}`,
    review_required: 'Cần xem xét',
  }[value] ?? readableStatus(value)
}

function reconciliationFieldLabel(field) {
  return {
    npid: 'Mã định danh BĐS',
    contractNumber: 'Số hợp đồng',
    transactionValue: 'Giá trị giao dịch',
    buyerMasked: 'Người mua (đã mask)',
    sellerMasked: 'Người bán (đã mask)',
    notaryOffice: 'Văn phòng công chứng',
  }[field] ?? field
}

function reconciliationValue(field, value) {
  if (value === null || value === undefined || value === '') return 'Thiếu'
  return field === 'transactionValue' ? formatMoney(value) : String(value)
}

function obligationDisplay(item) {
  if (item.status !== 'Đã hoàn thành') return item.label ?? item.type
  if (item.id === 'personal_income_tax' || item.label === 'Thuế TNCN') return 'Đã đóng thuế TNCN'
  if (item.id === 'registration_fee' || item.label === 'Lệ phí trước bạ') return 'Đã đóng lệ phí trước bạ'
  return `Đã đóng ${String(item.label ?? item.type).toLocaleLowerCase('vi')}`
}

function statusTone(value) {
  const normalized = readableStatus(value).toLocaleLowerCase('vi')
  if (normalized.includes('hoàn thành')
    || normalized.includes('đã đóng')
    || normalized.includes('đã đồng bộ')
    || normalized.includes('đã xác nhận')
    || normalized.includes('đã khởi tạo')
    || normalized.includes('đã gửi')) return 'success'
  if (normalized.includes('cần') || normalized.includes('chờ') || normalized.includes('lệch') || normalized.includes('thiếu')) return 'warning'
  if (normalized.includes('đang') || normalized.includes('tiếp nhận')) return 'active'
  return 'neutral'
}

function StatusBadge({ children }) {
  return <span className={`v5-status v5-status--${statusTone(children)}`}>{children}</span>
}

function hasAction(projection, action) {
  return Array.isArray(projection.availableActions) && projection.availableActions.includes(action)
}

function partyDisplayName(party, fallback = 'Chưa có') {
  return party?.displayName ?? party?.maskedName ?? party?.name ?? party?.label ?? fallback
}

function partyReference(party) {
  return party?.reference ?? party?.id ?? 'Chưa có'
}

function representationParties(parties = {}) {
  const agent = parties.agent ?? parties.representative ?? {}
  const brokerage = parties.brokerage ?? {}
  return {
    seller: parties.seller ?? {},
    agent,
    brokerageName: partyDisplayName(
      brokerage,
      agent.organization ?? agent.brokerageName ?? BROKERAGE_NAME,
    ),
  }
}

function IdentityStrip({ property, listing, transaction }) {
  return (
    <nav className="v5-identity-strip" aria-label="Quan hệ định danh" data-guide-slot="dossier-identities">
      <div data-testid="object-npid">
        <House aria-hidden="true" />
        <span>Mã định danh BĐS</span>
        <strong>{property?.id ?? 'Chưa có'}</strong>
      </div>
      <ArrowRight aria-hidden="true" />
      <div data-testid="object-plid">
        <Signpost aria-hidden="true" />
        <span>Mã rao bán</span>
        <strong>{listing?.id ?? 'Chưa cấp'}</strong>
      </div>
      <ArrowRight aria-hidden="true" />
      <div data-testid="object-ptid">
        <ListChecks aria-hidden="true" />
        <span>Mã định danh giao dịch</span>
        <strong>{transaction?.id ?? 'Chưa cấp'}</strong>
      </div>
    </nav>
  )
}

function NotificationCenter({ notifications, unreadCount, onOpen, onOpenScreen = null, locked = false }) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef(null)

  function closeAndRestoreFocus() {
    setOpen(false)
    window.requestAnimationFrame(() => triggerRef.current?.focus())
  }

  return (
    <div className="v5-notification-center" data-guide-slot="workspace-notifications" onKeyDown={(event) => {
      if (event.key !== 'Escape' || !open) return
      event.preventDefault()
      closeAndRestoreFocus()
    }}>
      <button
        ref={triggerRef}
        className="v5-icon-button"
        type="button"
        aria-label={`Thông báo${unreadCount ? `, ${unreadCount} chưa đọc` : ''}`}
        aria-expanded={onOpenScreen ? undefined : open}
        aria-controls={onOpenScreen ? undefined : 'v5-notification-popover'}
        onClick={() => (onOpenScreen ? onOpenScreen() : setOpen((current) => !current))}
        data-testid="notification-bell"
        data-guide-locked={locked ? 'true' : undefined}
        disabled={locked}
      >
        <Bell aria-hidden="true" />
        {unreadCount ? <span>{unreadCount}</span> : null}
      </button>
      {open ? (
        <section id="v5-notification-popover" className="v5-notification-popover" aria-label="Hộp thông báo">
          <header><strong>Thông báo</strong><span>{notifications.length} mục</span></header>
          {notifications.length ? notifications.map((notification) => (
            <button
              type="button"
              className={notification.readAt ? '' : 'is-unread'}
              key={notification.id}
              disabled={locked}
              onClick={() => {
                onOpen(notification)
                setOpen(false)
              }}
            >
              <span>{notification.title}</span>
              <small>{notification.body ?? notification.message}</small>
              <time>{formatTimestamp(notification.createdAt)}</time>
            </button>
          )) : <p>Chưa có thông báo.</p>}
        </section>
      ) : null}
    </div>
  )
}

const REPRESENTATION_TERM = Object.freeze({ earliestStart: '2026-08-11', latestStart: '2026-08-20', earliestExpiry: '2026-08-21' })

function RepresentationRequestForm({ property, representation, parties, onDispatch, presentationMode = false, lockedPropertyId = false, submitLabel = 'Gửi thông tin đến Người bán', intro = 'Môi giới khai báo phạm vi và thời hạn để Người bán kiểm tra trước khi HNRE khởi tạo Tin bán.' }) {
  const [propertyId, setPropertyId] = useState(property?.id ?? '')
  const [scope, setScope] = useState('Độc quyền')
  const [startsOn, setStartsOn] = useState(representation?.defaults?.startsOn ?? '2026-08-11')
  const [expiresOn, setExpiresOn] = useState(representation?.defaults?.expiresOn ?? '2026-09-10')
  const [error, setError] = useState('')
  const visibleParties = representationParties(parties)

  function submit(event) {
    event.preventDefault()
    setError('')
    if (!startsOn || !expiresOn || expiresOn <= startsOn) {
      setError('Ngày hết hạn phải sau ngày hiệu lực.')
      return
    }
    // The demo timeline publishes on 20/08/2026 and declares on 21/08/2026; a term outside it would
    // leave `Tạo tin đăng` and `Khai báo giao dịch` locked forever.
    if (startsOn < REPRESENTATION_TERM.earliestStart || startsOn > REPRESENTATION_TERM.latestStart || expiresOn < REPRESENTATION_TERM.earliestExpiry) {
      setError('Thời hạn đại diện phải bắt đầu từ 11/08/2026 đến 20/08/2026 và kết thúc từ 21/08/2026 để bao gồm ngày đăng Tin bán và ngày khai báo giao dịch.')
      return
    }
    const accepted = onDispatch({
      type: V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
      actor: 'agent',
      payload: {
        propertyId: propertyId.trim().toLocaleUpperCase('vi'),
        scope,
        startsOn,
        expiresOn,
      },
    })
    if (!accepted) setError('Thông tin quyền đại diện chưa hợp lệ hoặc đề nghị đã được gửi.')
  }

  return (
    <form
      id="representation"
      className="v5-representation-form"
      onSubmit={submit}
      data-testid="representation-request-form"
      data-guide-slot="representation-request"
      tabIndex="-1"
    >
      <header>
        <div><span className="v5-eyebrow">Việc cần xử lý</span><h2>Xin quyền đại diện từ Người bán</h2></div>
        <StatusBadge>Chưa gửi</StatusBadge>
      </header>
      <p>{intro}</p>
      <div className="v5-form-grid" data-guide-slot="representation-request-details">
        <label data-guide-slot="representation-request-property"><span>Mã định danh BĐS</span><input name="propertyId" value={propertyId} onChange={(event) => setPropertyId(event.target.value)} disabled={presentationMode} readOnly={lockedPropertyId} data-guide-locked={presentationMode ? 'true' : undefined} required /></label>
        <label data-guide-slot="representation-request-scope"><span>Phạm vi đại diện</span><select value={scope} onChange={(event) => setScope(event.target.value)} disabled={presentationMode} data-guide-locked={presentationMode ? 'true' : undefined} required><option>Độc quyền</option><option>Không độc quyền</option></select></label>
        <label data-guide-slot="representation-request-start"><span>Ngày hiệu lực</span><input name="startsOn" type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} disabled={presentationMode} data-guide-locked={presentationMode ? 'true' : undefined} required /></label>
        <label data-guide-slot="representation-request-expiry"><span>Ngày hết hạn</span><input name="expiresOn" type="date" value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} disabled={presentationMode} data-guide-locked={presentationMode ? 'true' : undefined} required /></label>
      </div>
      <dl className="v5-form-readonly" aria-label="Các bên trong đề nghị đại diện" data-guide-slot="representation-request-parties">
        <div><dt>Người bán</dt><dd>{partyDisplayName(visibleParties.seller)}</dd></div>
        <div><dt>Mã định danh Người bán</dt><dd className="v5-mono">{partyReference(visibleParties.seller)}</dd></div>
        <div><dt>Người đại diện (Môi giới)</dt><dd>{partyDisplayName(visibleParties.agent)}</dd></div>
        <div><dt>Sàn môi giới</dt><dd>{visibleParties.brokerageName}</dd></div>
      </dl>
      {error ? <p className="v5-form-error" role="alert"><Warning weight="fill" aria-hidden="true" />{error}</p> : null}
      <button className="v5-primary-button" type="submit" data-testid="request-seller-confirmation" data-guide-slot="representation-request-cta">
        {submitLabel} <ArrowRight weight="bold" aria-hidden="true" />
      </button>
    </form>
  )
}

function RepresentationPendingSummary({ representation, parties }) {
  if (representation?.status !== 'Chờ xác nhận') return null
  const request = representation.request ?? representation
  const visibleParties = representationParties(parties)
  return (
    <section id="representation" className="v5-panel" data-testid="representation-pending-summary" data-guide-slot="representation-pending" tabIndex="-1">
      <header>
        <div><span className="v5-eyebrow">Quyền đại diện</span><h2>Đang chờ Người bán xác nhận</h2></div>
        <StatusBadge>{representation?.status ?? 'Chờ xác nhận'}</StatusBadge>
      </header>
      <dl className="v5-facts">
        <div><dt>Bất động sản</dt><dd className="v5-mono">{representation.propertyId ?? request.propertyId}</dd></div>
        <div><dt>Người đại diện (Môi giới)</dt><dd>{partyDisplayName(visibleParties.agent, 'Đã ghi nhận trong hồ sơ')}</dd></div>
        <div><dt>Sàn môi giới</dt><dd>{visibleParties.brokerageName}</dd></div>
        <div><dt>Phạm vi</dt><dd>{request.scope}</dd></div>
        <div><dt>Hiệu lực</dt><dd>{formatDate(request.startsOn)} — {formatDate(request.expiresOn)}</dd></div>
      </dl>
    </section>
  )
}

function RepresentationConfirmationPanel({
  property,
  representation,
  parties,
  onDispatch,
  presentationMode = false,
  onPresentationGateChange,
}) {
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState('')
  const request = representation?.request ?? {}
  const visibleParties = representationParties(parties)

  function submit(event) {
    event.preventDefault()
    setError('')
    if (!accepted) {
      setError('Cần kiểm tra và xác nhận đầy đủ thông tin quyền đại diện.')
      return
    }
    const wasAccepted = onDispatch({
      type: V5_ACTIONS.CONFIRM_REPRESENTATION,
      actor: 'seller',
      payload: { accepted: true },
    })
    if (!wasAccepted) setError('Không thể xác nhận đề nghị này. Vui lòng kiểm tra trạng thái hồ sơ.')
  }

  return (
    <form
      id="representation"
      className="v5-representation-form"
      onSubmit={submit}
      data-testid="representation-confirmation-panel"
      data-guide-slot="representation-confirmation"
      tabIndex="-1"
    >
      <header>
        <div><span className="v5-eyebrow">Việc cần xử lý</span><h2>Xác nhận quyền đại diện</h2></div>
        <StatusBadge>Chờ xác nhận</StatusBadge>
      </header>
      <p>Kiểm tra đúng Bất động sản, Môi giới, phạm vi và thời hạn trước khi xác nhận.</p>
      <dl className="v5-confirmation-summary" data-guide-slot="representation-confirmation-details">
        <div><dt>Mã bản ghi xác nhận</dt><dd className="v5-mono">{representation?.confirmation?.id ?? representation?.confirmationId ?? 'Chưa có'}</dd></div>
        <div><dt>Mã định danh BĐS</dt><dd className="v5-mono">{property?.id ?? representation?.propertyId}</dd></div>
        <div><dt>Người đại diện (Môi giới)</dt><dd>{partyDisplayName(visibleParties.agent)}<span className="v5-secondary-identity">Mã định danh: <span className="v5-mono">{partyReference(visibleParties.agent)}</span></span></dd></div>
        <div><dt>Sàn môi giới</dt><dd>{visibleParties.brokerageName}</dd></div>
        <div><dt>Phạm vi</dt><dd>{request.scope ?? 'Chưa có'}</dd></div>
        <div><dt>Hiệu lực</dt><dd>{formatDate(request.startsOn)} — {formatDate(request.expiresOn)}</dd></div>
      </dl>
      <label className="v5-review-checkbox" data-guide-slot="representation-confirmation-consent">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(event) => {
            setAccepted(event.target.checked)
            onPresentationGateChange?.(event.target.checked)
          }}
          required
        />
        <span>Tôi đã kiểm tra Bất động sản, người đại diện, phạm vi và thời hạn.</span>
      </label>
      {error ? <p className="v5-form-error" role="alert"><Warning weight="fill" aria-hidden="true" />{error}</p> : null}
      <div className="v5-form-actions">
        <button className="v5-primary-button" type="submit" disabled={presentationMode && !accepted} data-testid="confirm-representation" data-guide-slot="representation-confirmation-cta">
          Xác nhận quyền đại diện <Check weight="bold" aria-hidden="true" />
        </button>
        {presentationMode ? null : (
          <button
            className="v5-secondary-button"
            type="button"
            onClick={() => onDispatch({ type: V5_ACTIONS.DECLINE_REPRESENTATION, actor: 'seller', payload: {} })}
            data-testid="decline-representation"
          >
            Từ chối cấp quyền <X weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>
    </form>
  )
}

// After the Seller declines: the Agent can send the same request again; others see the outcome.
function RepresentationDeclinedPanel({ representation, canRequestAgain, onDispatch }) {
  const request = representation.request ?? {}
  return (
    <section id="representation" className="v5-representation-form" data-testid="representation-declined-panel" tabIndex="-1">
      <header>
        <div><span className="v5-eyebrow">Quyền đại diện</span><h2>Người bán đã từ chối cấp quyền đại diện</h2></div>
        <StatusBadge>Đã từ chối</StatusBadge>
      </header>
      <p>{canRequestAgain
        ? 'Trao đổi lại với Người bán, sau đó gửi lại yêu cầu xác nhận quyền đại diện.'
        : 'HNRE chưa khởi tạo Tin bán cho đến khi Người bán xác nhận quyền đại diện.'}</p>
      <dl className="v5-confirmation-summary">
        <div><dt>Phạm vi</dt><dd>{request.scope ?? 'Chưa có'}</dd></div>
        <div><dt>Hiệu lực</dt><dd>{formatDate(request.startsOn)} — {formatDate(request.expiresOn)}</dd></div>
      </dl>
      {canRequestAgain ? (
        <button
          className="v5-primary-button"
          type="button"
          onClick={() => onDispatch({ type: V5_ACTIONS.REQUEST_REPRESENTATION_AGAIN, actor: 'agent', payload: {} })}
          data-testid="request-representation-again"
        >
          Gửi lại yêu cầu <ArrowRight weight="bold" aria-hidden="true" />
        </button>
      ) : null}
    </section>
  )
}

function RepresentationLifecycle({ representation, listing, listingSharing, houseNowDistribution, incomingListing = null }) {
  const requested = Boolean(representation?.request ?? representation?.requestedAt)
  const confirmed = representation?.status === 'Đã xác nhận'
  const sharingConfirmed = listingSharing?.status === 'Đã xác nhận'
  const published = houseNowDistribution?.status === 'Đã phát hành'
  // A HouseNow-origin Tin bán starts public on HouseNow; the Người bán's confirmation verifies it there.
  const currentIndex = incomingListing
    ? (!requested ? 2 : !confirmed ? 3 : !published ? 4 : -1)
    : !requested ? 0 : !confirmed ? 1 : !listing ? 2 : !sharingConfirmed ? 3 : !published ? 4 : -1
  const stages = incomingListing ? [
    { label: 'Môi giới đăng tin trên HouseNow', status: incomingListing.houseNowListingId, done: true },
    { label: 'Đồng bộ với HNRE', status: 'Đã đồng bộ với HNRE', done: true },
    { label: 'HNRE gửi yêu cầu đến Người bán', status: requested ? 'Đã gửi tự động' : 'Chưa gửi', done: requested },
    {
      label: 'Người bán xác nhận',
      status: confirmed ? 'Đã xác nhận' : representation?.status === 'Đã từ chối' ? 'Đã từ chối' : requested ? 'Chờ xác nhận' : 'Chưa bắt đầu',
      done: confirmed,
    },
    {
      label: 'HNRE cấp Mã rao bán, xác thực tin HouseNow',
      status: published ? 'Đã xác thực quyền đại diện' : 'Chưa cấp Mã rao bán',
      done: published,
    },
  ] : [
    {
      label: 'Môi giới gửi thông tin',
      status: requested ? 'Đã gửi' : 'Chưa gửi',
      done: requested,
    },
    {
      label: 'Người bán xác nhận',
      status: confirmed ? 'Đã xác nhận' : representation?.status === 'Đã từ chối' ? 'Đã từ chối' : requested ? 'Chờ xác nhận' : 'Chưa bắt đầu',
      done: confirmed,
    },
    {
      label: 'HNRE cấp Mã rao bán',
      status: listing ? 'Tin bán đã khởi tạo' : 'Chưa cấp Mã rao bán',
      done: Boolean(listing),
    },
    {
      label: 'Người bán xác nhận chia sẻ',
      status: sharingConfirmed ? 'Đã xác nhận' : listing ? 'Chờ xác nhận' : 'Chưa bắt đầu',
      done: sharingConfirmed,
    },
    {
      label: 'Đăng lên HouseNow',
      status: published ? 'Đã phát hành' : sharingConfirmed ? 'Sẵn sàng đăng' : 'Chưa bắt đầu',
      done: published,
    },
  ]
  return (
    <section className="v5-representation-lifecycle" aria-labelledby="representation-lifecycle-title" data-testid="representation-lifecycle" data-guide-slot="listing-lifecycle">
      <header>
        <div><span className="v5-eyebrow">Trình tự trước giao dịch</span><h2 id="representation-lifecycle-title">Quyền đại diện → Tin bán</h2></div>
        <StatusBadge>{published ? 'Đã phát hành lên HouseNow' : listing ? 'Tin bán đã khởi tạo' : representation?.status ?? 'Chưa gửi'}</StatusBadge>
      </header>
      <ol>
        {stages.map((stage, index) => (
          <li className={stage.done ? 'is-done' : currentIndex === index ? 'is-current' : ''} key={stage.label}>
            <span aria-hidden="true">{stage.done ? <Check weight="bold" /> : index + 1}</span>
            <div><strong>{stage.label}</strong><small>{stage.status}</small></div>
          </li>
        ))}
      </ol>
    </section>
  )
}

// The HouseNow posting a Môi giới linked by NPID, as HNRE received it. Sync, representation,
// publication and transaction each keep their own status.
function HouseNowIncomingPanel({ incoming, representation, listing, distribution, transaction, canEdit, onDispatch }) {
  const content = incoming.content
  const verified = representation?.status === 'Đã xác nhận' && distribution?.status === 'Đã phát hành'
  const { photos } = useListingMedia(incoming.houseNowListingId)
  const [editing, setEditing] = useState(false)
  const hidden = incoming.hiddenFields ?? []
  const facts = [
    ['Giá', 'askingPrice', formatMoney(content.askingPrice)],
    ['Diện tích', 'area', formatArea(content.area)],
    ['Phòng ngủ', 'bedrooms', content.bedrooms],
    ['Dự án', 'project', content.project],
    ['Địa chỉ', 'address', content.address],
    ['Mã căn', 'unitCode', content.unitCode],
    ['Tầng', 'floor', content.floor],
    ['Tòa', 'tower', content.tower],
    ['Số toilet', 'bathroomCount', content.bathroomCount],
    ...Object.entries(SHEETS).map(([key, sheet]) => [sheet.title, key, content[key]]),
  ].filter(([, , value]) => value !== undefined && value !== '')
  const privateTag = (field) => (hidden.includes(field) ? <span className="v5-private-tag">Không công khai</span> : null)
  return (
    <section className="v5-panel" data-testid="housenow-incoming-panel">
      <header>
        <div>
          <span className="v5-eyebrow">Tin đăng từ HouseNow</span><h2>{content.title}{privateTag('title')}</h2>
          <p data-testid="housenow-content-source">{incoming.sellerEditedAt
            ? `Người bán đã chỉnh sửa lúc ${formatTimestamp(incoming.sellerEditedAt)}; HouseNow và HNRE hiển thị thông tin theo Người bán.`
            : 'Nội dung Môi giới đã nhập trên HouseNow, giữ nguyên khi đồng bộ sang HNRE.'}</p>
        </div>
        <StatusBadge>Đã đồng bộ với HNRE</StatusBadge>
      </header>
      {photos.length ? (
        <ul className="v5-housenow-photos" aria-label="Ảnh Môi giới tải lên HouseNow" data-testid="housenow-incoming-photos">
          {photos.map((photo) => <li key={photo.src}><img src={photo.src} alt={photo.name} /></li>)}
        </ul>
      ) : null}
      <dl className="v5-facts" data-testid="housenow-incoming-ids">
        <div><dt>Mã tin HouseNow</dt><dd className="v5-mono">{incoming.houseNowListingId}</dd></div>
        <div><dt>Mã định danh BĐS</dt><dd className="v5-mono">{incoming.propertyId}</dd></div>
        <div><dt>Mã rao bán</dt><dd className="v5-mono">{listing?.id ?? 'Cấp sau khi Người bán xác nhận'}</dd></div>
        {facts.map(([label, field, value]) => <div key={field}><dt>{label}{privateTag(field)}</dt><dd>{value}</dd></div>)}
        <div><dt>Môi giới</dt><dd>{incoming.broker.maskedName}<span className="v5-secondary-identity">{incoming.broker.organization}</span></dd></div>
      </dl>
      {content.description ? <p className="v5-housenow-description">{privateTag('description')}{content.description}</p> : null}
      <dl className="v5-facts v5-facts--compact" aria-label="Trạng thái tin đăng" data-testid="housenow-incoming-statuses">
        <div><dt>Đồng bộ</dt><dd><StatusBadge>Đã đồng bộ với HNRE</StatusBadge></dd></div>
        <div><dt>Quyền đại diện</dt><dd><StatusBadge>{representation?.status === 'Chưa gửi' ? 'Chưa gửi yêu cầu' : representation?.status === 'Chờ xác nhận' ? 'Chờ xác nhận quyền đại diện' : representation?.status ?? 'Chưa gửi yêu cầu'}</StatusBadge></dd></div>
        <div><dt>Phát hành tin</dt><dd><StatusBadge>{verified ? 'Đã xác thực trên HouseNow' : 'Đang hiển thị, chưa xác thực'}</StatusBadge></dd></div>
        <div><dt>Giao dịch</dt><dd><StatusBadge>{!transaction || ['Chờ Tin bán', 'Chờ khai báo'].includes(transaction.status) ? 'Chưa bắt đầu' : transaction.status}</StatusBadge></dd></div>
      </dl>
      <div className="v5-form-actions">
        {canEdit ? <button type="button" className="v5-primary-button" onClick={() => setEditing(true)} data-testid="edit-housenow-listing">Chỉnh sửa tin đăng</button> : null}
        <a className="v5-secondary-button" href={`#/housenow/tin/${incoming.houseNowListingId}`} data-testid="open-housenow-listing">Xem tin trên HouseNow <ArrowRight aria-hidden="true" /></a>
      </div>
      {editing ? (
        <WorkspaceDialog label="Chỉnh sửa tin đăng" testId="housenow-edit-dialog" onClose={() => setEditing(false)}>
          <HouseNowListingEditForm content={content} hiddenFields={incoming.hiddenFields} onDispatch={onDispatch} onDone={() => setEditing(false)} />
        </WorkspaceDialog>
      ) : null}
    </section>
  )
}

function ListingCreatedPanel({ listing, representation }) {
  if (!listing) return null
  const isPublished = listing.status === 'Đã phát hành'
  return (
    <section className="v5-panel" data-testid="listing-created-panel" data-guide-slot="listing-created">
      <header>
        <div><span className="v5-eyebrow">Tin bán HNRE</span><h2>Tin bán đã khởi tạo</h2></div>
        <StatusBadge>{isPublished ? 'Đã phát hành' : listing.status ?? 'Đã khởi tạo'}</StatusBadge>
      </header>
      <dl className="v5-facts">
        <div><dt>Mã rao bán</dt><dd className="v5-mono">{listing.id}</dd></div>
        {representation ? <div><dt>Quyền đại diện</dt><dd>{representation.status}</dd></div> : null}
        <div><dt>Kênh HouseNow</dt><dd><StatusBadge>{isPublished ? 'Đã phát hành' : 'Chưa phát hành'}</StatusBadge></dd></div>
      </dl>
    </section>
  )
}

// One field of the Người bán's edit form, with the switch that keeps it on or off the public listing.
function HouseNowEditField({ id, label, field, hiddenFields, onToggle, wide = false, children }) {
  const isPublic = !hiddenFields.includes(field)
  return (
    <div className={`v5-edit-field${wide ? ' v5-form-grid__wide' : ''}${isPublic ? '' : ' is-private'}`}>
      <div className="v5-edit-field__head">
        <label htmlFor={id}>{label}</label>
        <label className="v5-public-switch">
          <input type="checkbox" role="switch" checked={isPublic} onChange={() => onToggle(field)} aria-label={`Công khai ${label}`} data-testid={`public-${field}`} />
          <span>{isPublic ? 'Công khai' : 'Không công khai'}</span>
        </label>
      </div>
      {children}
    </div>
  )
}

// The Người bán corrects what the Môi giới entered and chooses which fields the public sees.
// Saving replaces the posting's content on HNRE and HouseNow; photos stay the Môi giới's and stay public.
function HouseNowListingEditForm({ content, hiddenFields: savedHidden = [], onDispatch, onDone }) {
  const [form, setForm] = useState(() => ({
    ...content,
    bedroomCount: content.bedroomLabel ? content.bedroomLabel.replace(' PN', '') : String(content.bedrooms ?? 'Studio'),
    askingPrice: String(content.askingPrice),
    area: String(content.area),
  }))
  const [hiddenFields, setHiddenFields] = useState(savedHidden)
  const [error, setError] = useState('')
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  const toggle = (field) => setHiddenFields((current) => (current.includes(field) ? current.filter((item) => item !== field) : [...current, field]))
  const fieldProps = { hiddenFields, onToggle: toggle }

  function submit(event) {
    event.preventDefault()
    setError('')
    const area = Number(String(form.area).replace(',', '.'))
    if (!form.title.trim() || !(Number(form.askingPrice) > 0) || !(area > 0)) {
      setError('Cần nhập tiêu đề, giá bán và diện tích sử dụng hợp lệ.')
      return
    }
    const { bedroomCount, ...rest } = form
    const next = JSON.parse(JSON.stringify({
      ...rest,
      ...bedroomFields(bedroomCount),
      title: form.title.trim(),
      description: form.description.trim(),
      project: form.project?.trim() || undefined,
      address: form.address?.trim() || undefined,
      unitCode: form.unitCode?.trim() || undefined,
      floor: form.floor?.trim() || undefined,
      tower: form.tower?.trim() || undefined,
      mainEntranceDirection: form.mainEntranceDirection || undefined,
      askingPrice: Number(form.askingPrice),
      area,
    }))
    const hidden = HOUSENOW_HIDEABLE_FIELDS.filter((field) => hiddenFields.includes(field))
    const unchanged = JSON.stringify(next) === JSON.stringify(content) && JSON.stringify(hidden) === JSON.stringify(savedHidden)
    if (unchanged || onDispatch({ type: V5_ACTIONS.EDIT_HOUSENOW_LISTING, actor: 'seller', payload: { content: next, hiddenFields: hidden } })) {
      onDone()
      return
    }
    setError('Không lưu được thay đổi. Kiểm tra lại thông tin tin đăng.')
  }

  return (
    <form className="v5-declaration-form" onSubmit={submit} data-testid="housenow-edit-form">
      <header>
        <div><span className="v5-eyebrow">Tin đăng HouseNow</span><h2>Chỉnh sửa tin đăng</h2></div>
      </header>
      <p>Thông tin Người bán lưu sẽ thay thế thông tin Môi giới đã nhập, trên cả HNRE và HouseNow. Tắt "Công khai" để ẩn một thông tin khỏi tin đăng; hình ảnh luôn được công khai.</p>
      <div className="v5-form-grid">
        <HouseNowEditField id="hn-edit-title" label="Tiêu đề" field="title" wide {...fieldProps}><input id="hn-edit-title" value={form.title} onChange={update('title')} maxLength={256} required /></HouseNowEditField>
        <HouseNowEditField id="hn-edit-description" label="Mô tả" field="description" wide {...fieldProps}><textarea id="hn-edit-description" value={form.description} onChange={update('description')} rows={5} /></HouseNowEditField>
        <HouseNowEditField id="hn-edit-project" label="Dự án" field="project" {...fieldProps}><input id="hn-edit-project" value={form.project ?? ''} onChange={update('project')} /></HouseNowEditField>
        <HouseNowEditField id="hn-edit-address" label="Địa chỉ" field="address" {...fieldProps}><input id="hn-edit-address" value={form.address ?? ''} onChange={update('address')} /></HouseNowEditField>
        <HouseNowEditField id="hn-edit-price" label="Giá bán (VND)" field="askingPrice" {...fieldProps}><MoneyInput id="hn-edit-price" value={form.askingPrice} onChange={(value) => setForm((current) => ({ ...current, askingPrice: value }))} required /></HouseNowEditField>
        <HouseNowEditField id="hn-edit-area" label="Diện tích sử dụng (m²)" field="area" {...fieldProps}><input id="hn-edit-area" inputMode="decimal" value={form.area} onChange={update('area')} required /></HouseNowEditField>
        <HouseNowEditField id="hn-edit-bedrooms" label="Số phòng ngủ" field="bedrooms" {...fieldProps}><select id="hn-edit-bedrooms" value={form.bedroomCount} onChange={update('bedroomCount')}>{BEDROOM_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></HouseNowEditField>
        <HouseNowEditField id="hn-edit-bathrooms" label="Số toilet" field="bathroomCount" {...fieldProps}><select id="hn-edit-bathrooms" value={form.bathroomCount} onChange={update('bathroomCount')}>{BATHROOM_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></HouseNowEditField>
        {Object.entries(SHEETS).map(([key, sheet]) => (
          <HouseNowEditField key={key} id={`hn-edit-${key}`} label={sheet.title} field={key} {...fieldProps}>
            <select id={`hn-edit-${key}`} value={form[key] ?? ''} onChange={update(key)} required={sheet.required}>
              {sheet.required ? null : <option value="">Chưa chọn</option>}
              {sheet.options.map((option) => <option key={option}>{option}</option>)}
            </select>
          </HouseNowEditField>
        ))}
        <HouseNowEditField id="hn-edit-unit" label="Mã căn" field="unitCode" {...fieldProps}><input id="hn-edit-unit" value={form.unitCode ?? ''} onChange={update('unitCode')} /></HouseNowEditField>
        <HouseNowEditField id="hn-edit-floor" label="Tầng" field="floor" {...fieldProps}><input id="hn-edit-floor" value={form.floor ?? ''} onChange={update('floor')} /></HouseNowEditField>
        <HouseNowEditField id="hn-edit-tower" label="Tòa" field="tower" {...fieldProps}><input id="hn-edit-tower" value={form.tower ?? ''} onChange={update('tower')} /></HouseNowEditField>
      </div>
      {error ? <p className="v5-form-error" role="alert"><Warning weight="fill" aria-hidden="true" />{error}</p> : null}
      <button className="v5-primary-button" type="submit" data-testid="save-housenow-listing">Lưu thay đổi <Check weight="bold" aria-hidden="true" /></button>
    </form>
  )
}

function formatArea(value) {
  return `${new Intl.NumberFormat('vi-VN').format(value)} m²`
}

// The value the Seller entered for a shared group, as shown once sharing is confirmed.
function sharingDetailText(group, details) {
  const value = details?.[group.detail]
  if (value === undefined) return null
  if (group.detail === 'desiredPrice') return formatMoney(value)
  if (group.detail === 'address') return `${value.street}, ${value.ward}, Hà Nội`
  return formatArea(value)
}

function ListingSharingPanel({
  listing,
  sharing,
  canConfirm,
  onDispatch,
  presentationMode = false,
  onPresentationGateChange,
}) {
  const [selectedGroups, setSelectedGroups] = useState(() => new Set(['identity', 'property', 'price', 'content', 'brokerage']))
  const [desiredPrice, setDesiredPrice] = useState(() => String(listing?.askingPrice?.value ?? ''))
  const [landArea, setLandArea] = useState('')
  const [builtArea, setBuiltArea] = useState('')
  const [addressWard, setAddressWard] = useState('')
  const [addressStreet, setAddressStreet] = useState('')
  const [accepted, setAccepted] = useState(false)
  if (!listing || (!canConfirm && !sharing)) return null

  const visibleGroups = sharing?.visibleGroups ?? LISTING_SHARING_GROUPS
    .filter(({ id }) => selectedGroups.has(id))
    .map(({ id }) => id)
  const locked = presentationMode || Boolean(sharing)

  function toggleGroup(group) {
    if (group.required || locked) return
    setSelectedGroups((current) => {
      const next = new Set(current)
      if (next.has(group.id)) next.delete(group.id)
      else next.add(group.id)
      return next
    })
  }

  function submit(event) {
    event.preventDefault()
    if (!accepted) return
    const entered = {
      desiredPrice: Number(desiredPrice),
      landArea: Number(landArea),
      builtArea: Number(builtArea),
      address: { ward: addressWard, street: addressStreet.trim() },
    }
    const details = Object.fromEntries(LISTING_SHARING_GROUPS
      .filter(({ id, detail }) => detail && visibleGroups.includes(id))
      .map(({ detail }) => [detail, entered[detail]]))
    onDispatch({
      type: V5_ACTIONS.CONFIRM_LISTING_SHARING,
      actor: 'seller',
      payload: { accepted: true, visibleGroups, details },
    })
  }

  function detailField(group, on) {
    if (sharing) {
      const text = sharingDetailText(group, sharing.details)
      return text ? <p className="v5-sharing-group__value">{text}</p> : null
    }
    if (!on) return null
    const inputProps = { disabled: locked, required: true, 'data-guide-locked': presentationMode ? 'true' : undefined }
    if (group.detail === 'desiredPrice') {
      return <label className="v5-sharing-group__field"><span>Giá mong muốn (VND)</span><MoneyInput value={desiredPrice} onChange={setDesiredPrice} {...inputProps} /></label>
    }
    if (group.detail === 'landArea' || group.detail === 'builtArea') {
      const [value, setValue] = group.detail === 'landArea' ? [landArea, setLandArea] : [builtArea, setBuiltArea]
      return <label className="v5-sharing-group__field"><span>{group.label} (m²)</span><input type="number" min="0.01" max="100000" step="0.01" inputMode="decimal" value={value} onChange={(event) => setValue(event.target.value)} {...inputProps} /></label>
    }
    return (
      <div className="v5-sharing-group__fields">
        <label className="v5-sharing-group__field"><span>Phường/Xã</span><select value={addressWard} onChange={(event) => setAddressWard(event.target.value)} {...inputProps}>
          <option value="" disabled>Chọn Phường/Xã tại Hà Nội</option>
          {HANOI_WARDS.map((ward) => <option key={ward} value={ward}>{ward}</option>)}
        </select></label>
        <label className="v5-sharing-group__field"><span>Địa chỉ chi tiết</span><input value={addressStreet} maxLength={200} placeholder="Số nhà, ngõ, đường" onChange={(event) => setAddressStreet(event.target.value)} {...inputProps} /></label>
      </div>
    )
  }

  const formContent = <>
    <div className="v5-sharing-groups" data-guide-slot="listing-sharing-groups">
      {LISTING_SHARING_GROUPS.map((group) => {
        const on = visibleGroups.includes(group.id)
        return (
          <div key={group.id} className={['v5-sharing-group', group.required ? 'is-required' : '', group.detail === 'address' && on && !sharing ? 'is-wide' : ''].filter(Boolean).join(' ')}>
            <label className="v5-sharing-group__toggle">
              <input type="checkbox" role="switch" checked={on} disabled={locked || group.required} data-guide-locked={presentationMode ? 'true' : undefined} onChange={() => toggleGroup(group)} />
              <span><strong>{group.label}</strong><small>{group.required ? 'Bắt buộc để nhận biết Tin bán' : 'Người bán có thể chọn chia sẻ'}</small></span>
            </label>
            {group.detail ? detailField(group, on) : null}
          </div>
        )
      })}
    </div>
    {canConfirm ? <>
      <label className="v5-review-checkbox" data-guide-slot="listing-sharing-consent">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(event) => {
            setAccepted(event.target.checked)
            onPresentationGateChange?.(event.target.checked)
          }}
        />
        <span>Tôi đã kiểm tra và xác nhận các thông tin được chia sẻ khi đăng Tin bán lên HouseNow.</span>
      </label>
      <button className="v5-primary-button" type="submit" disabled={!accepted} data-testid="confirm-listing-sharing" data-guide-slot="listing-sharing-cta">
        Xác nhận thông tin chia sẻ <Check weight="bold" aria-hidden="true" />
      </button>
    </> : null}
  </>

  return canConfirm ? (
    <form id="listing-sharing" className="v5-panel" onSubmit={submit} data-testid="listing-sharing-panel" data-guide-slot="listing-sharing" tabIndex="-1">
      <header><div><span className="v5-eyebrow">Người bán</span><h2>Xác nhận thông tin được chia sẻ</h2><p>Chọn đúng phạm vi dữ liệu trước khi Môi giới đăng Tin bán.</p></div><StatusBadge>Chờ xác nhận</StatusBadge></header>
      {formContent}
    </form>
  ) : (
    <section id="listing-sharing" className="v5-panel" data-testid="listing-sharing-panel" data-guide-slot="listing-sharing" tabIndex="-1">
      <header><div><span className="v5-eyebrow">Phạm vi công khai</span><h2>Thông tin chia sẻ đã được xác nhận</h2></div><StatusBadge>Đã xác nhận</StatusBadge></header>
      {formContent}
    </section>
  )
}

const DEFAULT_PLATFORMS = LISTING_PLATFORMS.filter(({ required }) => required).map(({ id }) => id)

// The listing platforms a Môi giới can post to; required ones stay checked.
function PlatformPicker({ selected, onChange }) {
  return (
    <fieldset className="v5-platform-picker" data-testid="listing-platform-picker">
      <legend>Nền tảng tin đăng</legend>
      {LISTING_PLATFORMS.map((platform) => (
        <label key={platform.id} className={`v5-sharing-group${platform.required ? ' is-required' : ''}`}>
          <span className="v5-platform-option">
            <input
              type="checkbox"
              checked={selected.includes(platform.id)}
              disabled={platform.required}
              onChange={(event) => onChange(LISTING_PLATFORMS
                .map(({ id }) => id)
                .filter((id) => (id === platform.id ? event.target.checked : selected.includes(id))))}
              data-testid={`listing-platform-${platform.id}`}
            />
            <strong>{platform.label}</strong>
          </span>
          <small>{platform.required ? 'Bắt buộc, dùng để khai báo giao dịch' : 'Đăng thêm'}</small>
        </label>
      ))}
    </fieldset>
  )
}

function platformLabel(platformId) {
  return LISTING_PLATFORMS.find(({ id }) => id === platformId)?.label ?? platformId
}

// Where the Tin bán is posted: one row per platform with its listing code, link and last update.
function ListingDistributionTable({ distributions }) {
  return (
    <div className="v5-table-scroll">
      <table className="v5-reconciliation-table v5-distribution-table" data-testid="listing-distributions">
        <thead><tr><th>Nền tảng</th><th>Mã tin đăng</th><th>Liên kết tin đăng</th><th>Thời gian cập nhật</th></tr></thead>
        <tbody>{distributions.map((row) => (
          <tr key={row.platform} data-testid={`listing-distribution-${row.platform}`}>
            <th>{platformLabel(row.platform)}</th>
            <td data-label="Mã tin đăng"><span className="v5-mono">{row.listingCode}</span></td>
            <td data-label="Liên kết tin đăng"><a href={row.url} {...(row.url.startsWith('#') ? {} : { target: '_blank', rel: 'noreferrer' })}>{row.url.startsWith('#') ? 'Xem trên HouseNow' : row.url.replace(/^https?:\/\/(www\.)?/, '')}</a></td>
            <td data-label="Thời gian cập nhật"><span>{formatTimestamp(row.updatedAt)}</span></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

// The Tin bán's listing platforms. Before publication the Agent picks platforms here, except on
// dossier screens (`showAction` false), where Tạo tin đăng opens the picker in a dialog. After
// publication it lists each platform's record, and the Agent can sync the Tin bán to all of them.
function ListingPublicationPanel({ listing, sharing, distribution, distributions, canPublish, canSync, showAction = true, showSync = true, onDispatch }) {
  const [platforms, setPlatforms] = useState(DEFAULT_PLATFORMS)
  if (!listing || (sharing?.status !== 'Đã xác nhận' && !distribution)) return null
  return (
    <section className="v5-panel" data-testid="housenow-publication-panel" data-guide-slot="listing-publication">
      <header>
        <div><span className="v5-eyebrow">Kênh phân phối Tin bán</span><h2>Tin đăng trên các nền tảng</h2><p>Chỉ phát hành các nhóm thông tin Người bán đã xác nhận.</p></div>
        <StatusBadge>{distribution?.status ?? (canPublish ? 'Sẵn sàng đăng' : 'Chờ Môi giới')}</StatusBadge>
      </header>
      {distributions ? <>
        <ListingDistributionTable distributions={distributions} />
        {showSync && canSync !== null ? <div className="v5-form-actions">
          <button
            className="v5-secondary-button"
            type="button"
            disabled={!canSync}
            title={canSync ? undefined : 'Không đồng bộ sau khi giao dịch đã được khai báo'}
            data-testid="sync-listing-platforms"
            onClick={() => onDispatch({
              type: V5_ACTIONS.SYNC_LISTING_TO_PLATFORMS,
              actor: 'agent',
              payload: { listingId: listing.id },
            })}
          ><ArrowsClockwise aria-hidden="true" />Đồng bộ thông tin lên các nền tảng</button>
        </div> : null}
      </> : <>
        <dl className="v5-facts v5-facts--compact" data-guide-slot="listing-publication-details">
          <div><dt>Mã rao bán</dt><dd className="v5-mono">{listing.id}</dd></div>
          <div><dt>Kênh nhận</dt><dd>HouseNow</dd></div>
          <div><dt>Xác nhận của Người bán</dt><dd>{sharing?.status ?? 'Chưa có'}</dd></div>
          <div><dt>HouseNow xác nhận đăng lúc</dt><dd>Chưa có</dd></div>
        </dl>
        {canPublish && showAction ? <>
          <PlatformPicker selected={platforms} onChange={setPlatforms} />
          <button
            className="v5-primary-button"
            type="button"
            data-testid="publish-to-housenow"
            data-guide-slot="listing-publication-cta"
            onClick={() => onDispatch({
              type: V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
              actor: 'agent',
              payload: { listingId: listing.id, platforms },
            })}
          >Đăng Tin bán lên {platforms.length > 1 ? `${platforms.length} nền tảng` : 'HouseNow'} <ArrowRight aria-hidden="true" /></button>
        </> : null}
      </>}
    </section>
  )
}

// Tạo tin đăng on dossier screens: the Agent picks the platforms, then posts the Tin bán to them.
function ListingPlatformsForm({ listing, onDispatch, onDone }) {
  const [platforms, setPlatforms] = useState(DEFAULT_PLATFORMS)
  return (
    <form
      className="v5-panel v5-platform-form"
      data-testid="listing-platforms-form"
      onSubmit={(event) => {
        event.preventDefault()
        if (onDispatch({ type: V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW, actor: 'agent', payload: { listingId: listing.id, platforms } })) onDone()
      }}
    >
      <header><div><span className="v5-eyebrow">Tạo tin đăng · {listing.id}</span><h2>Chọn nền tảng tin đăng</h2><p>Tin bán được đăng lên mọi nền tảng đã chọn theo phạm vi Người bán đã xác nhận.</p></div></header>
      <PlatformPicker selected={platforms} onChange={setPlatforms} />
      <div className="v5-form-actions">
        <button className="v5-primary-button" type="submit" data-testid="confirm-listing-platforms">Đăng tin lên {platforms.length} nền tảng <ArrowRight aria-hidden="true" /></button>
      </div>
    </form>
  )
}

// A VND amount typed as digits and shown with ',' between thousands; `value` holds the digits only.
function MoneyInput({ value, onChange, ...props }) {
  return (
    <input
      {...props}
      type="text"
      inputMode="numeric"
      value={value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
    />
  )
}

function DeclarationForm({ listing, onDispatch, presentationMode = false, presentationDocument = null, defaults = PRIMARY_DECLARATION_PAYLOAD }) {
  const [buyerRef, setBuyerRef] = useState(defaults.buyerRef)
  const [transactionValue, setTransactionValue] = useState(String(defaults.transactionValue))
  const [contractNumber, setContractNumber] = useState(defaults.contractNumber)
  const [contractDate, setContractDate] = useState(defaults.contractDate)
  const [notaryOffice, setNotaryOffice] = useState(defaults.notaryOffice)
  const [transferContract, setTransferContract] = useState(null)
  const [depositContract, setDepositContract] = useState(null)
  const [error, setError] = useState('')

  function fileMetadata(file) {
    if (!file) return null
    return {
      fileName: file.name,
      mimeType: file.type || 'application/pdf',
      sizeBytes: file.size,
    }
  }

  function submit(event) {
    event.preventDefault()
    setError('')
    if (!presentationDocument && (!transferContract || !transferContract.name.toLocaleLowerCase('vi').endsWith('.pdf'))) {
      setError('Cần tải lên Hợp đồng chuyển nhượng đã công chứng dạng PDF.')
      return
    }
    if (!presentationDocument && depositContract && !depositContract.name.toLocaleLowerCase('vi').endsWith('.pdf')) {
      setError('Hợp đồng đặt cọc phải là tệp PDF.')
      return
    }

    const documents = presentationDocument
      ? {
          transferContract: {
            fileName: presentationDocument.fileName,
            mimeType: presentationDocument.mimeType,
            sizeBytes: presentationDocument.sizeBytes,
          },
        }
      : { transferContract: fileMetadata(transferContract) }
    if (!presentationDocument && depositContract) documents.depositContract = fileMetadata(depositContract)
    const accepted = onDispatch({
      type: V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
      actor: 'agent',
      payload: {
        listingId: listing.id,
        buyerRef,
        transactionValue: Number(transactionValue),
        contractNumber,
        contractDate,
        notaryOffice,
        documents,
      },
    })
    if (!accepted) setError('Dữ liệu khai báo chưa hợp lệ hoặc giao dịch đã được submit.')
  }

  return (
    <form className="v5-declaration-form" onSubmit={submit} data-testid="transaction-declaration-form" data-guide-slot="transaction-declaration">
      <header>
        <div><span className="v5-eyebrow">Việc cần xử lý</span><h2>Khai báo giao dịch đã công chứng</h2></div>
        <StatusBadge>Sẵn sàng khai báo</StatusBadge>
      </header>
      <p>Thông tin Bất động sản, Tin bán và Người bán được lấy từ Listing đã khớp HouseNow.</p>
      <div className="v5-form-grid" data-guide-slot="transaction-declaration-details">
        <label><span>Mã rao bán</span><input value={listing.id} readOnly /></label>
        <label><span>Mã định danh Người mua</span><input value={buyerRef} onChange={(event) => setBuyerRef(event.target.value)} disabled={presentationMode} data-guide-locked={presentationMode ? 'true' : undefined} required /></label>
        <label><span>Giá trị giao dịch (VND)</span><MoneyInput value={transactionValue} onChange={setTransactionValue} disabled={presentationMode} data-guide-locked={presentationMode ? 'true' : undefined} required /></label>
        <label><span>Số hợp đồng</span><input value={contractNumber} onChange={(event) => setContractNumber(event.target.value)} disabled={presentationMode} data-guide-locked={presentationMode ? 'true' : undefined} required /></label>
        <label><span>Ngày hợp đồng</span><input type="date" value={contractDate} onChange={(event) => setContractDate(event.target.value)} disabled={presentationMode} data-guide-locked={presentationMode ? 'true' : undefined} required /></label>
        <label><span>Văn phòng công chứng</span><select value={notaryOffice} onChange={(event) => setNotaryOffice(event.target.value)} disabled={presentationMode} data-guide-locked={presentationMode ? 'true' : undefined} required>
          <option value="" disabled>Chọn VPCC theo phường</option>
          {NOTARY_WARDS.map((ward) => (
            <optgroup key={ward} label={`Phường ${ward}`}>
              {HANOI_NOTARY_OFFICES.filter((office) => office.ward === ward).map((office) => (
                <option key={office.name} value={office.name}>{office.name} · {office.address}</option>
              ))}
            </optgroup>
          ))}
        </select></label>
      </div>
      {presentationDocument ? (
        <div className="v5-upload-grid v5-upload-grid--preset" data-guide-slot="transaction-declaration-documents" aria-label="Tài liệu khai báo đã đính kèm">
          <article className="v5-document-preset">
            <FilePdf aria-hidden="true" />
            <span>
              <strong>{presentationDocument.fileName}</strong>
              <small>HĐ chuyển nhượng đã công chứng · {formatFileSize(presentationDocument.sizeBytes)}</small>
            </span>
            <a href={presentationDocument.href} target="_blank" rel="noreferrer">Mở PDF hợp đồng</a>
          </article>
        </div>
      ) : <div className="v5-upload-grid" data-guide-slot="transaction-declaration-documents">
        <label>
          <FilePdf aria-hidden="true" />
          <span><strong>HĐ chuyển nhượng đã công chứng</strong><small>Bắt buộc · PDF</small></span>
          <input aria-label="Hợp đồng chuyển nhượng đã công chứng" type="file" accept="application/pdf,.pdf" onChange={(event) => setTransferContract(event.target.files?.[0] ?? null)} required />
        </label>
        <label>
          <FileArrowUp aria-hidden="true" />
          <span><strong>Hợp đồng đặt cọc</strong><small>Tùy chọn · PDF</small></span>
          <input aria-label="Hợp đồng đặt cọc" type="file" accept="application/pdf,.pdf" onChange={(event) => setDepositContract(event.target.files?.[0] ?? null)} />
        </label>
      </div>}
      {error ? <p className="v5-form-error" role="alert"><Warning weight="fill" aria-hidden="true" />{error}</p> : null}
      <button className="v5-primary-button" type="submit" data-testid="submit-transaction-declaration" data-guide-slot="transaction-declaration-cta">
        Submit và chuyển hồ sơ sang Thuế <ArrowRight weight="bold" aria-hidden="true" />
      </button>
    </form>
  )
}

// The Agent's dossier actions, in journey order. Each stays visible and is enabled only once its
// gate opens: Báo cáo NCTT after the Seller confirms representation, Tạo tin đăng once the Seller
// has confirmed what the listing may share, Khai báo giao dịch once the listing is published.
function AgentActionBar({ roleId, declared, canCreateCma, canPublish, canDeclare, onPublish, onDeclare }) {
  return (
    <nav className="v5-action-bar" aria-label="Thao tác hồ sơ" data-testid="dossier-action-bar">
      {canCreateCma
        ? <a className="v5-action-bar__button" href={`#/vai-tro/${roleId}/cma/moi`} data-testid="dossier-open-cma"><ChartBar aria-hidden="true" />Tạo báo cáo NCTT</a>
        : <button type="button" className="v5-action-bar__button" disabled title="Mở sau khi Người bán xác nhận quyền đại diện" data-testid="dossier-open-cma"><ChartBar aria-hidden="true" />Tạo báo cáo NCTT</button>}
      <button
        type="button"
        className="v5-action-bar__button"
        disabled={!canPublish}
        title={canPublish ? undefined : 'Mở sau khi Người bán cấp quyền và xác nhận thông tin chia sẻ'}
        onClick={onPublish}
        data-testid="publish-to-housenow"
      ><Storefront aria-hidden="true" />Tạo tin đăng</button>
      <button
        type="button"
        className="v5-action-bar__button"
        disabled={!canDeclare}
        title={canDeclare ? undefined : declared ? 'Giao dịch đã được khai báo' : 'Mở sau khi tạo tin đăng'}
        onClick={onDeclare}
        data-testid="open-declaration"
      ><Stamp aria-hidden="true" />Khai báo giao dịch</button>
    </nav>
  )
}

function WorkspaceDialog({ label, testId, className = '', onClose, children }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.querySelector('input:not([readonly]), select, button')?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = previousOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [])

  return createPortal(
    <div className="gov-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section
        ref={dialogRef}
        className={`gov-dialog v5-declaration-dialog ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        data-testid={testId}
        onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); onClose() } }}
      >
        <button className="gov-icon-button v5-declaration-dialog__close" type="button" aria-label={`Đóng ${label.charAt(0).toLowerCase()}${label.slice(1)}`} onClick={onClose}><X aria-hidden="true" /></button>
        {children}
      </section>
    </div>,
    document.body,
  )
}

function DeclarationSummary({ declaration, transaction }) {
  if (!declaration) return null
  const transfer = declaration.documents?.transferContract
  const deposit = declaration.documents?.depositContract
  return (
    <section className="v5-panel" data-testid="declaration-summary" data-guide-slot="transaction-declaration-summary">
      <header><div><span className="v5-eyebrow">Nguồn HNRE</span><h2>Thông tin giao dịch được khai báo</h2></div><StatusBadge>Đã submit</StatusBadge></header>
      <dl className="v5-facts">
        <div><dt>Mã định danh giao dịch</dt><dd className="v5-mono">{transaction?.id}</dd></div>
        <div><dt>Người khai báo</dt><dd>{declaration.submittedBy === 'seller' ? 'Người bán' : 'Môi giới'}</dd></div>
        <div><dt>Hợp đồng</dt><dd>{declaration.contractNumber ?? 'Không có trong khai báo'}</dd></div>
        <div><dt>{declaration.submittedBy === 'seller' ? 'Thời điểm giao dịch' : 'Ngày hợp đồng'}</dt><dd>{declaration.contractDate}</dd></div>
        <div><dt>Giá trị giao dịch</dt><dd>{formatMoney(declaration.transactionValue)}</dd></div>
        <div><dt>VPCC</dt><dd>{declaration.notaryOffice ?? 'Không có trong khai báo'}</dd></div>
        {transfer || deposit ? <div><dt>Tài liệu</dt><dd>{[transfer?.fileName, deposit?.fileName].filter(Boolean).join(' · ')}</dd></div> : null}
      </dl>
    </section>
  )
}

// A transaction the Người bán declared from an external signal: who declared it, and whether the
// Môi giới the seller named has confirmed taking part. Only that Môi giới can confirm.
function OwnerDeclarationPanel({ ownerDeclaration, canConfirm, onDispatch }) {
  if (!ownerDeclaration) return null
  const broker = ownerDeclaration.broker
  return (
    <section id="broker-participation" className="v5-panel" data-testid="owner-declaration-panel" tabIndex="-1">
      <header>
        <div><span className="v5-eyebrow">Giao dịch do Người bán khai báo</span><h2>Môi giới tham gia giao dịch</h2></div>
        <StatusBadge>{ownerDeclaration.brokerStatus}</StatusBadge>
      </header>
      <dl className="v5-facts od-broker-facts">
        {broker ? <div><dt>Họ tên Môi giới</dt><dd>{broker.name}</dd></div> : <div><dt>Môi giới</dt><dd>Không thông qua môi giới</dd></div>}
        {broker?.brokerage ? <div><dt>Sàn Môi giới</dt><dd>{broker.brokerage}</dd></div> : null}
        {broker?.memberId ? <div><dt>Mã định danh Môi giới</dt><dd className="v5-mono">{broker.memberId}</dd></div> : null}
        <div><dt>Thời gian khai báo</dt><dd>{formatTimestamp(ownerDeclaration.declaredAt)}</dd></div>
        {ownerDeclaration.brokerConfirmedAt ? <div><dt>Môi giới xác nhận lúc</dt><dd>{formatTimestamp(ownerDeclaration.brokerConfirmedAt)}</dd></div> : null}
      </dl>
      {broker && !broker.memberId ? <p className="v5-empty-copy">Môi giới này chưa có tài khoản HNRE nên chưa thể xác nhận tham gia trên hệ thống.</p> : null}
      {canConfirm ? (
        <div className="v5-form-actions">
          <button
            type="button"
            className="v5-primary-button"
            data-testid="confirm-broker-participation"
            onClick={() => onDispatch({
              type: V5_ACTIONS.CONFIRM_BROKER_PARTICIPATION,
              actor: 'agent',
              payload: { confirmedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') },
            })}
          ><Check aria-hidden="true" />Xác nhận tham gia giao dịch</button>
        </div>
      ) : null}
    </section>
  )
}

function HouseNowSnapshotPanel({ snapshot }) {
  if (!snapshot) return null
  return (
    <section className="v5-panel" data-testid="house-now-snapshot" data-guide-slot="listing-housenow-snapshot">
      <header>
        <div><span className="v5-eyebrow">Nguồn dữ liệu Tin bán</span><h2>Dữ liệu HouseNow đã khớp</h2></div>
        <StatusBadge>Đã khớp Mã định danh BĐS · Mã rao bán</StatusBadge>
      </header>
      <dl className="v5-facts v5-facts--compact">
        <div><dt>External Listing ID</dt><dd className="v5-mono">{snapshot.externalListingId}</dd></div>
        <div><dt>Phiên bản nguồn</dt><dd className="v5-mono">{snapshot.sourceVersion}</dd></div>
        <div><dt>Cập nhật tại HouseNow</dt><dd>{formatTimestamp(snapshot.sourceUpdatedAt)}</dd></div>
        <div><dt>Đối soát định danh</dt><dd>Đã khớp Mã định danh BĐS · Mã rao bán</dd></div>
        <div><dt>Phân phối từ HNRE</dt><dd>Đã phát hành</dd></div>
      </dl>
    </section>
  )
}

function OpsControls({ projection, nextMilestone, onDispatch, presentationMode = false, source357 = TRANSACTION_357_FIXTURE }) {
  const transactionReady = Boolean(projection.transaction?.id)
  const synced357 = Boolean(projection.transactionSource357)
  const processingDone = transactionReady && !nextMilestone
  return (
    <section className="v5-ops-controls" data-testid="ops-controls" data-guide-slot="external-sync">
      <header>
        <div><span className="v5-eyebrow">Vận hành HNRE</span><h2>Đồng bộ nguồn và tiến độ</h2></div>
        <span className="v5-mono">{projection.caseId}</span>
      </header>
      <div className="v5-sync-grid">
        <article className={presentationMode ? 'is-reference-only' : ''} data-guide-slot="external-sync-357">
          <Database aria-hidden="true" />
          <div><h3>Giao dịch từ {HOUSING_MARKET_INFORMATION_SYSTEM_NAME}</h3><p>{presentationMode ? 'Nguồn tham chiếu ngoài flow hướng dẫn; không cần thao tác ở bước này.' : `Dữ liệu được đồng bộ về từ ${HOUSING_MARKET_INFORMATION_SYSTEM_NAME} sau đó đối soát từng trường với khai báo HNRE.`}</p></div>
          <StatusBadge>{presentationMode ? 'Chỉ xem' : synced357 ? 'Đã đồng bộ' : transactionReady ? 'Sẵn sàng' : 'Chờ Mã định danh giao dịch'}</StatusBadge>
          <button
            type="button"
            disabled={presentationMode || !transactionReady || synced357}
            data-guide-locked={presentationMode ? 'true' : undefined}
            data-testid="sync-357"
            onClick={() => onDispatch({
              type: V5_ACTIONS.SYNC_TRANSACTION_FROM_357,
              actor: 'vmls',
              payload: source357,
            })}
          >
            {synced357 ? <Check aria-hidden="true" /> : <Database aria-hidden="true" />}
            {presentationMode ? 'Nguồn tham chiếu · Không cần thao tác' : synced357 ? `Đã đồng bộ từ ${HOUSING_MARKET_INFORMATION_SYSTEM_NAME}` : `Đồng bộ từ ${HOUSING_MARKET_INFORMATION_SYSTEM_NAME}`}
          </button>
        </article>
        <article data-guide-slot="external-sync-progress">
          <Clock aria-hidden="true" />
          <div><h3>Thuế và VPĐKĐĐ</h3><p>{presentationMode ? 'Một thao tác hướng dẫn nhận lần lượt hai event Thuế đã cấu hình.' : 'Hệ thống tự đồng bộ trạng thái lúc 0h hàng ngày hoặc đồng bộ thủ công bằng cách ấn nút dưới'}</p></div>
          <StatusBadge>{nextMilestone ? `Mốc ${nextMilestone.sequence}/6` : transactionReady ? 'Đã hoàn tất' : 'Chờ Mã định danh giao dịch'}</StatusBadge>
          {processingDone ? null : <div className="v5-next-event" data-guide-slot="external-sync-next"><span>Bản tin tiếp theo</span><strong>{nextMilestone?.label ?? 'Chưa có'}</strong></div>}
          <button
            type="button"
            disabled={!nextMilestone}
            data-testid="advance-processing"
            data-guide-slot="external-sync-cta"
            onClick={() => onDispatch({
              type: V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
              actor: 'vmls',
              payload: {},
            })}
          >
            {processingDone
              ? <><Check aria-hidden="true" /> Đã hoàn thành giao dịch và thông báo đến người bán, người mua</>
              : <><ArrowRight aria-hidden="true" /> {presentationMode ? 'Đồng bộ dữ liệu từ Cơ quan Thuế' : 'Đồng bộ từ Thuế và VPĐKĐĐ'}</>}
          </button>
        </article>
      </div>
    </section>
  )
}

function ReconciliationPanel({ source, reconciliation }) {
  if (!source && !reconciliation) return null
  const fields = reconciliation?.fields ?? reconciliation?.results ?? []
  return (
    <section className="v5-panel" data-testid="reconciliation-panel" data-guide-slot="external-sync-reconciliation">
      <header>
        <div><span className="v5-eyebrow">Đối soát hai nguồn</span><h2>HNRE ↔ {HOUSING_MARKET_INFORMATION_SYSTEM_NAME}</h2></div>
        <StatusBadge>{reconciliationLabel(reconciliation?.status ?? reconciliation?.overallStatus ?? 'Đã đồng bộ')}</StatusBadge>
      </header>
      <dl className="v5-facts v5-facts--compact">
        <div><dt>Mã giao dịch của {HOUSING_MARKET_INFORMATION_SYSTEM_NAME}</dt><dd className="v5-mono">{source?.transactionCode}</dd></div>
        <div><dt>Cập nhật tại nguồn</dt><dd>{formatTimestamp(source?.sourceUpdatedAt)}</dd></div>
      </dl>
      {fields.length ? (
        <div className="v5-table-scroll"><table className="v5-reconciliation-table">
          <thead><tr><th>Trường</th><th>Khai báo HNRE</th><th>Nguồn {HOUSING_MARKET_INFORMATION_SYSTEM_NAME}</th><th>Kết quả</th></tr></thead>
          <tbody>{fields.map((field) => (
            <tr key={field.field ?? field.key}>
              <th>{field.label ?? reconciliationFieldLabel(field.field)}</th>
              <td>{reconciliationValue(field.field, field.vmlsValue ?? field.declaredValue)}</td>
              <td>{reconciliationValue(field.field, field.source357Value ?? field.sourceValue ?? field.value357)}</td>
              <td><StatusBadge>{reconciliationLabel(field.status)}</StatusBadge></td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : null}
    </section>
  )
}

function ProcessingPanel({ processing }) {
  const obligations = processing?.financialObligations ?? []
  const events = processing?.externalEvents ?? []
  const tax = processing?.tax
  const land = processing?.landRegistry
  if (!tax && !land && !events.length) return null

  return (
    <section className="v5-panel" data-testid="processing-panel" data-guide-slot="processing-summary">
      <header><div><span className="v5-eyebrow">Tiến độ hồ sơ</span><h2>Thuế → Văn phòng đăng ký đất đai</h2></div></header>
      <div className="v5-processing-cases" data-guide-slot="processing-route">
        <article data-guide-slot="processing-tax"><span>Cơ quan Thuế</span><strong>{readableStatus(tax?.status)}</strong>{tax && Object.hasOwn(tax, 'sourceCaseId') ? <small>{tax.sourceCaseId ?? 'Chưa có mã hồ sơ nguồn'}</small> : null}{tax?.appointmentRef ? <small>Giấy hẹn: {tax.appointmentRef}</small> : null}</article>
        <ArrowRight aria-hidden="true" />
        <article className={land ? '' : 'is-locked'} data-guide-slot="processing-land-registry"><span>VPĐKĐĐ</span><strong>{readableStatus(land?.status)}</strong>{!land || Object.hasOwn(land, 'sourceCaseId') ? <small>{land?.sourceCaseId ?? (land ? 'Chờ mã hồ sơ nguồn' : 'Mở sau khi hoàn thành nghĩa vụ tài chính')}</small> : null}</article>
      </div>
      {obligations.length ? <div className="v5-obligations" data-guide-slot="processing-obligations">{obligations.map((item) => (
        <div key={item.id ?? item.type}><span>{obligationDisplay(item)}</span><StatusBadge>{item.status === 'Đã hoàn thành' ? 'Đã đóng' : item.status}</StatusBadge></div>
      ))}</div> : null}
      {events.length ? <ol className="v5-timeline" data-guide-slot="processing-timeline">{events.map((event) => (
        <li key={event.id ?? `${event.source}-${event.sourceUpdatedAt}`}><span><CheckCircle weight="fill" aria-hidden="true" /></span><div><strong>{event.label ?? event.milestone}</strong><p>{event.rawStatus ?? event.normalizedStatus ?? event.status}</p><small>{event.source === 'tax' ? 'Cơ quan Thuế' : 'VPĐKĐĐ'} · {formatTimestamp(event.receivedAt ?? event.sourceUpdatedAt)}</small></div></li>
      ))}</ol> : null}
    </section>
  )
}

function RoleInbox({ notifications, workItems, onOpenNotification, locked = false }) {
  function workItemStatus(item) {
    const representationWork = Boolean(item.representationId)
      || item.type === 'representation_confirmation'
      || String(item.title ?? item.label ?? '').toLocaleLowerCase('vi').includes('quyền đại diện')
    const resolved = item.status === 'resolved' || item.status === 'Đã xác nhận'
    if (representationWork) return resolved ? 'Đã xác nhận' : 'Cần xác nhận trong HNRE'
    return resolved ? 'Đã kết thúc theo trạng thái nguồn' : 'Cần thực hiện ngoài HNRE'
  }

  return (
    <section className="v5-panel" id="inbox" data-testid="role-inbox" data-guide-slot="role-inbox" tabIndex="-1">
      <header><div><span className="v5-eyebrow">Hộp thư theo tài khoản</span><h2>Thông báo và việc cần làm</h2></div><span>{notifications.length} thông báo</span></header>
      <div className="v5-inbox-grid">
        <div data-guide-slot="role-inbox-notifications">
          <h3>Thông báo</h3>
          {notifications.length ? notifications.map((notification) => (
            <button key={notification.id} type="button" className={notification.readAt ? 'v5-inbox-item' : 'v5-inbox-item is-unread'} disabled={locked} data-guide-locked={locked ? 'true' : undefined} onClick={() => onOpenNotification(notification)}>
              <strong>{notification.title}</strong><span>{notification.body ?? notification.message}</span><time>{formatTimestamp(notification.createdAt)}</time>
              {notification.statusLabel ? <span className="od-inbox-meta"><StatusBadge>{notification.statusLabel}</StatusBadge><span>{notification.sourceLabel}</span>{notification.statusLabel === 'Chờ khai báo' ? <em>{notification.actionLabel} →</em> : null}</span> : null}
            </button>
          )) : <p className="v5-empty-copy">Chưa có thông báo cho tài khoản này.</p>}
        </div>
        <div data-guide-slot="role-inbox-work-items">
          <h3>Việc cần làm</h3>
          {workItems.length ? workItems.map((item) => (
            <article className="v5-work-item" key={item.id}>
              <strong>{item.title ?? item.label}</strong><span>{item.body ?? item.description ?? item.instruction}</span><StatusBadge>{workItemStatus(item)}</StatusBadge>
            </article>
          )) : <p className="v5-empty-copy">Không có việc ngoài HNRE ở thời điểm này.</p>}
        </div>
      </div>
    </section>
  )
}

function PropertyList({ items, roleId, onOpen, onOpenListings }) {
  return (
    <section className="v5-panel v5-property-list" data-testid="property-list">
      <header><div><span className="v5-eyebrow">Hồ sơ Bất động sản</span><h2>Bất động sản của tài khoản</h2></div><span>{items.length} Bất động sản</span></header>
      {items.length ? (
        <ul>
          {items.map((item) => (
            <li key={item.property.id}>
              <button type="button" className="v5-property-row" onClick={() => onOpen(item)} data-testid={`property-row-${item.property.id}`}>
                <span className="v5-property-row__title"><strong>{item.property.label}</strong><small>{formatLocation(item.property.location)}</small></span>
                <span className="v5-property-row__ids v5-mono">
                  <span>{item.property.id}</span>
                  <span>{item.listing?.id ?? 'Mã rao bán chưa cấp'}</span>
                  {item.transaction?.id ? <span>{item.transaction.id}</span> : null}
                </span>
                <StatusBadge>{item.status}</StatusBadge>
                <ArrowRight weight="bold" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="v5-property-list__empty">
          <p className="v5-empty-copy">{roleId === 'agent'
            ? 'Chưa có Bất động sản được đại diện. Tìm Bất động sản trong Tin bán có định danh để đăng ký quyền bán.'
            : 'Chưa có Bất động sản nào được chia sẻ với tài khoản này.'}</p>
          {roleId === 'agent' ? (
            <button type="button" className="v5-primary-button" onClick={onOpenListings} data-testid="property-list-find">
              <MagnifyingGlass weight="bold" aria-hidden="true" /> Tìm Bất động sản
            </button>
          ) : null}
        </div>
      )}
    </section>
  )
}

function dossierStatus(projection, roleId) {
  if (projection.transaction?.completedAt) return 'Đã hoàn thành sang tên'
  if (projection.processing?.landRegistry) return readableStatus(projection.processing.landRegistry.status)
  if (projection.processing?.tax) return readableStatus(projection.processing.tax.status)
  if (projection.transaction?.id) return 'Đã tạo giao dịch và chuyển sang Thuế'
  if (roleId === 'buyer') return 'Chưa có giao dịch được chia sẻ'
  if (projection.incomingListing && projection.listing) return 'Đã xác thực quyền đại diện trên HouseNow'
  if (projection.incomingListing && projection.representation?.status === 'Chưa gửi') return 'Đã đồng bộ với HNRE, chờ gửi yêu cầu'
  if (projection.houseNowDistribution?.status === 'Đã phát hành') return 'Tin bán đã phát hành lên HouseNow'
  if (projection.listingSharing?.status === 'Đã xác nhận') return 'Chờ Môi giới đăng Tin bán lên HouseNow'
  if (projection.listing) return 'Chờ Người bán xác nhận thông tin chia sẻ'
  if (!projection.representation) return 'Chưa có giao dịch được chia sẻ'
  if (projection.representation?.status === 'Chờ xác nhận') return 'Chờ Người bán xác nhận'
  if (projection.representation?.status === 'Đã từ chối') return 'Người bán từ chối cấp quyền đại diện'
  if (projection.sellerPosting) return 'Đã đăng công khai, chờ Môi giới đăng ký quyền bán'
  return 'Chờ gửi thông tin đến Người bán'
}

function roleIntro(roleId, projection) {
  if (projection.ownerDeclaration) {
    const awaitingBroker = projection.ownerDeclaration.brokerStatus === 'Chờ Môi giới xác nhận'
    const copy = {
      agent: awaitingBroker
        ? ['Xác nhận tham gia giao dịch', 'Người bán đã khai giao dịch và cho biết giao dịch thông qua bạn; kiểm tra rồi xác nhận tham gia.']
        : ['Hồ sơ giao dịch', 'Giao dịch do Người bán khai báo; theo dõi tiến độ Thuế và VPĐKĐĐ.'],
      brokerage: ['Giám sát giao dịch', 'Giao dịch do Người bán khai báo có nêu Môi giới của sàn; theo dõi xác nhận và tiến độ.'],
      seller: ['Hồ sơ giao dịch', 'Bạn đã khai giao dịch; HNRE đã chuyển hồ sơ sang Thuế và cập nhật tiến độ tại đây.'],
    }
    if (copy[roleId]) return copy[roleId]
  }
  const representationPending = projection.representation?.status === 'Chờ xác nhận'
  const representationDeclined = projection.representation?.status === 'Đã từ chối'
  const listingReady = Boolean(projection.listing)
  if (projection.incomingListing && !projection.transaction?.id) {
    if (roleId === 'agent' && !listingReady && !representationDeclined && !representationPending) {
      return ['Xin quyền đại diện', 'Tin đăng HouseNow đã liên kết với hồ sơ; bổ sung phạm vi và thời hạn rồi gửi yêu cầu đến Người bán.']
    }
  }
  const copy = {
    agent: listingReady
      ? projection.houseNowDistribution
        ? ['Khai báo giao dịch', 'Tin bán đã phát hành lên HouseNow; tiếp tục khai báo giao dịch đã công chứng và bàn giao hồ sơ sang Thuế.']
        : projection.listingSharing
          ? ['Đăng Tin bán', 'Người bán đã xác nhận thông tin chia sẻ; phát hành Tin bán lên HouseNow.']
          : ['Chờ xác nhận thông tin chia sẻ', 'Tin bán đã khởi tạo; Người bán cần xác nhận phạm vi dữ liệu trước khi phát hành.']
      : representationDeclined
        ? ['Gửi lại yêu cầu quyền đại diện', 'Người bán đã từ chối cấp quyền đại diện; trao đổi lại và gửi lại yêu cầu.']
        : ['Thiết lập quyền đại diện', 'Gửi phạm vi và thời hạn đại diện để Người bán kiểm tra trước khi HNRE khởi tạo Tin bán.'],
    brokerage: listingReady
      ? ['Giám sát giao dịch', 'Theo dõi Tin bán, khai báo của Môi giới và tiến độ liên cơ quan, không có gate duyệt.']
      : ['Giám sát quyền đại diện', 'Theo dõi đề nghị của Môi giới và xác nhận của Người bán; Sàn không xác nhận thay hai bên.'],
    seller: representationPending
      ? ['Xác nhận quyền đại diện', 'Kiểm tra Bất động sản, Môi giới, phạm vi và thời hạn trước khi xác nhận.']
      : ['Hồ sơ của Người bán', representationDeclined
        ? 'Bạn đã từ chối cấp quyền đại diện; Môi giới có thể gửi lại yêu cầu.'
        : projection.listingSharing
        ? 'Thông tin chia sẻ đã được xác nhận; theo dõi Tin bán và các thông báo liên quan.'
        : listingReady
          ? 'Xác nhận thông tin được chia sẻ trước khi Tin bán được đăng lên HouseNow.'
          : 'Chờ Môi giới gửi thông tin quyền đại diện.'],
    buyer: projection.transaction?.id
      ? ['Hồ sơ của Người mua', 'Theo dõi tiến độ và nhận thông báo đến lấy Giấy chứng nhận khi hoàn tất.']
      : ['Hồ sơ của Người mua', 'Chưa có giao dịch nào được chia sẻ với tài khoản này.'],
    vmls: ['Điều phối nguồn dữ liệu', `Đồng bộ giao dịch từ ${HOUSING_MARKET_INFORMATION_SYSTEM_NAME} và nhận từng event Thuế → VPĐKĐĐ.`],
  }
  return copy[roleId] ?? copy.agent
}

export function V5Workspace({
  role,
  account = null,
  projection,
  unreadCount = 0,
  nextMilestone = null,
  onDispatch,
  onLogout,
  onOpenDossier,
  onOpenLanding,
  appsHash = null,
  onReset,
  vneidControl = null,
  presentationMode = false,
  presentationDocument = null,
  onPresentationGateChange,
  workspaceView: controlledWorkspaceView,
  onWorkspaceViewChange,
  // Without `section` the workspace renders as one page (used by the guided tutorial).
  // With it, each sidebar entry is its own screen: 'list', 'notifications', 'dossier', 'register'.
  section = null,
  onNavigate = () => {},
  // Rendered as the main content when `section` is 'cma' (agent workspace only).
  cmaView = null,
  // Every case's projection for this role, for Danh sách BĐS and Thông báo; `projection` stays the
  // selected dossier. Without it the workspace shows the one `projection` (guided tutorial).
  caseProjections = null,
  // Checks an NPID for a new Tin bán: { caseId, property } or { error }.
  lookupNpid = null,
  // Fixtures of the selected dossier's case.
  source357 = TRANSACTION_357_FIXTURE,
  declarationDefaults = PRIMARY_DECLARATION_PAYLOAD,
  // Seller declaration invitations from external signals; opening one calls onNavigate('declaration', id).
  extraNotifications = [],
  // Rendered as the main content when `section` is 'signals' or 'declaration'.
  declarationView = null,
}) {
  const [uncontrolledWorkspaceView, setUncontrolledWorkspaceView] = useState('overview')
  const [declarationOpen, setDeclarationOpen] = useState(false)
  const [platformsOpen, setPlatformsOpen] = useState(false)
  const overviewTabRef = useRef(null)
  const propertyHistoryTabRef = useRef(null)
  const workspaceView = controlledWorkspaceView === undefined
    ? uncontrolledWorkspaceView
    : controlledWorkspaceView === 'property-history' ? 'property-history' : 'overview'
  const [title, description] = roleIntro(role.id, projection)
  const RoleIcon = ROLE_ICONS[role.id] ?? User
  const cases = caseProjections ?? [{ caseId: projection.caseId, isPrimary: true, projection }]
  // Notifications and work items of every case, newest first, tagged with the case they open.
  const notifications = cases
    .flatMap(({ caseId, projection: item }) => (item?.notifications ?? []).map((notification) => ({
      ...notification, caseId, propertyId: item.property?.id,
    })))
    .concat(extraNotifications)
    .sort((left, right) => (caseProjections ? Date.parse(right.createdAt) - Date.parse(left.createdAt) : 0))
  const workItems = cases.flatMap(({ projection: item }) => item?.workItems ?? [])
  const parties = projection.parties ?? projection.representation?.parties
  const openNotification = (notification) => {
    if (notification.declarationSignalId) {
      onNavigate('declaration', notification.declarationSignalId)
      return
    }
    changeWorkspaceView('overview')
    onDispatch({
      type: V5_ACTIONS.MARK_NOTIFICATION_READ,
      actor: role.id,
      payload: { notificationId: notification.id },
    }, notification.caseId)
    if (notification.transactionId) {
      onOpenDossier(notification.transactionId)
      return
    }
    if (section && notification.propertyId) onNavigate('dossier', notification.propertyId)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const target = notification.listingId
          ? document.getElementById('listing-sharing')
          : document.getElementById('representation')
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        target?.focus({ preventScroll: true })
      })
    })
  }

  const currentStatus = useMemo(() => dossierStatus(projection, role.id), [projection, role.id])

  const canRequestRepresentation = role.id === 'agent'
    && hasAction(projection, V5_ACTIONS.REQUEST_SELLER_CONFIRMATION)
  const canConfirmRepresentation = role.id === 'seller'
    && hasAction(projection, V5_ACTIONS.CONFIRM_REPRESENTATION)
  const canSubmitDeclaration = role.id === 'agent'
    && Boolean(projection.listing)
    && hasAction(projection, V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION)
  const canConfirmListingSharing = role.id === 'seller'
    && hasAction(projection, V5_ACTIONS.CONFIRM_LISTING_SHARING)
  const canPublishToHouseNow = role.id === 'agent'
    && hasAction(projection, V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW)
  const showPendingRepresentation = projection.representation?.status === 'Chờ xác nhận'
    && !canConfirmRepresentation
  const canRequestRepresentationAgain = role.id === 'agent'
    && hasAction(projection, V5_ACTIONS.REQUEST_REPRESENTATION_AGAIN)
  const hasDossier = Boolean(projection.property)
  // Danh sách BĐS: for Người bán, Môi giới and Vận hành, a property only once an Agent has
  // requested its selling rights; the Người mua only with a transaction.
  const propertyListItems = cases
    .filter(({ projection: item }) => {
      if (!item?.property) return false
      const requested = Boolean(item.representation?.status) && item.representation.status !== 'Chưa gửi'
      if (role.id === 'buyer') return true
      return requested || Boolean(item.sellerPosting) || Boolean(item.incomingListing) || Boolean(item.ownerDeclaration)
    })
    .map(({ projection: item }) => ({
      property: item.property,
      listing: item.listing,
      transaction: item.transaction,
      status: dossierStatus(item, role.id),
      dossierId: item.transaction?.id ?? item.property.id,
    }))
  const lockedNavigation = presentationMode ? {
    ...guideLockAttributes(true),
    tabIndex: -1,
    onClick: (event) => event.preventDefault(),
  } : {}

  function changeWorkspaceView(nextView) {
    if (nextView !== 'overview' && nextView !== 'property-history') return false
    if (nextView === workspaceView) return true
    if (controlledWorkspaceView === undefined) {
      setUncontrolledWorkspaceView(nextView)
      return true
    }
    return onWorkspaceViewChange?.(nextView) === true
  }

  function activateWorkspaceView(event, nextView) {
    if (changeWorkspaceView(nextView)) return
    event.preventDefault()
    const selectedRef = workspaceView === 'overview' ? overviewTabRef : propertyHistoryTabRef
    selectedRef.current?.focus()
  }

  function openOverviewTarget(event, targetId) {
    event.preventDefault()
    if (!changeWorkspaceView('overview')) return
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const target = document.getElementById(targetId)
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        target?.focus({ preventScroll: true })
      })
    })
  }

  function handleWorkspaceTabKeyDown(event) {
    const tabOrder = ['overview', 'property-history']
    const currentIndex = tabOrder.indexOf(workspaceView)
    let nextIndex = null
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabOrder.length
    if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabOrder.length) % tabOrder.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = tabOrder.length - 1
    if (nextIndex === null) return

    event.preventDefault()
    const nextView = tabOrder[nextIndex]
    const accepted = changeWorkspaceView(nextView)
    const targetRef = accepted
      ? nextView === 'overview' ? overviewTabRef : propertyHistoryTabRef
      : workspaceView === 'overview' ? overviewTabRef : propertyHistoryTabRef
    targetRef.current?.focus()
  }

  return (
    <div className="v5-app" data-testid="app-shell" data-presentation-mode={presentationMode ? 'true' : undefined}>
      <a className="skip-link" href="#workspace-main">Bỏ qua điều hướng</a>
      <header className="v5-app-header" data-guide-slot="workspace-header">
        <button type="button" className="v5-brand-button" onClick={onOpenLanding} aria-label="Về trang chủ HNRE" data-guide-slot="workspace-brand" data-guide-locked={presentationMode ? 'true' : undefined} disabled={presentationMode}><BrandMark inverse /></button>
        {appsHash ? (
          <nav className="v5-header-nav" aria-label="Điều hướng tài khoản">
            <a href="#/" data-testid="workspace-nav-home">Trang chủ</a>
            <a href={appsHash} data-testid="workspace-nav-apps">Ứng dụng của tôi</a>
          </nav>
        ) : <span aria-hidden="true" />}
        <div className="v5-header-actions">
          {vneidControl ? <span className="v5-external-control" inert={presentationMode ? '' : undefined} {...guideLockAttributes(presentationMode)}>{vneidControl}</span> : null}
          <NotificationCenter notifications={notifications} unreadCount={unreadCount} onOpen={openNotification} onOpenScreen={section ? () => onNavigate('notifications') : null} locked={presentationMode} />
          <div className="v5-account" data-guide-slot="workspace-role" data-testid="workspace-account" {...guideLockAttributes(presentationMode)}><RoleIcon aria-hidden="true" /><span><strong>{account?.displayName ?? role.label}</strong>{account ? <small>{account.memberCode}</small> : null}</span>{onLogout ? <button type="button" onClick={onLogout} data-testid="logout" disabled={presentationMode}><SignOut aria-hidden="true" /><span>Đăng xuất</span></button> : null}</div>
          <button type="button" className="v5-reset-button" onClick={onReset} data-testid="reset-data" data-guide-slot="workspace-reset" data-guide-locked={presentationMode ? 'true' : undefined} disabled={presentationMode}>Đặt lại dữ liệu</button>
        </div>
      </header>

      <div className="v5-shell">
        <aside className="v5-sidebar" data-guide-slot="workspace-sidebar">
          <div className="v5-role-card" data-guide-slot="workspace-actor"><RoleIcon aria-hidden="true" /><span>Tài khoản</span><strong>{role.label}</strong><small>{role.organization ?? role.accountContext ?? 'Dữ liệu HNRE Hà Nội'}</small></div>
          {section ? (
            <nav aria-label="Điều hướng không gian làm việc">
              <a href={`#/vai-tro/${role.id}/bat-dong-san`} aria-current={section === 'list' || section === 'dossier' ? 'page' : undefined} data-testid="nav-property-list"><ListChecks aria-hidden="true" />Danh sách BĐS</a>
              <a href={`#/vai-tro/${role.id}/thong-bao`} aria-current={section === 'notifications' || section === 'declaration' ? 'page' : undefined} data-testid="nav-notifications"><Bell aria-hidden="true" />Thông báo{unreadCount ? <span>{unreadCount}</span> : null}</a>
              {role.id === 'vmls' ? <a href={`#/vai-tro/${role.id}/tin-hieu-nguon`} aria-current={section === 'signals' ? 'page' : undefined} data-testid="nav-signals"><Database aria-hidden="true" />Tín hiệu nguồn</a> : null}
              {role.id === 'agent' ? <a href={`#/vai-tro/${role.id}/cma`} aria-current={section === 'cma' ? 'page' : undefined} data-testid="nav-cma"><ChartBar aria-hidden="true" />Báo cáo NCTT</a> : null}
              <a href="#/tin-ban" data-testid="nav-listings"><MagnifyingGlass aria-hidden="true" />Tin bán có định danh</a>
            </nav>
          ) : (
          <nav aria-label="Điều hướng không gian làm việc">
            <a href="#workspace-main" onClick={(event) => openOverviewTarget(event, 'workspace-main')} {...lockedNavigation}><ListChecks aria-hidden="true" />Công việc</a>
            <a href="#dossier" onClick={(event) => openOverviewTarget(event, 'dossier')} {...lockedNavigation}><House aria-hidden="true" />{projection.transaction?.id ? 'Hồ sơ giao dịch' : hasDossier ? 'Hồ sơ Bất động sản' : 'Hồ sơ được chia sẻ'}</a>
            <a href="#inbox" onClick={(event) => openOverviewTarget(event, 'inbox')} {...lockedNavigation}><Bell aria-hidden="true" />Thông báo{unreadCount ? <span>{unreadCount}</span> : null}</a>
          </nav>
          )}
        </aside>

        <main id="workspace-main" className="v5-main" tabIndex="-1">
          {section === 'list' ? <>
            <header className="v5-workspace-heading">
              <div><span className="v5-eyebrow">{role.label}</span><h1>Danh sách BĐS</h1><p>Các Bất động sản mà tài khoản đang đại diện, sở hữu hoặc được chia sẻ hồ sơ.</p></div>
              {role.id === 'seller' || role.id === 'buyer' ? (
                <button type="button" className="v5-primary-button lp-heading-action" onClick={() => onNavigate('post')} data-testid="property-list-post"><Signpost weight="bold" aria-hidden="true" /> Đăng Tin bán</button>
              ) : role.id === 'agent' ? (
                <div className="lp-heading-action lp-heading-actions">
                  <a className="v5-secondary-button" href="#/housenow/dang-tin" data-testid="property-list-housenow-post">Đăng tin trên HouseNow</a>
                  <button type="button" className="v5-primary-button" onClick={() => onNavigate('register')} data-testid="property-list-register-npid"><Signpost weight="bold" aria-hidden="true" /> Đăng ký quyền bán bằng Mã định danh BĐS</button>
                </div>
              ) : null}
            </header>
            <PropertyList items={propertyListItems} roleId={role.id} onOpen={(item) => onNavigate('dossier', item.dossierId)} onOpenListings={() => onNavigate('listings')} />
          </> : null}

          {section === 'cma' ? cmaView : null}

          {section === 'signals' || section === 'declaration' ? declarationView : null}

          {section === 'notifications' ? <>
            <header className="v5-workspace-heading">
              <div><span className="v5-eyebrow">{role.label}</span><h1>Thông báo</h1><p>Thông báo và việc cần làm của tài khoản; chọn một thông báo để mở hồ sơ liên quan.</p></div>
            </header>
            <RoleInbox notifications={notifications} workItems={workItems} onOpenNotification={openNotification} />
          </> : null}

          {section === 'post' ? <>
            <header className="v5-workspace-heading">
              <div><span className="v5-eyebrow">{role.label}</span><h1>Đăng Tin bán</h1><p>Nhập Mã định danh BĐS để HNRE điền thông tin Bất động sản, nhập giá và diện tích, rồi chọn đăng công khai hoặc giao cho Môi giới.</p></div>
            </header>
            <PostListingForm
              roleId={role.id}
              lookupNpid={lookupNpid}
              onDispatch={onDispatch}
              onDone={(propertyId) => (role.id === 'seller' ? onNavigate('dossier', propertyId) : onNavigate('list'))}
            />
          </> : null}

          {section === 'register-npid' ? <>
            <header className="v5-workspace-heading">
              <div><span className="v5-eyebrow">{role.label}</span><h1>Đăng ký quyền bán bằng Mã định danh BĐS</h1><p>Dành cho Bất động sản chưa có Tin bán: nhập Mã định danh BĐS, kiểm tra thông tin rồi gửi đề nghị quyền đại diện đến Người bán.</p></div>
            </header>
            <AgentNpidEntry lookupNpid={lookupNpid} onContinue={(propertyId) => onNavigate('register', propertyId)} />
          </> : null}

          {section === 'register' ? <>
            <header className="v5-workspace-heading">
              <div><span className="v5-eyebrow">{role.label}</span><h1>Thiết lập quyền đại diện</h1><p>Đăng ký quyền bán cho Bất động sản đã chọn; Người bán xác nhận trước khi HNRE khởi tạo Tin bán.</p></div>
            </header>
            {canRequestRepresentation ? (
              <RepresentationRequestForm
                property={projection.property}
                representation={projection.representation}
                parties={parties}
                lockedPropertyId
                onDispatch={(action) => {
                  const accepted = onDispatch(action)
                  if (accepted) onNavigate('dossier', projection.property.id)
                  return accepted
                }}
              />
            ) : (
              <section className="v5-panel" data-testid="register-unavailable">
                <p className="v5-empty-copy">Bất động sản này đã có đề nghị quyền đại diện.</p>
                <button type="button" className="v5-primary-button" onClick={() => onNavigate('list')}>Về Danh sách BĐS</button>
              </section>
            )}
          </> : null}

          {!section || section === 'dossier' ? <>
            <header className="v5-workspace-heading" data-guide-slot="workspace-heading">
              <div><span className="v5-eyebrow">{role.label}</span><h1>{title}</h1><p>{description}</p></div>
              <div data-guide-slot="workspace-current-status"><span>Trạng thái hiện tại</span><StatusBadge>{currentStatus}</StatusBadge></div>
            </header>

            {section && role.id === 'agent' && hasDossier ? (
              <AgentActionBar
                roleId={role.id}
                declared={Boolean(projection.declaration)}
                canCreateCma={projection.representation?.status === 'Đã xác nhận'}
                canPublish={canPublishToHouseNow}
                canDeclare={canSubmitDeclaration}
                onPublish={() => setPlatformsOpen(true)}
                onDeclare={() => setDeclarationOpen(true)}
              />
            ) : null}

            <section id="dossier" className="v5-dossier-card" data-guide-slot="dossier-summary" tabIndex="-1">
              {hasDossier ? <>
                <header><div><span>{projection.transaction?.id ? 'Hồ sơ giao dịch' : 'Hồ sơ Bất động sản'}</span><h2>{projection.property.label}</h2><p>{formatLocation(projection.property.location)}</p></div><span className="v5-mono">{projection.caseId}</span></header>
                <IdentityStrip property={projection.property} listing={projection.listing} transaction={projection.transaction} />
                <div className="v5-property-facts">
                  <span>{projection.property.type}</span>
                  {projection.listing ? <span>{projection.listing.askingPrice?.displayValue ?? formatMoney(projection.listing.askingPrice?.value)}</span> : <span>Mã rao bán: Chưa cấp</span>}
                  {projection.houseNowSnapshot
                    ? <span>Nguồn dữ liệu Tin bán: HouseNow</span>
                    : projection.listing
                      ? <span>Tin bán: {projection.listing.status ?? 'Đã khởi tạo'}</span>
                      : projection.representation
                        ? <span>Tin bán: Chưa khởi tạo</span>
                        : <span>Chưa có giao dịch được chia sẻ</span>}
                </div>
              </> : <header><div><span>Hồ sơ được chia sẻ</span><h2>Chưa có hồ sơ</h2><p>Tài khoản này chưa được gắn với giao dịch nào.</p></div></header>}
            </section>

            {hasDossier ? (
              <div className="v5-workspace-tabs" role="tablist" aria-label="Nội dung hồ sơ Bất động sản">
                <button
                  id="workspace-overview-tab"
                  ref={overviewTabRef}
                  type="button"
                  role="tab"
                  aria-selected={workspaceView === 'overview'}
                  aria-controls="workspace-overview-panel"
                  tabIndex={workspaceView === 'overview' ? 0 : -1}
                  onClick={(event) => activateWorkspaceView(event, 'overview')}
                  onKeyDown={handleWorkspaceTabKeyDown}
                  data-testid="workspace-overview-tab"
                >
                  Tổng quan
                </button>
                <button
                  id="workspace-property-history-tab"
                  ref={propertyHistoryTabRef}
                  type="button"
                  role="tab"
                  aria-selected={workspaceView === 'property-history'}
                  aria-controls="workspace-property-history-panel"
                  tabIndex={workspaceView === 'property-history' ? 0 : -1}
                  onClick={(event) => activateWorkspaceView(event, 'property-history')}
                  onKeyDown={handleWorkspaceTabKeyDown}
                  data-guide-slot="property-history-tab"
                  data-testid="workspace-property-history-tab"
                >
                  Lịch sử BĐS
                </button>
              </div>
            ) : null}

            {hasDossier ? (
              <div hidden={workspaceView !== 'property-history'}>
                <PropertyHistoryPanel property={projection.property} propertyHistory={projection.propertyHistory} />
              </div>
            ) : null}
            <div
              id="workspace-overview-panel"
              role={hasDossier ? 'tabpanel' : undefined}
              aria-labelledby={hasDossier ? 'workspace-overview-tab' : undefined}
              tabIndex={hasDossier ? 0 : undefined}
              hidden={hasDossier && workspaceView !== 'overview'}
              data-testid="workspace-overview-panel"
            >
              <OwnerDeclarationPanel
                ownerDeclaration={projection.ownerDeclaration}
                canConfirm={role.id === 'agent' && hasAction(projection, V5_ACTIONS.CONFIRM_BROKER_PARTICIPATION)}
                onDispatch={onDispatch}
              />
              {projection.representation && !projection.ownerDeclaration ? <RepresentationLifecycle
                representation={projection.representation}
                listing={projection.listing}
                listingSharing={projection.listingSharing}
                houseNowDistribution={projection.houseNowDistribution}
                incomingListing={projection.incomingListing}
              /> : null}
              {projection.incomingListing ? (
                <HouseNowIncomingPanel
                  incoming={projection.incomingListing}
                  representation={projection.representation}
                  listing={projection.listing}
                  distribution={projection.houseNowDistribution}
                  transaction={projection.transaction}
                  canEdit={role.id === 'seller' && hasAction(projection, V5_ACTIONS.EDIT_HOUSENOW_LISTING)}
                  onDispatch={onDispatch}
                />
              ) : null}
              {canRequestRepresentation && section && projection.incomingListing ? (
                <RepresentationRequestForm
                  property={projection.property}
                  representation={projection.representation}
                  parties={parties}
                  lockedPropertyId
                  submitLabel="Gửi yêu cầu đến Người bán"
                  intro="Bổ sung phạm vi đại diện, ngày hiệu lực và ngày hết hạn. Người bán xác nhận trước khi HNRE cấp Mã rao bán và xác thực tin đăng trên HouseNow."
                  onDispatch={onDispatch}
                />
              ) : null}
              {canRequestRepresentation && !section ? <RepresentationRequestForm property={projection.property} representation={projection.representation} parties={parties} onDispatch={onDispatch} presentationMode={presentationMode} /> : null}
              {canConfirmRepresentation ? <RepresentationConfirmationPanel property={projection.property} representation={projection.representation} parties={parties} onDispatch={onDispatch} presentationMode={presentationMode} onPresentationGateChange={onPresentationGateChange} /> : null}
              {showPendingRepresentation ? <RepresentationPendingSummary representation={projection.representation} parties={parties} /> : null}
              {projection.representation?.status === 'Đã từ chối' ? <RepresentationDeclinedPanel representation={projection.representation} canRequestAgain={canRequestRepresentationAgain} onDispatch={onDispatch} /> : null}
              {projection.ownerDeclaration ? null : <ListingCreatedPanel listing={projection.listing} representation={projection.representation} />}
              <ListingSharingPanel
                key={projection.listing?.id ?? 'no-listing'}
                listing={projection.listing}
                sharing={projection.listingSharing}
                canConfirm={canConfirmListingSharing}
                onDispatch={onDispatch}
                presentationMode={presentationMode}
                onPresentationGateChange={onPresentationGateChange}
              />
              <ListingPublicationPanel
                listing={projection.listing}
                sharing={projection.listingSharing}
                distribution={projection.houseNowDistribution}
                distributions={projection.listingDistributions}
                canPublish={canPublishToHouseNow}
                canSync={role.id === 'agent' ? hasAction(projection, V5_ACTIONS.SYNC_LISTING_TO_PLATFORMS) : null}
                showAction={!section}
                showSync={!presentationMode}
                onDispatch={onDispatch}
              />
              {canPublishToHouseNow && section && platformsOpen ? (
                <WorkspaceDialog label="Tạo tin đăng" testId="listing-platforms-dialog" onClose={() => setPlatformsOpen(false)}>
                  <ListingPlatformsForm listing={projection.listing} onDispatch={onDispatch} onDone={() => setPlatformsOpen(false)} />
                </WorkspaceDialog>
              ) : null}
              <HouseNowSnapshotPanel snapshot={projection.houseNowSnapshot} />
              {canSubmitDeclaration && !section ? <DeclarationForm listing={projection.listing} onDispatch={onDispatch} presentationMode={presentationMode} presentationDocument={presentationDocument} /> : null}
              {canSubmitDeclaration && section && declarationOpen ? (
                <WorkspaceDialog label="Khai báo giao dịch đã công chứng" testId="declaration-dialog" onClose={() => setDeclarationOpen(false)}>
                  <DeclarationForm listing={projection.listing} onDispatch={onDispatch} defaults={declarationDefaults} />
                </WorkspaceDialog>
              ) : null}
              {role.id === 'vmls' ? <OpsControls projection={projection} nextMilestone={nextMilestone} onDispatch={onDispatch} presentationMode={presentationMode} source357={source357} /> : null}
              {projection.declaration ? <DeclarationSummary declaration={projection.declaration} transaction={projection.transaction} /> : null}
              {role.id === 'vmls' ? <ReconciliationPanel source={projection.transactionSource357} reconciliation={projection.reconciliation} /> : null}
              <ProcessingPanel processing={projection.processing} />
              {section ? null : <RoleInbox notifications={notifications} workItems={workItems} onOpenNotification={openNotification} locked={presentationMode} />}
            </div>
          </> : null}
        </main>
      </div>
    </div>
  )
}

export default V5Workspace
