import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarCheck,
  ChartBar,
  FolderOpen,
  HouseLine,
  NotePencil,
  ShareNetwork,
  ShieldCheck,
  Signpost,
} from '@phosphor-icons/react'
import { LISTING_SHARING_GROUPS } from '../../demo/v5Data.js'
import { guidesFor } from '../../demo/dashboardGuides.js'
import {
  APPOINTMENT_STATUSES,
  CORRECTION_PENDING,
  appointmentsByWeek,
  comparablePricePoints,
  isUpcoming,
  openWorkItems,
  requestListingCorrection,
  respondViewing,
  selectProperty,
  sellerCases,
  sharedReports,
  sharingGroupLabels,
  transactionProgress,
} from '../../demo/personalDashboard.js'
import {
  AppGrid,
  AppointmentList,
  ChartFrame,
  EmptyState,
  GuideCards,
  Metric,
  Panel,
  StatusPill,
  Steps,
  TaskList,
} from './DashboardParts.jsx'
import { districtSlug, formatBillions, formatDate, formatDateTime, formatLocation, formatMillionsPerM2, formatMoney } from './dashboardFormat.js'


const ICONS = { house: HouseLine, signpost: Signpost, shield: ShieldCheck, share: ShareNetwork, chart: ChartBar, calendar: CalendarCheck, folder: FolderOpen, bell: Bell }

function nowIso() {
  return new Date().toISOString()
}

function brokerLabel(representation) {
  const rep = representation?.parties?.representative
  if (!rep) return 'Chưa xác lập'
  if (representation.status === 'Đã xác nhận') return `${rep.maskedName} · ${rep.organization}`
  if (representation.status === 'Chờ xác nhận') return `Đề nghị từ ${rep.maskedName} · ${rep.organization} (chờ bạn xác nhận)`
  return 'Chưa xác lập'
}

function isPublished(projection) {
  return projection.houseNowDistribution?.status === 'Đã phát hành'
}

/** Representation → Tin bán progress of one case, from its projection. */
function listingSteps(projection) {
  const rep = projection.representation
  return [
    { label: 'Môi giới đề nghị quyền đại diện', done: Boolean(rep?.requestedAt), at: rep?.requestedAt, owner: 'Môi giới' },
    { label: 'Người bán xác nhận quyền đại diện', done: rep?.status === 'Đã xác nhận', at: rep?.confirmedAt, owner: 'Người bán' },
    { label: 'HNRE khởi tạo Tin bán (PLID)', done: Boolean(projection.listing), at: rep?.confirmedAt, owner: 'HNRE' },
    { label: 'Người bán xác nhận thông tin chia sẻ', done: projection.listingSharing?.status === 'Đã xác nhận', at: projection.listingSharing?.confirmedAt, owner: 'Người bán' },
    { label: 'Phát hành Tin bán lên HouseNow', done: isPublished(projection), at: projection.houseNowDistribution?.acknowledgedAt, owner: 'Môi giới' },
  ]
}

function nextListingStep(projection) {
  const step = listingSteps(projection).find(({ done }) => !done)
  if (!step) return { label: 'Khai báo giao dịch đã công chứng khi có Người mua', owner: 'Môi giới' }
  if (!projection.representation?.requestedAt) return { label: 'Chờ Môi giới gửi đề nghị quyền đại diện', owner: 'Môi giới' }
  return step
}

function dossierHash(projection) {
  return `#/vai-tro/seller/ho-so/${projection.transaction?.id ?? projection.property.id}`
}

function ViewHeader({ title, lede, onBack }) {
  return (
    <header className="dash-view-header">
      <button type="button" className="dash-back" onClick={onBack} data-testid="dash-back"><ArrowLeft aria-hidden="true" /> Tổng quan của tôi</button>
      <h1>{title}</h1>
      {lede ? <p>{lede}</p> : null}
    </header>
  )
}

function CorrectionForm({ listing, onSubmit }) {
  const [price, setPrice] = useState(String(listing.askingPrice.value / 1e9))
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  function submit(event) {
    event.preventDefault()
    const proposedValue = Math.round(Number(price) * 1e9)
    if (!Number.isSafeInteger(proposedValue) || proposedValue <= 0) return setError('Nhập giá đề nghị dương, tính bằng tỷ đồng.')
    if (proposedValue === listing.askingPrice.value) return setError('Giá đề nghị phải khác giá đang áp dụng.')
    if (reason.trim().length < 3 || reason.trim().length > 160) return setError('Lý do cần từ 3 đến 160 ký tự.')
    if (!onSubmit({ proposedValue, reason })) setError('Tin bán này đã có yêu cầu đang chờ Sàn xử lý.')
    return undefined
  }
  return (
    <form className="dash-form" onSubmit={submit} data-testid={`dash-correction-form-${listing.id}`}>
      <div className="dash-form__row">
        <label><span>Giá đang áp dụng</span><input value={formatMoney(listing.askingPrice.value)} readOnly /></label>
        <label><span>Giá đề nghị (tỷ đồng)</span><input type="number" min="0.1" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} data-testid="dash-correction-price" /></label>
      </div>
      <label><span>Lý do chỉnh sửa</span><textarea rows="2" maxLength="160" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Ví dụ: Điều chỉnh theo thỏa thuận mới với Môi giới" data-testid="dash-correction-reason" /></label>
      {error ? <p className="dash-form__error" role="alert">{error}</p> : null}
      <p className="dash-muted">Giá hiện tại vẫn được dùng cho đến khi Sàn áp dụng yêu cầu. Trang này không sửa trực tiếp Tin bán.</p>
      <button type="submit" className="landing-portal-primary" data-testid="dash-correction-submit"><NotePencil aria-hidden="true" /> Gửi yêu cầu chỉnh sửa</button>
    </form>
  )
}

function ListingRow({ projection, corrections, onNavigate, onSubmitCorrection }) {
  const [open, setOpen] = useState(null)
  const listing = projection.listing
  const rep = projection.representation
  const pending = corrections.find(({ status }) => status === CORRECTION_PENDING)
  const sharing = projection.listingSharing
  return (
    <article className="dash-seller-listing" data-testid={`dash-my-listing-${projection.property.id}`}>
      <header>
        <div>
          <strong>{projection.property.label}</strong>
          <small className="landing-portal-mono">{projection.property.id} · {listing?.id ?? 'PLID chưa cấp'}</small>
        </div>
        <StatusPill tone={isPublished(projection) ? 'success' : listing ? 'warning' : 'neutral'}>{listing?.status ?? 'Chưa có Tin bán'}</StatusPill>
      </header>
      {listing ? (
        <>
          <dl className="dash-facts is-grid">
            <div><dt>Giá chào</dt><dd>{formatMoney(listing.askingPrice?.value) ?? 'Chưa có'}</dd></div>
            <div><dt>Môi giới phụ trách</dt><dd>{brokerLabel(rep)}</dd></div>
            <div><dt>Kênh đăng</dt><dd>{isPublished(projection) ? `HouseNow · ${projection.houseNowDistribution.externalListingId}` : 'Chưa phát hành'}</dd></div>
            <div><dt>Phiên bản</dt><dd>{isPublished(projection) ? listing.provenance?.sourceVersion : 'Bản khởi tạo'}</dd></div>
            <div><dt>Cập nhật</dt><dd>{formatDateTime(projection.houseNowDistribution?.acknowledgedAt ?? sharing?.confirmedAt ?? rep?.confirmedAt)}</dd></div>
            <div><dt>Phạm vi chia sẻ</dt><dd>{sharing ? `${sharing.visibleGroups.length}/${LISTING_SHARING_GROUPS.length} nhóm dữ liệu` : 'Chưa xác nhận'}</dd></div>
          </dl>
          <div className="dash-actions">
            <button type="button" className="dash-button" onClick={() => onNavigate(dossierHash(projection))} data-testid={`dash-open-listing-${listing.id}`}>Xem Tin bán</button>
            <button type="button" className="dash-button is-quiet" aria-expanded={open === 'rep'} onClick={() => setOpen(open === 'rep' ? null : 'rep')}>Thông tin đại diện</button>
            <button type="button" className="dash-button is-quiet" aria-expanded={open === 'share'} onClick={() => setOpen(open === 'share' ? null : 'share')} data-testid={`dash-sharing-${listing.id}`}>Nội dung chia sẻ</button>
            {!pending ? <button type="button" className="dash-button is-quiet" aria-expanded={open === 'fix'} onClick={() => setOpen(open === 'fix' ? null : 'fix')} data-testid={`dash-request-correction-${listing.id}`}>Gửi yêu cầu chỉnh sửa</button> : null}
          </div>
          {open === 'rep' ? (
            <dl className="dash-facts dash-detail">
              <div><dt>Mã quyền đại diện</dt><dd className="landing-portal-mono">{rep.id}</dd></div>
              <div><dt>Môi giới</dt><dd>{brokerLabel(rep)}</dd></div>
              <div><dt>Phạm vi</dt><dd>{rep.scope}</dd></div>
              <div><dt>Thời hạn</dt><dd>{formatDate(rep.startsOn)} – {formatDate(rep.expiresOn)}</dd></div>
              <div><dt>Xác nhận</dt><dd>{formatDateTime(rep.confirmedAt) ?? 'Chưa xác nhận'}</dd></div>
            </dl>
          ) : null}
          {open === 'share' ? (
            <div className="dash-detail" data-testid={`dash-sharing-detail-${listing.id}`}>
              {sharing ? (
                <ul className="dash-share-list">
                  {LISTING_SHARING_GROUPS.map((group) => (
                    <li key={group.id} className={sharing.visibleGroups.includes(group.id) ? 'is-on' : undefined}>
                      <span>{group.label}</span><StatusPill tone={sharing.visibleGroups.includes(group.id) ? 'success' : 'neutral'}>{sharing.visibleGroups.includes(group.id) ? 'Được chia sẻ' : 'Không chia sẻ'}</StatusPill>
                    </li>
                  ))}
                </ul>
              ) : <p className="dash-muted">Bạn chưa xác nhận nội dung chia sẻ. Mở hồ sơ để chọn nhóm dữ liệu.</p>}
              <p className="dash-muted">Xác nhận lúc {formatDateTime(sharing?.confirmedAt) ?? '—'} · {sharingGroupLabels(sharing?.visibleGroups).length} nhóm.</p>
            </div>
          ) : null}
          {open === 'fix' && !pending ? <CorrectionForm listing={listing} onSubmit={(input) => { const ok = onSubmitCorrection(listing, input); if (ok) setOpen(null); return ok }} /> : null}
          {corrections.length ? (
            <div className="dash-corrections" data-testid={`dash-corrections-${listing.id}`}>
              <h4>Yêu cầu chỉnh sửa</h4>
              <ul>
                {[...corrections].reverse().map((item) => (
                  <li key={item.id}>
                    <span className="landing-portal-mono">{item.id}</span>
                    <span>Giá chào {formatBillions(item.currentValue)} → {formatBillions(item.proposedValue)}</span>
                    <span>{item.reason}</span>
                    <StatusPill tone="warning">{item.status}</StatusPill>
                    <small>Gửi {formatDateTime(item.requestedAt)} · Sàn chưa xử lý trong bản demo</small>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : (
        <p className="dash-muted">PLID: Chưa cấp. {nextListingStep(projection)?.label ?? 'Chờ Môi giới gửi đề nghị quyền đại diện'}.</p>
      )}
    </article>
  )
}

export default function SellerDashboard({ account, store, data, update, go, onNavigate, caseProjections, reports, segments, params }) {
  const now = nowIso()
  const cases = sellerCases(caseProjections)
  const propertyIds = cases.map(({ projection }) => projection.property.id)
  const listingIds = cases.map(({ projection }) => (isPublished(projection) ? projection.listing.id : null)).filter(Boolean)
  const selected = cases.find(({ projection }) => projection.property.id === data.selectedPropertyId)
    ?? cases.find(({ projection }) => openWorkItems(projection).length)
    ?? cases[0]
    ?? null
  const appointments = store.appointments.filter(({ listingId }) => listingIds.includes(listingId))
    .sort((left, right) => Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt))
  const requestedViewings = appointments.filter(({ status, scheduledAt }) => status === APPOINTMENT_STATUSES.requested && Date.parse(scheduledAt) >= Date.parse(now))
  const upcoming = appointments.filter((item) => isUpcoming(item, now))
  const corrections = store.correctionRequests.filter(({ propertyId }) => propertyIds.includes(propertyId))
  const allReports = sharedReports(reports, propertyIds)
  const activeListings = cases.filter(({ projection }) => isPublished(projection) && !projection.transaction?.completedAt)
  const processing = cases.filter(({ projection }) => projection.transaction?.id && !projection.transaction.completedAt)
  const transactions = cases.filter(({ projection }) => projection.transaction?.id)
  const confirmations = cases.flatMap(({ projection }) => openWorkItems(projection)
    .filter(({ kind }) => kind !== 'transaction')
    .map((item) => ({ ...item, projection })))

  const respond = (item, decision) => update((current) => respondViewing(current, { id: item.id, decision, sellerListingIds: listingIds, now: nowIso() }), decision === 'confirm' ? 'Đã đồng ý lịch xem.' : 'Đã từ chối lịch xem.')
  const brokerFor = (item) => {
    const match = cases.find(({ projection }) => projection.listing?.id === item.listingId)
    return match ? brokerLabel(match.projection.representation) : 'Môi giới phụ trách'
  }
  const appointmentList = (items, compact = false) => (
    <AppointmentList appointments={items} viewer="seller" compact={compact} responsibleFor={brokerFor} onRespond={respond}
      onOpenListing={(item) => { const match = cases.find(({ projection }) => projection.listing?.id === item.listingId); if (match) onNavigate(dossierHash(match.projection)) }} />
  )
  const submitCorrection = (listing, { proposedValue, reason }) => update(
    (current) => requestListingCorrection(current, { username: account.username, listing, proposedValue, reason, now: nowIso() }),
    'Đã gửi yêu cầu chỉnh sửa đến Sàn.',
  )

  const view = segments[0] ?? ''

  if (view === 'tin-ban-cua-toi') {
    const filter = params.get('trang-thai')
    const items = filter === 'hoat-dong' ? activeListings : cases
    return (
      <div className="dash-view">
        <ViewHeader title="Tin bán của tôi" lede="Tin bán của các Bất động sản liên kết với tài khoản. Thay đổi giá đi qua yêu cầu chỉnh sửa gửi Sàn." onBack={() => go()} />
        <div className="landing-portal-filters">
          <button type="button" aria-pressed={filter !== 'hoat-dong'} onClick={() => go('tin-ban-cua-toi')}>Tất cả ({cases.length})</button>
          <button type="button" aria-pressed={filter === 'hoat-dong'} onClick={() => go('tin-ban-cua-toi?trang-thai=hoat-dong')}>Đang hoạt động ({activeListings.length})</button>
        </div>
        {items.length ? items.map(({ caseId, projection }) => (
          <ListingRow key={caseId} projection={projection} corrections={corrections.filter(({ listingId }) => listingId === projection.listing?.id)} onNavigate={onNavigate} onSubmitCorrection={submitCorrection} />
        )) : (
          <EmptyState icon={Signpost} title="Chưa có Tin bán đang hoạt động" action={<button type="button" className="dash-button" onClick={() => go('tin-ban-cua-toi')}>Xem tất cả hồ sơ</button>} testId="dash-my-listings-empty">
            Tin bán hoạt động sau khi Môi giới phát hành lên HouseNow.
          </EmptyState>
        )}
      </div>
    )
  }

  if (view === 'xac-nhan') {
    const kind = params.get('loai')
    const items = confirmations.filter((item) => !kind || (kind === 'dai-dien' ? item.kind === 'representation' : item.kind === 'sharing'))
    const title = kind === 'dai-dien' ? 'Xác nhận quyền đại diện' : kind === 'chia-se' ? 'Xác nhận thông tin chia sẻ' : 'Yêu cầu đang chờ xác nhận'
    const history = cases.filter(({ projection }) => (kind === 'chia-se' ? projection.listingSharing : projection.representation?.status === 'Đã xác nhận'))
    return (
      <div className="dash-view">
        <ViewHeader title={title} lede="Đọc chi tiết và tự xác nhận trong hồ sơ. Trang tổng quan không xác nhận thay bạn." onBack={() => go()} />
        <Panel title="Đang chờ bạn" meta={`${items.length + (kind ? 0 : requestedViewings.length)} yêu cầu`} testId="dash-confirmations">
          <TaskList
            tasks={[
              ...items.map((item) => ({ id: item.id, title: item.title, detail: item.detail, record: `${item.projection.property.label} · ${item.projection.property.id}`, at: item.createdAt, cta: 'Xem và xác nhận', tone: 'warning', open: () => onNavigate(dossierHash(item.projection)) })),
              ...(kind ? [] : requestedViewings.map((item) => ({ id: `viewing-${item.id}`, title: 'Lịch xem cần phản hồi', detail: `Người mua đề nghị xem lúc ${formatDateTime(item.scheduledAt)}.`, record: `${item.title} · ${item.listingId}`, cta: 'Phản hồi', tone: 'warning', open: () => go('lich-xem') }))),
            ]}
            onOpen={(task) => task.open()}
            emptyText="Không có yêu cầu nào đang chờ bạn xác nhận."
          />
        </Panel>
        {kind ? (
          <Panel title="Đã xác nhận" meta={`${history.length} hồ sơ`}>
            {history.length ? (
              <ul className="dash-rows">
                {history.map(({ caseId, projection }) => (
                  <li key={caseId}>
                    <div><strong>{projection.property.label}</strong><small className="landing-portal-mono">{projection.property.id} · {kind === 'chia-se' ? projection.listing?.id : projection.representation.id}</small></div>
                    <span>{kind === 'chia-se' ? `${projection.listingSharing.visibleGroups.length} nhóm dữ liệu · ${formatDateTime(projection.listingSharing.confirmedAt)}` : `${brokerLabel(projection.representation)} · ${formatDateTime(projection.representation.confirmedAt)}`}</span>
                    <button type="button" className="dash-button" onClick={() => onNavigate(dossierHash(projection))}>Mở hồ sơ</button>
                  </li>
                ))}
              </ul>
            ) : <p className="dash-muted">Chưa có xác nhận nào.</p>}
          </Panel>
        ) : null}
      </div>
    )
  }

  if (view === 'lich-xem') {
    return (
      <div className="dash-view">
        <ViewHeader title="Lịch xem" lede="Đề nghị xem nhà cho Tin bán đã phát hành của bạn. Bạn đồng ý hoặc từ chối; Người mua thấy cùng trạng thái." onBack={() => go()} />
        {appointments.length ? <section className="landing-portal-panel dash-panel">{appointmentList([...appointments].reverse())}</section> : (
          <EmptyState icon={CalendarCheck} title="Chưa có lịch xem" testId="dash-appointments-empty" action={<button type="button" className="dash-button" onClick={() => go('tin-ban-cua-toi')}>Xem Tin bán của tôi</button>}>
            {listingIds.length ? 'Chưa có Người mua đề nghị lịch xem cho Tin bán của bạn.' : 'Lịch xem mở khi Tin bán đã được phát hành lên HouseNow.'}
          </EmptyState>
        )}
      </div>
    )
  }

  if (view === 'giao-dich') {
    const items = params.get('trang-thai') === 'dang-xu-ly' ? processing : transactions
    return (
      <div className="dash-view">
        <ViewHeader title="Hồ sơ giao dịch của tôi" lede="Giao dịch của các Bất động sản bạn là Người bán." onBack={() => go()} />
        {items.length ? items.map(({ caseId, projection }) => <SellerTransaction key={caseId} caseId={caseId} projection={projection} onNavigate={onNavigate} />) : (
          <EmptyState icon={FolderOpen} title="Chưa có giao dịch" testId="dash-transactions-empty" action={<button type="button" className="dash-button" onClick={() => go('tin-ban-cua-toi')}>Xem Tin bán của tôi</button>}>
            Hồ sơ giao dịch được tạo khi Môi giới khai báo hợp đồng đã công chứng.
          </EmptyState>
        )}
      </div>
    )
  }

  if (view === 'bao-cao') {
    return (
      <div className="dash-view">
        <ViewHeader title="Báo cáo NCTT được chia sẻ" lede="Báo cáo Môi giới đã xuất bản cho Bất động sản của bạn. Bạn đọc báo cáo; chọn tin so sánh, điều chỉnh và xuất bản thuộc không gian Môi giới." onBack={() => go()} />
        {allReports.length ? allReports.map((entry) => <ReportCard key={`${entry.reportId}-${entry.version}`} entry={entry} />) : (
          <EmptyState icon={ChartBar} title="Chưa nhận báo cáo" testId="dash-reports-empty" action={<button type="button" className="dash-button" onClick={() => go('huong-dan/doc-nctt')}>Cách đọc Báo cáo NCTT</button>}>
            Môi giới chưa xuất bản Báo cáo NCTT nào cho Bất động sản của bạn trên trình duyệt này.
          </EmptyState>
        )}
      </div>
    )
  }

  // ---------- overview ----------

  if (!selected) {
    return (
      <EmptyState icon={HouseLine} title="Chưa có Bất động sản liên kết" testId="dash-no-property">
        Tài khoản chưa được liên kết với hồ sơ Bất động sản nào. Môi giới gửi đề nghị quyền đại diện để liên kết hồ sơ; nhập mã NPID không tự xác nhận quyền sở hữu. Liên hệ bộ phận hỗ trợ HNRE nếu bạn cần liên kết hồ sơ.
      </EmptyState>
    )
  }

  const project = selected.projection
  const selectedReports = sharedReports(reports, [project.property.id])
  const latestReport = selectedReports[0] ?? null
  const transactionStep = project.transaction?.id ? transactionProgress(selected.caseId, project) : null
  const nextStep = transactionStep ? transactionStep.next : nextListingStep(project)
  const selectedAppointments = appointments.filter(({ listingId }) => listingId === project.listing?.id)
  const weeks = appointmentsByWeek(selectedAppointments)
  const pricePoints = latestReport ? comparablePricePoints(latestReport.snapshot) : null

  const tasks = [
    ...cases.flatMap(({ projection }) => openWorkItems(projection).map((item) => ({
      id: item.id,
      title: item.title,
      detail: item.detail,
      record: `${projection.property.label} · ${projection.property.id}`,
      at: item.createdAt,
      cta: item.kind === 'transaction' ? 'Mở hồ sơ giao dịch' : 'Xem và xác nhận',
      tone: 'warning',
      open: () => onNavigate(dossierHash(projection)),
    }))),
    ...requestedViewings.map((item) => ({ id: `viewing-${item.id}`, title: 'Lịch xem cần phản hồi', detail: `Người mua đề nghị xem lúc ${formatDateTime(item.scheduledAt)}.`, record: `${item.title} · ${item.listingId}`, at: item.requestedAt, cta: 'Phản hồi', tone: 'warning', open: () => go('lich-xem') })),
  ]

  const apps = [
    { id: 'bat-dong-san', icon: 'house', name: 'Bất động sản của tôi', description: 'Danh sách hồ sơ Bất động sản liên kết với tài khoản.', open: () => onNavigate('#/vai-tro/seller/bat-dong-san') },
    { id: 'tin-ban', icon: 'signpost', name: 'Tin bán của tôi', description: 'Giá chào, kênh đăng, phạm vi chia sẻ và yêu cầu chỉnh sửa.', open: () => go('tin-ban-cua-toi') },
    { id: 'dai-dien', icon: 'shield', name: 'Xác nhận quyền đại diện', description: 'Đọc đề nghị của Môi giới và tự xác nhận.', badge: confirmations.filter(({ kind }) => kind === 'representation').length || null, open: () => go('xac-nhan?loai=dai-dien') },
    { id: 'chia-se', icon: 'share', name: 'Xác nhận thông tin chia sẻ', description: 'Chọn nhóm dữ liệu Tin bán được chia sẻ.', badge: confirmations.filter(({ kind }) => kind === 'sharing').length || null, open: () => go('xac-nhan?loai=chia-se') },
    { id: 'bao-cao', icon: 'chart', name: 'Báo cáo NCTT được chia sẻ', description: 'Đọc báo cáo Môi giới xuất bản cho tài sản của bạn.', badge: allReports.length || null, open: () => go('bao-cao') },
    { id: 'lich-xem', icon: 'calendar', name: 'Lịch xem', description: 'Phản hồi đề nghị xem nhà của Người mua.', badge: requestedViewings.length || null, open: () => go('lich-xem') },
    { id: 'giao-dich', icon: 'folder', name: 'Hồ sơ giao dịch của tôi', description: 'Tiến độ Thuế và VPĐKĐĐ của giao dịch.', open: () => go('giao-dich') },
    { id: 'thong-bao', icon: 'bell', name: 'Thông báo', description: 'Thông báo về hồ sơ, Tin bán và giao dịch.', open: () => onNavigate('#/vai-tro/seller/thong-bao') },
  ]

  const district = project.property.location?.district
  const guides = guidesFor('seller')
  const stageGuide = project.transaction?.id ? 'giai-doan-ho-so' : project.listing ? 'chuan-bi-tin-ban' : 'quyen-dai-dien'
  const featured = guides.find(({ id }) => id === stageGuide)
  const related = [
    district ? { id: districtSlug(district), type: 'Dữ liệu thị trường', title: `Nguồn cung Tin bán tại ${district}`, summary: 'Tin bán đang chào ở khu vực có tài sản của bạn.', source: 'Tổng hợp từ Tin bán công khai trên HNRE', date: null, illustrative: true } : null,
    ...guides.filter(({ id }) => id !== stageGuide),
  ].filter(Boolean).slice(0, 3)

  return (
    <>
      <section className="dash-greeting" data-testid="dash-greeting">
        <div>
          <p className="landing-v5-eyebrow"><span /> Tổng quan của tôi · Người bán</p>
          <h1>Chào {account.displayName}</h1>
          <p className="dash-greeting__context">Ngữ cảnh: Quản lý bán · {account.memberCode}</p>
        </div>
        <div className="dash-property-card" data-testid="dash-property">
          {cases.length > 1 ? (
            <label className="dash-select">
              <span>Bất động sản ({cases.length})</span>
              <select value={project.property.id} onChange={(event) => update((current) => selectProperty(current, account.username, event.target.value))} data-testid="dash-property-select">
                {cases.map(({ projection }) => <option key={projection.property.id} value={projection.property.id}>{projection.property.label} · {projection.property.id}</option>)}
              </select>
            </label>
          ) : null}
          <strong>{project.property.label}</strong>
          <small>{formatLocation(project.property.location)}</small>
          <dl className="dash-facts is-grid">
            <div><dt>NPID</dt><dd className="landing-portal-mono">{project.property.id}</dd></div>
            <div><dt>PLID</dt><dd className="landing-portal-mono" data-testid="dash-property-plid">{project.listing?.id ?? 'Chưa cấp'}</dd></div>
            <div><dt>Môi giới phụ trách</dt><dd data-testid="dash-property-broker">{brokerLabel(project.representation)}</dd></div>
          </dl>
        </div>
      </section>

      <div className="dash-layout">
        <div className="dash-column">
          <Panel id="dash-tasks" title="Việc cần xác nhận" meta={`${tasks.length} việc`} testId="dash-tasks">
            <TaskList tasks={tasks} onOpen={(task) => task.open()} emptyText="Không có đề nghị, lịch xem hay việc giao dịch nào chờ bạn." />
          </Panel>

          <div className="dash-metrics" data-testid="dash-metrics">
            <Metric label="Bất động sản liên kết" value={cases.length} hint="Mở danh sách Bất động sản" onOpen={() => onNavigate('#/vai-tro/seller/bat-dong-san')} testId="dash-metric-properties" />
            <Metric label="Tin bán đang hoạt động" value={activeListings.length} hint="Đã phát hành, chưa hoàn tất giao dịch" onOpen={() => go('tin-ban-cua-toi?trang-thai=hoat-dong')} testId="dash-metric-listings" />
            <Metric label="Yêu cầu chờ xác nhận" value={confirmations.length + requestedViewings.length} hint={`${confirmations.length} hồ sơ · ${requestedViewings.length} lịch xem`} onOpen={() => go('xac-nhan')} testId="dash-metric-pending" />
            <Metric label="Hồ sơ giao dịch đang xử lý" value={processing.length} hint={`${transactions.length - processing.length} đã hoàn thành`} onOpen={() => go('giao-dich?trang-thai=dang-xu-ly')} testId="dash-metric-transactions" />
          </div>

          <Panel id="dash-apps" title="Ứng dụng của tôi" meta={`${apps.length} ứng dụng`} testId="dash-apps">
            <AppGrid apps={apps} icons={ICONS} onOpen={(app) => app.open()} />
          </Panel>

          <Panel id="dash-listing" title="Tin bán của tôi" meta={project.property.label} testId="dash-selected-listing">
            <ListingRow key={project.property.id} projection={project} corrections={corrections.filter(({ listingId }) => listingId === project.listing?.id)} onNavigate={onNavigate} onSubmitCorrection={submitCorrection} />
            {cases.length > 1 ? <button type="button" className="dash-button" onClick={() => go('tin-ban-cua-toi')}>Tất cả Tin bán của tôi ({cases.length} hồ sơ) <ArrowRight aria-hidden="true" /></button> : null}
          </Panel>

          <Panel id="dash-progress" title="Tiến độ và báo cáo" testId="dash-progress">
            <div className="dash-progress">
              <div>
                <h3 className="dash-subhead">Đại diện → Tin bán</h3>
                <Steps steps={listingSteps(project)} testId="dash-listing-steps" />
              </div>
              <div>
                <h3 className="dash-subhead">Giao dịch</h3>
                {transactionStep ? <Steps steps={transactionStep.steps} testId="dash-transaction-steps" /> : <p className="dash-muted">Chưa có giao dịch. Hồ sơ giao dịch được tạo khi Môi giới khai báo hợp đồng đã công chứng.</p>}
              </div>
            </div>
            <dl className="dash-facts">
              <div><dt>Mốc hiện tại</dt><dd data-testid="dash-current-step">{project.transaction?.status ?? (project.listing ? project.listing.status : project.representation?.status ?? 'Chưa gửi')}</dd></div>
              <div><dt>Việc tiếp theo</dt><dd>{nextStep ? `${nextStep.label} · ${nextStep.owner}` : 'Đã hoàn thành sang tên'}</dd></div>
            </dl>
            <h3 className="dash-subhead">Báo cáo NCTT gần nhất</h3>
            {latestReport ? <ReportCard entry={latestReport} /> : <p className="dash-muted" data-testid="dash-report-empty">Chưa có Báo cáo NCTT nào được xuất bản cho {project.property.label}.</p>}
          </Panel>
        </div>

        <aside className="dash-column">
          <Panel id="dash-appointments" title="Lịch hẹn" meta={`${upcoming.length} sắp tới`} testId="dash-appointments">
            {upcoming.length ? appointmentList(upcoming.slice(0, 4), true) : (
              <EmptyState icon={CalendarCheck} title="Chưa có lịch xem sắp tới">{listingIds.length ? 'Người mua đề nghị lịch xem từ Tin bán đã phát hành.' : 'Lịch xem mở khi Tin bán đã được phát hành.'}</EmptyState>
            )}
            {appointments.length ? <button type="button" className="dash-button" onClick={() => go('lich-xem')}>Tất cả lịch xem <ArrowRight aria-hidden="true" /></button> : null}
          </Panel>
          <Panel id="dash-contact" title="Người phụ trách" testId="dash-contact">
            <dl className="dash-facts">
              <div><dt>Môi giới</dt><dd>{brokerLabel(project.representation)}</dd></div>
              <div><dt>Liên hệ</dt><dd>{project.representation?.status === 'Đã xác nhận' ? 'Qua thông báo HNRE; số điện thoại chưa được chia sẻ trong bản demo' : 'Hiển thị sau khi quyền đại diện được xác nhận'}</dd></div>
              <div><dt>Hỗ trợ</dt><dd>Bộ phận Vận hành HNRE</dd></div>
            </dl>
          </Panel>
        </aside>
      </div>

      <Panel id="dash-market" title="Thị trường liên quan" eyebrow={project.property.label} className="dash-wide" testId="dash-market">
        <div className="dash-charts">
          {pricePoints && (pricePoints.points.length || pricePoints.subjectUnitPrice) ? (
            <ChartFrame
              title="Giá chào của tài sản so với nhóm tương đồng"
              testId="dash-chart-comparables"
              meta={[['Phạm vi', `Tin so sánh cùng loại hình trong ${latestReport.reportId} v${latestReport.version}`], ['Kỳ', `Dữ liệu tại ${formatDate(latestReport.snapshot.dataAsOf)}`], ['Đơn vị', 'Triệu đồng/m², chưa điều chỉnh'], ['Số mẫu', `${pricePoints.points.length} tin${pricePoints.excluded ? ` (loại ${pricePoints.excluded} tin khác loại hình hoặc thiếu diện tích)` : ''}`], ['Nguồn', `Báo cáo NCTT · ${latestReport.snapshot.agent.name}`], ['Cập nhật', formatDateTime(latestReport.publishedAt)]]}
              note={pricePoints.points.some(({ illustrative }) => illustrative) ? 'Có tin so sánh là dữ liệu minh họa. Giá chào và giá giao dịch được đánh dấu riêng.' : 'Giá chào và giá giao dịch được đánh dấu riêng.'}
            >
              <UnitPriceStrip data={pricePoints} />
            </ChartFrame>
          ) : (
            <EmptyState icon={ChartBar} title="Chưa đủ dữ liệu so sánh giá" testId="dash-chart-comparables-empty">
              Biểu đồ dùng tin so sánh trong Báo cáo NCTT đã xuất bản cho tài sản này. Chưa có báo cáo có tin cùng loại hình kèm diện tích.
            </EmptyState>
          )}
          {weeks.length ? (
            <ChartFrame
              title="Lịch xem theo tuần"
              testId="dash-chart-viewings"
              meta={[['Phạm vi', project.listing?.id ?? '—'], ['Kỳ', `${formatDate(weeks[0].weekStart)} – ${formatDate(weeks.at(-1).weekStart)}`], ['Đơn vị', 'Số đề nghị lịch xem theo tuần (thứ Hai)'], ['Số mẫu', `${selectedAppointments.length} đề nghị`], ['Nguồn', 'Lịch xem trên HNRE (trình duyệt này)'], ['Cập nhật', formatDateTime(now)]]}
              note="Lượt xem trên kênh đăng chưa được HouseNow gửi về nên không hiển thị."
            >
              <ul className="dash-bars">
                {weeks.map((week) => (
                  <li key={week.weekStart}>
                    <button type="button" onClick={() => go('lich-xem')}>
                      <span className="dash-bars__label">Tuần {formatDate(week.weekStart)}</span>
                      <span className="dash-bars__track"><span style={{ width: `${(week.total / Math.max(...weeks.map(({ total }) => total))) * 100}%` }} /></span>
                      <span className="dash-bars__value">{week.total} · {week.confirmed} xác nhận</span>
                    </button>
                  </li>
                ))}
              </ul>
            </ChartFrame>
          ) : (
            <EmptyState icon={CalendarCheck} title="Chưa có dữ liệu lịch xem" testId="dash-chart-viewings-empty">
              {isPublished(project) ? 'Chưa có Người mua đề nghị lịch xem cho Tin bán này.' : 'Biểu đồ hiển thị khi Tin bán đã phát hành và có đề nghị lịch xem.'} HNRE chưa nhận dữ liệu lượt xem từ kênh đăng.
            </EmptyState>
          )}
        </div>
      </Panel>

      <Panel id="dash-guides" title="Báo cáo, tin tức và hướng dẫn" className="dash-wide" testId="dash-guides">
        <GuideCards featured={featured} related={related} onOpen={(guide) => go(`huong-dan/${guide.id}`)} />
      </Panel>
    </>
  )
}

function ReportCard({ entry }) {
  const { snapshot } = entry
  const range = snapshot.range?.final
  return (
    <article className="dash-report" data-testid={`dash-report-${entry.reportId}`}>
      <div>
        <strong>{snapshot.title}</strong>
        <small className="landing-portal-mono">{entry.reportId} · v{entry.version}</small>
      </div>
      <dl className="dash-facts is-grid">
        <div><dt>Ngày lập</dt><dd>{formatDateTime(entry.publishedAt)}</dd></div>
        <div><dt>Người lập</dt><dd>{snapshot.agent.name} · {snapshot.agent.organization}</dd></div>
        <div><dt>Khoảng giá đề xuất</dt><dd>{Number.isFinite(range?.low) && Number.isFinite(range?.high) ? `${formatBillions(range.low)} – ${formatBillions(range.high)}` : 'Chưa có'}</dd></div>
        <div><dt>Số tin so sánh</dt><dd>{snapshot.comps.length}</dd></div>
      </dl>
      <div className="dash-actions">
        <a className="dash-button" href={`#/cma/live/${entry.reportId}/v${entry.version}`} data-testid={`dash-report-live-${entry.reportId}`}>Xem trực tuyến</a>
        <a className="dash-button is-quiet" href={`#/cma/pdf/${entry.reportId}/v${entry.version}`}>Xem/tải PDF</a>
      </div>
      <p className="dash-muted">Gửi phản hồi: bản demo chưa có kênh phản hồi báo cáo trong HNRE; trao đổi trực tiếp với Môi giới phụ trách.</p>
    </article>
  )
}

/** One-dimensional ₫/m² strip: comparables as dots, the subject as a marker, the range as a band. */
function UnitPriceStrip({ data }) {
  const values = [...data.points.map(({ unitPrice }) => unitPrice), data.subjectUnitPrice, data.rangeUnit?.low, data.rangeUnit?.high].filter(Number.isFinite)
  const min = Math.min(...values) * 0.95
  const max = Math.max(...values) * 1.05
  const x = (value) => `${((value - min) / (max - min || 1)) * 100}%`
  return (
    <div className="dash-strip" role="img" aria-label={`Đơn giá chào của tài sản ${formatMillionsPerM2(data.subjectUnitPrice) ?? 'chưa có'} so với ${data.points.length} tin so sánh`}>
      <div className="dash-strip__axis">
        {data.rangeUnit ? <span className="dash-strip__band" style={{ left: x(data.rangeUnit.low), width: `calc(${x(data.rangeUnit.high)} - ${x(data.rangeUnit.low)})` }} title="Khoảng giá đề xuất" /> : null}
        {data.points.map((point) => <span key={point.id} className={`dash-strip__dot is-${point.kind}`} style={{ left: x(point.unitPrice) }} title={`${point.title}: ${formatMillionsPerM2(point.unitPrice)}`} />)}
        {Number.isFinite(data.subjectUnitPrice) ? <span className="dash-strip__subject" style={{ left: x(data.subjectUnitPrice) }} title={`Tài sản của bạn: ${formatMillionsPerM2(data.subjectUnitPrice)}`} /> : null}
      </div>
      <div className="dash-strip__scale"><span>{formatMillionsPerM2(min)}</span><span>{formatMillionsPerM2(max)}</span></div>
      <ul className="dash-strip__legend">
        <li><span className="dash-strip__subject is-legend" /> Giá chào của bạn {formatMillionsPerM2(data.subjectUnitPrice) ?? '(chưa có)'}</li>
        <li><span className="dash-strip__dot is-asking is-legend" /> Giá chào tin so sánh</li>
        <li><span className="dash-strip__dot is-transaction is-legend" /> Giá giao dịch</li>
        {data.rangeUnit ? <li><span className="dash-strip__band is-legend" /> Khoảng đề xuất {formatMillionsPerM2(data.rangeUnit.low)} – {formatMillionsPerM2(data.rangeUnit.high)}</li> : null}
      </ul>
    </div>
  )
}

function SellerTransaction({ caseId, projection, onNavigate }) {
  const progress = transactionProgress(caseId, projection)
  const obligations = projection.processing?.financialObligations ?? []
  return (
    <article className="landing-portal-panel dash-panel dash-transaction" data-testid={`dash-transaction-${projection.transaction.id}`}>
      <header>
        <div><strong>{projection.property.label}</strong><small className="landing-portal-mono">{projection.property.id} · {projection.listing?.id} · {projection.transaction.id}</small></div>
        <StatusPill tone={projection.transaction.completedAt ? 'success' : 'warning'}>{projection.transaction.status}</StatusPill>
      </header>
      <Steps steps={progress.steps} />
      <dl className="dash-facts">
        <div><dt>Việc tiếp theo</dt><dd>{progress.next ? `${progress.next.label} · ${progress.next.owner}` : 'Đã hoàn thành sang tên'}</dd></div>
        <div><dt>Nghĩa vụ tài chính</dt><dd>{obligations.length ? obligations.map(({ label, status }) => `${label}: ${status}`).join('; ') : 'Chưa có thông báo'}</dd></div>
      </dl>
      <button type="button" className="dash-button" onClick={() => onNavigate(`#/vai-tro/seller/ho-so/${projection.transaction.id}`)}>Mở hồ sơ giao dịch <ArrowRight aria-hidden="true" /></button>
    </article>
  )
}
