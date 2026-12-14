import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ChartBar,
  FolderOpen,
  HouseLine,
  NotePencil,
  Signpost,
} from '@phosphor-icons/react'
import { LISTING_PLATFORMS, LISTING_SHARING_GROUPS } from '../../demo/v5Data.js'
import { guidesFor } from '../../demo/dashboardGuides.js'
import { DECLARATION_STATUS } from '../../demo/ownerDeclaration.js'
import {
  CORRECTION_PENDING,
  openWorkItems,
  requestListingCorrection,
  sellerCases,
  sharedReports,
  sharingGroupLabels,
  transactionProgress,
} from '../../demo/personalDashboard.js'
import {
  DashboardOverview,
  TrackedDeal,
  EmptyState,
  Panel,
  NoDeal,
  StatusPill,
  Steps,
  TaskList,
} from './DashboardParts.jsx'
import { areaArticle, formatBillions, formatDate, formatDateTime, formatMoney } from './dashboardFormat.js'



function nowIso() {
  return new Date().toISOString()
}

function brokerLabel(representation) {
  const rep = representation?.parties?.representative
  if (!rep) return 'Chưa xác lập'
  if (representation.status === 'Đã xác nhận' || representation.status === 'Chờ xác nhận') return rep.maskedName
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
    { label: 'HNRE khởi tạo Mã rao bán', done: Boolean(projection.listing), at: rep?.confirmedAt, owner: 'HNRE' },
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
      <button type="button" className="dash-back" onClick={onBack} data-testid="dash-back"><ArrowLeft aria-hidden="true" /> Ứng dụng của tôi</button>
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
          <small className="landing-portal-mono">{projection.property.id} · {listing?.id ?? 'Mã rao bán chưa cấp'}</small>
        </div>
        <StatusPill tone={isPublished(projection) ? 'success' : listing ? 'warning' : 'neutral'}>{listing?.status ?? 'Chưa có Tin bán'}</StatusPill>
      </header>
      {listing ? (
        <>
          <dl className="dash-facts is-grid">
            <div><dt>Giá chào</dt><dd>{formatMoney(listing.askingPrice?.value) ?? 'Chưa có'}</dd></div>
            <div><dt>Môi giới phụ trách</dt><dd>{brokerLabel(rep)}</dd></div>
            <div><dt>Kênh đăng</dt><dd>{isPublished(projection) ? projection.listingDistributions.map(({ platform }) => LISTING_PLATFORMS.find(({ id }) => id === platform)?.label).join(' · ') : 'Chưa phát hành'}</dd></div>
            <div><dt>Phiên bản</dt><dd>{isPublished(projection) ? listing.provenance?.sourceVersion : 'Bản khởi tạo'}</dd></div>
            <div><dt>Cập nhật</dt><dd>{formatDateTime(projection.listingDistributions?.[0].updatedAt ?? sharing?.confirmedAt ?? rep?.confirmedAt)}</dd></div>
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
                    <small>Gửi {formatDateTime(item.requestedAt)} · Sàn chưa xử lý</small>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : (
        <p className="dash-muted">Mã rao bán: Chưa cấp. {nextListingStep(projection)?.label ?? 'Chờ Môi giới gửi đề nghị quyền đại diện'}.</p>
      )}
    </article>
  )
}

export default function SellerDashboard({ account, store, update, go, onNavigate, caseProjections, inventory, reports, segments, params, declarationNotifications }) {
  const cases = sellerCases(caseProjections)
  const propertyIds = cases.map(({ projection }) => projection.property.id)
  const corrections = store.correctionRequests.filter(({ propertyId }) => propertyIds.includes(propertyId))
  const allReports = sharedReports(reports, propertyIds)
  const activeListings = cases.filter(({ projection }) => isPublished(projection) && !projection.transaction?.completedAt)
  const processing = cases.filter(({ projection }) => projection.transaction?.id && !projection.transaction.completedAt)
  const transactions = cases.filter(({ projection }) => projection.transaction?.id)
  const completed = transactions.filter(({ projection }) => projection.transaction.completedAt)
  const confirmations = cases.flatMap(({ projection }) => openWorkItems(projection)
    .filter(({ kind }) => kind !== 'transaction')
    .map((item) => ({ ...item, projection })))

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
        <Panel title="Đang chờ bạn" meta={`${items.length} yêu cầu`} testId="dash-confirmations">
          <TaskList
            tasks={[
              ...items.map((item) => ({ id: item.id, title: item.title, detail: item.detail, record: `${item.projection.property.label} · ${item.projection.property.id}`, at: item.createdAt, cta: 'Xem và xác nhận', tone: 'warning', open: () => onNavigate(dossierHash(item.projection)) })),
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

  const latestReport = allReports[0] ?? null
  const tasks = [
    // Invitations to declare a transaction that 357/VPCC or VPĐKĐĐ reported; they stay here until submitted.
    ...declarationNotifications.filter(({ statusLabel }) => statusLabel === DECLARATION_STATUS.pending).map((notification) => ({
      id: notification.id,
      title: notification.title,
      detail: notification.body,
      record: `Nguồn: ${notification.sourceLabel}`,
      at: notification.createdAt,
      cta: notification.actionLabel,
      tone: 'warning',
      open: () => onNavigate(`#/vai-tro/seller/khai-bao/${notification.declarationSignalId}`),
    })),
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
  ]

  const apps = {
    'tra-cuu': { open: () => onNavigate('#/tin-ban') },
    'bao-cao': { badge: allReports.length || null, open: () => go('bao-cao') },
    'giao-dich': { badge: transactions.length || null, open: () => go('giao-dich') },
  }

  const listingCases = [...cases].sort((left, right) => Number(Boolean(right.projection.listing)) - Number(Boolean(left.projection.listing)))
  const stage = cases.some(({ projection }) => projection.transaction?.id) ? 'giai-doan-ho-so' : cases.some(({ projection }) => projection.listing) ? 'chuan-bi-tin-ban' : 'quyen-dai-dien'
  const guides = guidesFor('seller')
  const district = cases[0]?.projection.property.location?.district
  const articles = [
    latestReport ? reportArticle(latestReport) : null,
    guides.find(({ id }) => id === stage),
    district ? areaArticle(district, inventory) : null,
    ...guides.filter(({ id }) => id !== stage),
  ]

  return (
    <DashboardOverview
      eyebrow="Ứng dụng của tôi"
      account={account}
      tasks={tasks}
      emptyTasks="Không có yêu cầu xác nhận hay việc giao dịch nào chờ bạn."
      metrics={{
        properties: { value: cases.length, hint: 'Hồ sơ liên kết với tài khoản', onOpen: () => onNavigate('#/vai-tro/seller/bat-dong-san') },
        selling: { value: activeListings.length, hint: 'Tin bán đã phát hành lên HouseNow', onOpen: () => go('tin-ban-cua-toi?trang-thai=hoat-dong') },
        pending: { value: confirmations.length, hint: 'Quyền đại diện và thông tin chia sẻ', onOpen: () => go('xac-nhan') },
        completed: { value: completed.length, hint: `${processing.length} đang xử lý`, onOpen: () => go('giao-dich') },
      }}
      apps={apps}
      listings={{
        meta: `${cases.length} hồ sơ · ${activeListings.length} đang bán`,
        items: listingCases.map(({ projection }) => sellerListingItem(projection, {
          pending: corrections.some(({ listingId, status }) => listingId === projection.listing?.id && status === CORRECTION_PENDING),
          update: projection.notifications?.filter(({ readAt }) => !readAt).at(-1)?.title ?? null,
          onOpen: () => onNavigate(dossierHash(projection)),
        })),
        more: { label: `Quản lý Tin bán của tôi (${cases.length} hồ sơ)`, open: () => go('tin-ban-cua-toi') },
        empty: {
          icon: HouseLine,
          title: 'Chưa có Bất động sản liên kết',
          text: 'Bất động sản xuất hiện tại đây khi Môi giới gửi đề nghị quyền đại diện cho bạn xác nhận. Nhập Mã định danh BĐS không tự liên kết hay xác nhận quyền sở hữu.',
        },
      }}
      deals={{
        meta: `${transactions.length} giao dịch`,
        content: transactions.length
          ? transactions.map(({ caseId, projection }) => <TrackedDeal key={caseId} caseId={caseId} roleId="seller" projection={projection} onNavigate={onNavigate} />)
          : <NoDeal viewer="seller" />,
      }}
      articles={articles}
      onOpenArticle={(article) => (article.href ? onNavigate(article.href) : go(`huong-dan/${article.id}`))}
      onPostListing={() => onNavigate('#/vai-tro/seller/dang-tin')}
    />
  )
}

/** The latest published NCTT report as an item of “Báo cáo, tin tức và hướng dẫn”. */
function reportArticle(entry) {
  const { snapshot } = entry
  const range = snapshot.range?.final
  const rangeText = Number.isFinite(range?.low) && Number.isFinite(range?.high) ? `Khoảng giá đề xuất ${formatBillions(range.low)} – ${formatBillions(range.high)}` : 'Chưa có khoảng giá đề xuất'
  return {
    id: `bao-cao-${entry.reportId}`,
    href: `#/cma/live/${entry.reportId}/v${entry.version}`,
    type: `Báo cáo NCTT · v${entry.version}`,
    title: snapshot.title,
    summary: `${rangeText} · ${snapshot.comps.length} tin so sánh.`,
    source: `${snapshot.agent.name} · ${snapshot.agent.organization}`,
    date: entry.publishedAt,
    thumbnail: '/assets/dashboard/doc-nctt.webp',
  }
}

/** “Tin bán của tôi” card data for one linked property; managing it happens in the full view. */
function sellerListingItem(projection, { pending, update, onOpen }) {
  const listing = projection.listing
  return {
    id: projection.property.id,
    propertyId: projection.property.id,
    type: listing?.propertyType,
    status: listing?.status ?? 'Chưa có Tin bán',
    statusTone: isPublished(projection) ? 'success' : listing ? 'warning' : 'neutral',
    badge: pending ? 'Chờ Sàn xử lý' : null,
    update: update ?? (pending ? 'Yêu cầu chỉnh sửa giá đang chờ Sàn xử lý' : null),
    title: projection.property.label,
    onOpen,
    location: projection.property.location,
    askingPrice: listing?.askingPrice?.value,
    area: listing?.area,
    plid: listing?.id,
    broker: projection.ownerDeclaration ? projection.ownerDeclaration.broker?.name ?? 'Không qua môi giới' : brokerLabel(projection.representation),
    channel: isPublished(projection) ? 'HouseNow' : 'Chưa phát hành',
    next: projection.transaction?.id
      ? { label: 'Giao dịch', value: projection.transaction.status }
      : { label: 'Tiếp theo', value: nextListingStep(projection).label },
  }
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
      <p className="dash-muted">Gửi phản hồi: trao đổi trực tiếp với Môi giới phụ trách.</p>
    </article>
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
