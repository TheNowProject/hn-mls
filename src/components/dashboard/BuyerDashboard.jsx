import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookmarkSimple,
  CalendarCheck,
  ChartBar,
  FileText,
  FolderOpen,
  GitDiff,
  MagnifyingGlass,
  NotePencil,
  Scales,
  Target,
  UserCircle,
} from '@phosphor-icons/react'
import { MARKET_DATA_AS_OF } from '../../demo/marketRecords.js'
import { guidesFor } from '../../demo/dashboardGuides.js'
import {
  APPOINTMENT_STATUSES,
  COMPARE_LIMIT,
  KNOWN_DISTRICTS,
  PRICE_BUCKETS,
  PROPERTY_TYPES,
  buyerCases,
  cancelViewing,
  isUpcoming,
  markMatchesSeen,
  matchesNeeds,
  newMatches,
  openWorkItems,
  priceDistribution,
  requestViewing,
  setNeeds,
  supplyByDistrict,
  toggleCompare,
  toggleSaved,
  transactionProgress,
} from '../../demo/personalDashboard.js'
import {
  AppGrid,
  AppointmentList,
  BarChart,
  ChartFrame,
  EmptyState,
  GuideCards,
  ListingCard,
  Metric,
  Panel,
  Steps,
  StatusPill,
  TaskList,
} from './DashboardParts.jsx'
import { districtSlug, formatArea, formatBillions, formatDate, formatDateTime, formatLocation, formatMillionsPerM2, formatMoney } from './dashboardFormat.js'


const ICONS = { search: MagnifyingGlass, saved: BookmarkSimple, compare: GitDiff, calendar: CalendarCheck, folder: FolderOpen, file: FileText, chart: ChartBar, bell: Bell }
const RESPONSIBLE = 'Môi giới phụ trách Tin bán'

function nowIso() {
  return new Date().toISOString()
}

function needsSummary(needs) {
  if (!needs) return null
  const budget = needs.budgetMin !== null && needs.budgetMax !== null ? `${formatBillions(needs.budgetMin)} – ${formatBillions(needs.budgetMax)}`
    : needs.budgetMin !== null ? `Từ ${formatBillions(needs.budgetMin)}`
      : needs.budgetMax !== null ? `Đến ${formatBillions(needs.budgetMax)}`
        : 'Chưa đặt'
  return {
    districts: needs.districts.length ? needs.districts.join(', ') : 'Mọi khu vực',
    types: needs.types.length ? needs.types.join(', ') : 'Mọi loại hình',
    budget,
  }
}

/** Filters a list view by its URL parameters; returns the items and the labels of the scope. */
function filterListings(inventory, params, needs) {
  let items = inventory
  const scope = []
  if (params.get('phu-hop') === '1' && needs) {
    items = items.filter((listing) => matchesNeeds(listing, needs))
    scope.push('Phù hợp nhu cầu')
  }
  if (params.get('khu-vuc-nhu-cau') === '1' && needs) {
    items = items.filter((listing) => (!needs.districts.length || needs.districts.includes(listing.location.district))
      && (!needs.types.length || needs.types.includes(listing.propertyType)))
    scope.push('Khu vực và loại hình đang tìm')
  }
  const bucket = PRICE_BUCKETS.find(({ id }) => id === params.get('gia'))
  if (bucket) {
    items = items.filter(({ askingPrice }) => askingPrice.value >= bucket.min && askingPrice.value < bucket.max)
    scope.push(`Giá chào ${bucket.label}`)
  }
  const district = params.get('quan')
  if (district) {
    items = items.filter(({ location }) => location.district === district)
    scope.push(district)
  }
  const type = params.get('loai')
  if (type) {
    items = items.filter(({ propertyType }) => propertyType === type)
    scope.push(type)
  }
  return { items, scope }
}

function NeedsForm({ needs, onSave, onCancel }) {
  const [districts, setDistricts] = useState(needs?.districts ?? [])
  const [types, setTypes] = useState(needs?.types ?? [])
  const [min, setMin] = useState(needs?.budgetMin ? String(needs.budgetMin / 1e9) : '')
  const [max, setMax] = useState(needs?.budgetMax ? String(needs.budgetMax / 1e9) : '')
  const [error, setError] = useState('')
  const toggle = (list, setList, value) => setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value])
  const toVnd = (value) => (value.trim() === '' ? null : Math.round(Number(value) * 1e9))

  function submit(event) {
    event.preventDefault()
    const budgetMin = toVnd(min)
    const budgetMax = toVnd(max)
    if ([budgetMin, budgetMax].some((value) => value !== null && !(Number.isSafeInteger(value) && value > 0))) {
      setError('Ngân sách phải là số dương, tính bằng tỷ đồng.')
      return
    }
    if (budgetMin !== null && budgetMax !== null && budgetMin > budgetMax) {
      setError('Ngân sách tối thiểu không được lớn hơn tối đa.')
      return
    }
    if (!districts.length && !types.length && budgetMin === null && budgetMax === null) {
      setError('Chọn ít nhất một khu vực, loại hình hoặc mức ngân sách.')
      return
    }
    onSave({ districts, types, budgetMin, budgetMax })
  }

  return (
    <form className="dash-form" onSubmit={submit} data-testid="dash-needs-form">
      <fieldset>
        <legend>Khu vực đang tìm (Quận/Huyện)</legend>
        <div className="landing-portal-filters">
          {KNOWN_DISTRICTS.map((district) => (
            <button key={district} type="button" aria-pressed={districts.includes(district)} onClick={() => toggle(districts, setDistricts, district)} data-testid={`dash-need-district-${districtSlug(district)}`}>{district}</button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Loại hình</legend>
        <div className="landing-portal-filters">
          {PROPERTY_TYPES.map((type) => (
            <button key={type} type="button" aria-pressed={types.includes(type)} onClick={() => toggle(types, setTypes, type)} data-testid={`dash-need-type-${type === 'Căn hộ chung cư' ? 'can-ho' : 'nha-rieng'}`}>{type}</button>
          ))}
        </div>
      </fieldset>
      <fieldset className="dash-form__row">
        <legend>Ngân sách (tỷ đồng)</legend>
        <label><span>Từ</span><input type="number" min="0.1" step="0.1" inputMode="decimal" value={min} onChange={(event) => setMin(event.target.value)} data-testid="dash-need-min" /></label>
        <label><span>Đến</span><input type="number" min="0.1" step="0.1" inputMode="decimal" value={max} onChange={(event) => setMax(event.target.value)} data-testid="dash-need-max" /></label>
      </fieldset>
      {error ? <p className="dash-form__error" role="alert" data-testid="dash-needs-error">{error}</p> : null}
      <div className="dash-actions">
        <button type="submit" className="landing-portal-primary" data-testid="dash-needs-save">Lưu nhu cầu</button>
        <button type="button" className="dash-button is-quiet" onClick={onCancel}>Hủy</button>
      </div>
      <p className="dash-muted">Nhu cầu lưu theo tài khoản trên trình duyệt này và chỉ dùng để lọc gợi ý trên trang.</p>
    </form>
  )
}

function ViewingForm({ listing, onSubmit }) {
  const [when, setWhen] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  function submit(event) {
    event.preventDefault()
    const scheduledAt = when ? new Date(when).toISOString() : ''
    if (!scheduledAt || Date.parse(scheduledAt) <= Date.now()) {
      setError('Chọn thời gian xem trong tương lai.')
      return
    }
    if (!onSubmit({ listing, scheduledAt, note })) setError('Bạn đã có lịch xem đang mở cho Tin bán này.')
  }
  return (
    <form className="dash-form" onSubmit={submit} data-testid="dash-viewing-form">
      <label><span>Thời gian mong muốn</span><input type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} required data-testid="dash-viewing-time" /></label>
      <label><span>Ghi chú cho người phụ trách (tùy chọn)</span><textarea rows="2" maxLength="200" value={note} onChange={(event) => setNote(event.target.value)} /></label>
      {error ? <p className="dash-form__error" role="alert">{error}</p> : null}
      <button type="submit" className="landing-portal-primary" data-testid="dash-viewing-submit"><CalendarCheck aria-hidden="true" /> Gửi đề nghị lịch xem</button>
    </form>
  )
}

function ViewHeader({ title, lede, onBack, children }) {
  return (
    <header className="dash-view-header">
      <button type="button" className="dash-back" onClick={onBack} data-testid="dash-back"><ArrowLeft aria-hidden="true" /> Tổng quan của tôi</button>
      <h1>{title}</h1>
      {lede ? <p>{lede}</p> : null}
      {children}
    </header>
  )
}

export default function BuyerDashboard({ account, store, data, update, go, onNavigate, caseProjections, inventory, reports, segments, params }) {
  const [editingNeeds, setEditingNeeds] = useState(false)
  const [seenAtMount] = useState(() => new Set(data.seenMatches))
  // Opening the matching list marks its Tin bán as seen, which is what “Tin mới phù hợp” counts.
  const viewingMatches = segments[0] === 'tin-ban' && !segments[1] && params.get('phu-hop') === '1'
  useEffect(() => {
    if (!viewingMatches || !data.needs) return
    const ids = inventory.filter((listing) => matchesNeeds(listing, data.needs)).map(({ id }) => id)
    update((current) => markMatchesSeen(current, account.username, ids))
  }, [viewingMatches, data.needs, inventory, account.username]) // eslint-disable-line react-hooks/exhaustive-deps
  const now = nowIso()
  const needs = data.needs
  const summary = needsSummary(needs)
  const savedIds = new Set(data.saved.map(({ listingId }) => listingId))
  const matches = needs ? inventory.filter((listing) => matchesNeeds(listing, needs)) : []
  const unseen = needs ? newMatches(inventory, data) : []
  const myAppointments = store.appointments.filter(({ buyer }) => buyer === account.username)
    .sort((left, right) => Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt))
  const upcoming = myAppointments.filter((item) => isUpcoming(item, now))
  const transactions = buyerCases(caseProjections)
  const savedChanges = data.saved.map((entry) => {
    const current = inventory.find(({ id }) => id === entry.listingId)
    return {
      ...entry,
      current,
      priceChanged: Boolean(current && entry.askingPrice !== null && current.askingPrice.value !== entry.askingPrice),
      unavailable: !current,
    }
  })

  const listingProps = (listing) => ({
    listing,
    saved: savedIds.has(listing.id),
    compared: data.compare.includes(listing.id),
    compareFull: data.compare.length >= COMPARE_LIMIT,
    isNew: needs ? matchesNeeds(listing, needs) && !seenAtMount.has(listing.id) : false,
    onOpen: () => go(`tin-ban/${listing.id}`),
    onToggleSave: () => update((current) => toggleSaved(current, account.username, listing, nowIso()), savedIds.has(listing.id) ? 'Đã bỏ lưu Tin bán.' : 'Đã lưu Tin bán.'),
    onToggleCompare: () => update((current) => toggleCompare(current, account.username, listing.id), data.compare.includes(listing.id) ? 'Đã bỏ khỏi danh sách so sánh.' : 'Đã thêm vào danh sách so sánh.'),
  })

  function submitViewing({ listing, scheduledAt, note }) {
    return update((current) => requestViewing(current, { username: account.username, buyerName: account.displayName, listing, scheduledAt, note, now: nowIso() }), 'Đã gửi đề nghị lịch xem.')
  }

  const appointmentList = (items, compact = false) => (
    <AppointmentList
      appointments={items}
      viewer="buyer"
      compact={compact}
      responsibleFor={() => RESPONSIBLE}
      onOpenListing={(item) => go(`tin-ban/${item.listingId}`)}
      onCancel={(item) => update((current) => cancelViewing(current, { id: item.id, username: account.username, now: nowIso() }), 'Đã hủy lịch xem.')}
    />
  )

  // ---------- sub views ----------

  const view = segments[0] ?? ''

  if (view === 'nhu-cau' || editingNeeds) {
    return (
      <div className="dash-view">
        <ViewHeader title="Cập nhật nhu cầu" lede="Khu vực, loại hình và ngân sách dùng để lọc Tin bán gợi ý trên trang tổng quan." onBack={() => { setEditingNeeds(false); go() }} />
        <section className="landing-portal-panel dash-panel">
          <NeedsForm
            needs={needs}
            onCancel={() => { setEditingNeeds(false); go() }}
            onSave={(next) => {
              update((current) => setNeeds(current, account.username, next), 'Đã lưu nhu cầu tìm mua.')
              setEditingNeeds(false)
              go()
            }}
          />
        </section>
      </div>
    )
  }

  if (view === 'tin-ban' && segments[1]) {
    const listing = inventory.find(({ id }) => id === segments[1])
    if (!listing) {
      return (
        <div className="dash-view">
          <ViewHeader title="Tin bán không khả dụng" onBack={() => go()} />
          <EmptyState icon={MagnifyingGlass} title="Không tìm thấy Tin bán đang chào bán" action={<button type="button" className="dash-button" onClick={() => go('tin-ban')}>Tra cứu Tin bán</button>} testId="dash-listing-missing">
            Tin bán {segments[1]} không còn công khai hoặc không phải Tin bán dành cho người mua.
          </EmptyState>
        </div>
      )
    }
    const openForListing = myAppointments.filter(({ listingId }) => listingId === listing.id)
    const hasOpen = openForListing.some(({ status }) => status === APPOINTMENT_STATUSES.requested || status === APPOINTMENT_STATUSES.confirmed)
    const unit = listing.area?.value ? listing.askingPrice.value / listing.area.value : null
    return (
      <div className="dash-view">
        <ViewHeader title={listing.title} lede={formatLocation(listing.location)} onBack={() => go()} />
        <div className="dash-layout">
          <section className="landing-portal-panel dash-panel" data-testid="dash-listing-detail">
            <dl className="dash-facts is-grid">
              <div><dt>Giá chào</dt><dd>{formatMoney(listing.askingPrice.value)}</dd></div>
              <div><dt>Diện tích</dt><dd>{formatArea(listing.area) ?? 'Chưa có dữ liệu'}</dd></div>
              <div><dt>Giá chào/m²</dt><dd>{formatMillionsPerM2(unit) ?? 'Chưa đủ dữ liệu'}</dd></div>
              <div><dt>Loại hình</dt><dd>{listing.propertyType}</dd></div>
              <div><dt>Phòng ngủ</dt><dd>{listing.bedrooms ?? 'Chưa có dữ liệu'}</dd></div>
              <div><dt>Trạng thái</dt><dd>{listing.status}</dd></div>
              <div><dt>PLID</dt><dd className="landing-portal-mono">{listing.id}</dd></div>
              <div><dt>NPID</dt><dd className="landing-portal-mono">{listing.propertyId}</dd></div>
              <div><dt>Nguồn</dt><dd>{listing.provenance?.source} · {listing.provenance?.sourceKey}</dd></div>
              <div><dt>Phiên bản nguồn</dt><dd>{listing.provenance?.sourceVersion} · nhận {formatDateTime(listing.provenance?.retrievedAt)}</dd></div>
            </dl>
            <div className="dash-actions">
              <button type="button" className={`dash-icon-toggle${savedIds.has(listing.id) ? ' is-on' : ''}`} aria-pressed={savedIds.has(listing.id)} onClick={listingProps(listing).onToggleSave} data-testid={`dash-save-${listing.id}`}><BookmarkSimple weight={savedIds.has(listing.id) ? 'fill' : 'regular'} aria-hidden="true" /> {savedIds.has(listing.id) ? 'Đã lưu' : 'Lưu tin'}</button>
              <button type="button" className={`dash-icon-toggle${data.compare.includes(listing.id) ? ' is-on' : ''}`} aria-pressed={data.compare.includes(listing.id)} disabled={!data.compare.includes(listing.id) && data.compare.length >= COMPARE_LIMIT} onClick={listingProps(listing).onToggleCompare} data-testid={`dash-compare-${listing.id}`}><Scales aria-hidden="true" /> {data.compare.includes(listing.id) ? 'Đang so sánh' : 'So sánh'}</button>
            </div>
            <p className="dash-muted">Trang chỉ hiển thị trường dữ liệu công khai của Tin bán. Ảnh, mô tả và thông tin liên hệ chưa được nguồn chia sẻ.</p>
          </section>
          <aside className="landing-portal-panel dash-panel">
            <header className="landing-portal-panel__header"><h2>Lịch xem</h2></header>
            {openForListing.length ? appointmentList(openForListing) : null}
            {hasOpen ? <p className="dash-muted">Bạn đã có lịch xem đang mở cho Tin bán này.</p> : <ViewingForm listing={listing} onSubmit={submitViewing} />}
            <p className="dash-muted">Người phụ trách: {RESPONSIBLE} ({listing.provenance?.source}). Thông tin liên hệ chỉ hiển thị khi được cho phép.</p>
          </aside>
        </div>
      </div>
    )
  }

  if (view === 'tin-ban') {
    const { items, scope } = filterListings(inventory, params, needs)
    return (
      <div className="dash-view">
        <ViewHeader title="Tra cứu Tin bán" lede="Tin bán đang chào bán, có PLID và giá chào. Bất động sản đang mời đăng ký quyền bán không thuộc danh sách này." onBack={() => go()}>
          <div className="landing-portal-filters">
            <button type="button" aria-pressed={!scope.length} onClick={() => go('tin-ban')}>Tất cả</button>
            {needs ? <button type="button" aria-pressed={params.get('phu-hop') === '1'} onClick={() => go('tin-ban?phu-hop=1')} data-testid="dash-filter-match">Phù hợp nhu cầu</button> : null}
            {PRICE_BUCKETS.map((bucket) => <button key={bucket.id} type="button" aria-pressed={params.get('gia') === bucket.id} onClick={() => go(`tin-ban?gia=${bucket.id}`)}>{bucket.label}</button>)}
          </div>
        </ViewHeader>
        <p className="dash-result-meta" role="status" data-testid="dash-listing-count">{items.length} Tin bán{scope.length ? ` · ${scope.join(' · ')}` : ''}</p>
        {items.length ? (
          <div className="dash-listing-grid">{items.map((listing) => <ListingCard key={listing.id} {...listingProps(listing)} />)}</div>
        ) : (
          <EmptyState icon={MagnifyingGlass} title="Chưa có Tin bán trong phạm vi này" action={<button type="button" className="dash-button" onClick={() => go('tin-ban')}>Xem tất cả Tin bán</button>}>
            Thử bỏ bớt bộ lọc hoặc mở rộng nhu cầu.
          </EmptyState>
        )}
      </div>
    )
  }

  if (view === 'da-luu') {
    return (
      <div className="dash-view">
        <ViewHeader title="Tin đã lưu" lede="Giá và trạng thái lúc lưu được giữ lại để bạn thấy khi Tin bán thay đổi." onBack={() => go()} />
        {savedChanges.length ? (
          <ul className="dash-rows" data-testid="dash-saved-list">
            {savedChanges.map((entry) => (
              <li key={entry.listingId} data-testid={`dash-saved-${entry.listingId}`}>
                <div>
                  <strong>{entry.current?.title ?? entry.title}</strong>
                  <small className="landing-portal-mono">{entry.listingId} · lưu {formatDateTime(entry.savedAt)}</small>
                </div>
                <div>
                  {entry.unavailable ? <StatusPill tone="neutral">Không còn công khai</StatusPill>
                    : entry.priceChanged ? <StatusPill tone="warning">Giá đổi: {formatBillions(entry.askingPrice)} → {formatBillions(entry.current.askingPrice.value)}</StatusPill>
                      : <span>{formatBillions(entry.current.askingPrice.value)} · {entry.current.status}</span>}
                </div>
                <div className="dash-actions">
                  {entry.current ? <button type="button" className="dash-button" onClick={() => go(`tin-ban/${entry.listingId}`)}>Chi tiết</button> : null}
                  <button type="button" className="dash-button is-quiet" onClick={() => update((current) => toggleSaved(current, account.username, { id: entry.listingId }, nowIso()), 'Đã bỏ lưu Tin bán.')} data-testid={`dash-unsave-${entry.listingId}`}>Bỏ lưu</button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={BookmarkSimple} title="Chưa lưu Tin bán nào" action={<button type="button" className="dash-button" onClick={() => go('tin-ban')}>Tra cứu Tin bán</button>} testId="dash-saved-empty">
            Bấm “Lưu tin” trên một Tin bán để theo dõi thay đổi giá và trạng thái.
          </EmptyState>
        )}
      </div>
    )
  }

  if (view === 'so-sanh') {
    const rows = data.compare.map((id) => ({ id, listing: inventory.find((item) => item.id === id) ?? null }))
    const available = rows.filter(({ listing }) => listing)
    const missing = (value) => value ?? <span className="dash-missing">Chưa có dữ liệu</span>
    const attributes = [
      ['Giá chào', (l) => formatMoney(l.askingPrice.value)],
      ['Diện tích', (l) => formatArea(l.area)],
      ['Giá chào/m²', (l) => (l.area?.value ? formatMillionsPerM2(l.askingPrice.value / l.area.value) : null)],
      ['Loại hình', (l) => l.propertyType],
      ['Khu vực', (l) => formatLocation(l.location)],
      ['Phòng ngủ', (l) => l.bedrooms],
      ['Trạng thái', (l) => l.status],
      ['NPID', (l) => l.propertyId],
      ['Nguồn', (l) => (l.provenance ? `${l.provenance.source} · ${l.provenance.sourceVersion}` : null)],
    ]
    return (
      <div className="dash-view">
        <ViewHeader title="So sánh bất động sản" lede={`Chọn 2–${COMPARE_LIMIT} Tin bán bằng nút “So sánh”. Dữ liệu thiếu được ghi rõ, không tự điền.`} onBack={() => go()} />
        {rows.some(({ listing }) => !listing) ? (
          <p className="dash-alert">Một số Tin bán đã chọn không còn công khai: {rows.filter(({ listing }) => !listing).map(({ id }) => id).join(', ')}.{' '}
            {rows.filter(({ listing }) => !listing).map(({ id }) => <button key={id} type="button" className="dash-link" onClick={() => update((current) => toggleCompare(current, account.username, id))}>Bỏ {id}</button>)}
          </p>
        ) : null}
        {available.length >= 2 ? (
          <div className="landing-portal-panel dash-panel dash-compare" data-testid="dash-compare-table">
            <table>
              <thead>
                <tr><th scope="col">Thuộc tính</th>{available.map(({ listing }) => (
                  <th key={listing.id} scope="col">
                    <button type="button" className="dash-link" onClick={() => go(`tin-ban/${listing.id}`)}>{listing.title}</button>
                    <small className="landing-portal-mono">{listing.id}</small>
                    <button type="button" className="dash-button is-quiet" onClick={() => update((current) => toggleCompare(current, account.username, listing.id))}>Bỏ</button>
                  </th>
                ))}</tr>
              </thead>
              <tbody>
                {attributes.map(([label, read]) => (
                  <tr key={label}><th scope="row">{label}</th>{available.map(({ listing }) => <td key={listing.id}>{missing(read(listing))}</td>)}</tr>
                ))}
              </tbody>
            </table>
            <p className="dash-muted">Giá chào/m² chia giá chào cho diện tích ghi trên Tin bán; đây là giá chào bán, không phải giá giao dịch.</p>
          </div>
        ) : (
          <EmptyState icon={Scales} title={available.length ? 'Cần chọn thêm ít nhất 1 Tin bán' : 'Chưa chọn Tin bán để so sánh'} action={<button type="button" className="dash-button" onClick={() => go('tin-ban')}>Chọn Tin bán</button>} testId="dash-compare-empty">
            {available.length ? `Đã chọn ${available[0].listing.title}.` : 'So sánh cần từ 2 đến 4 Tin bán.'}
          </EmptyState>
        )}
      </div>
    )
  }

  if (view === 'lich-xem') {
    return (
      <div className="dash-view">
        <ViewHeader title="Lịch xem" lede="Các đề nghị xem nhà của tài khoản; thay đổi ghi vào cùng bản ghi lịch mà Người bán nhìn thấy." onBack={() => go()} />
        {myAppointments.length ? <section className="landing-portal-panel dash-panel">{appointmentList([...myAppointments].reverse())}</section> : (
          <EmptyState icon={CalendarCheck} title="Chưa có lịch xem" action={<button type="button" className="dash-button" onClick={() => go('tin-ban')}>Tìm Tin bán để đặt lịch</button>} testId="dash-appointments-empty">
            Mở một Tin bán và gửi đề nghị thời gian xem.
          </EmptyState>
        )}
      </div>
    )
  }

  if (view === 'giao-dich' || view === 'tai-lieu') {
    return (
      <div className="dash-view">
        <ViewHeader title={view === 'giao-dich' ? 'Hồ sơ giao dịch của tôi' : 'Tài liệu được chia sẻ'} lede={view === 'giao-dich' ? 'Giao dịch mà tài khoản được ghi nhận là bên mua.' : 'Tài liệu các bên chia sẻ với tài khoản trong hồ sơ giao dịch.'} onBack={() => go()} />
        {view === 'tai-lieu' ? (
          <EmptyState icon={FileText} title="Chưa có tài liệu được chia sẻ" action={transactions.length ? <button type="button" className="dash-button" onClick={() => go('giao-dich')}>Xem hồ sơ giao dịch</button> : <button type="button" className="dash-button" onClick={() => go('tin-ban')}>Tra cứu Tin bán</button>} testId="dash-documents-empty">
            HNRE chưa nhận tài liệu nào được chia sẻ cho Người mua. Hợp đồng công chứng do Môi giới khai báo không hiển thị trong phạm vi tài khoản này.
          </EmptyState>
        ) : transactions.length ? transactions.map(({ caseId, projection }) => <TransactionCard key={caseId} caseId={caseId} projection={projection} onNavigate={onNavigate} />) : (
          <EmptyState icon={FolderOpen} title="Chưa có giao dịch" action={<button type="button" className="dash-button" onClick={() => go('tin-ban')}>Tra cứu Tin bán</button>} testId="dash-transactions-empty">
            Hồ sơ giao dịch hiển thị khi Môi giới khai báo giao dịch đã công chứng có tài khoản là bên mua.
          </EmptyState>
        )}
      </div>
    )
  }

  if (view === 'bao-cao') {
    return (
      <div className="dash-view">
        <ViewHeader title="Báo cáo NCTT được chia sẻ" onBack={() => go()} />
        <EmptyState icon={ChartBar} title="Chưa nhận báo cáo" action={<button type="button" className="dash-button" onClick={() => go('huong-dan/doc-nctt')}>Cách đọc Báo cáo NCTT</button>} testId="dash-reports-empty">
          Môi giới gửi Báo cáo NCTT qua liên kết trực tuyến hoặc PDF. HNRE chưa ghi nhận báo cáo nào chia sẻ cho tài khoản Người mua ({reports.length ? 'các báo cáo hiện có dành cho Người bán' : 'chưa có báo cáo nào được xuất bản'}).
        </EmptyState>
      </div>
    )
  }

  // ---------- overview ----------

  const tasks = [
    ...(!needs ? [{ id: 'needs', title: 'Thiết lập nhu cầu tìm mua', detail: 'Chọn khu vực, loại hình và ngân sách để nhận gợi ý Tin bán phù hợp.', cta: 'Thiết lập', tone: 'info', open: () => go('nhu-cau') }] : []),
    ...transactions.flatMap(({ projection }) => openWorkItems(projection).map((item) => ({
      id: item.id,
      title: item.title,
      detail: item.detail,
      record: `${projection.property.label} · ${projection.transaction.id}`,
      at: item.createdAt,
      cta: 'Mở hồ sơ',
      tone: 'warning',
      open: () => onNavigate(`#/vai-tro/buyer/ho-so/${projection.transaction.id}`),
    }))),
    ...myAppointments.filter(({ status }) => status === APPOINTMENT_STATUSES.declined).map((item) => ({
      id: `declined-${item.id}`, title: 'Lịch xem bị từ chối', detail: 'Đề nghị một thời gian khác nếu bạn vẫn quan tâm.', record: `${item.title} · ${item.listingId}`, at: item.scheduledAt, cta: 'Đề nghị lại', tone: 'warning', open: () => go(`tin-ban/${item.listingId}`),
    })),
    ...upcoming.filter(({ status }) => status === APPOINTMENT_STATUSES.confirmed).map((item) => ({
      id: `confirmed-${item.id}`, title: 'Lịch xem đã được xác nhận', detail: 'Kiểm tra thời gian và chuẩn bị câu hỏi cho buổi xem.', record: `${item.title} · ${item.listingId}`, at: item.scheduledAt, cta: 'Xem lịch', tone: 'success', open: () => go('lich-xem'),
    })),
    ...(unseen.length ? [{ id: 'new-matches', title: `${unseen.length} Tin bán mới phù hợp nhu cầu`, detail: 'Tin bán đang chào phù hợp khu vực, loại hình và ngân sách mà bạn chưa xem.', cta: 'Xem Tin bán', tone: 'info', open: () => go('tin-ban?phu-hop=1') }] : []),
    ...savedChanges.filter(({ priceChanged, unavailable }) => priceChanged || unavailable).map((entry) => ({
      id: `saved-${entry.listingId}`,
      title: entry.unavailable ? 'Tin đã lưu không còn công khai' : 'Tin đã lưu thay đổi giá chào',
      detail: entry.unavailable ? 'Tin bán đã ngừng hiển thị công khai.' : `${formatBillions(entry.askingPrice)} → ${formatBillions(entry.current.askingPrice.value)}`,
      record: `${entry.title} · ${entry.listingId}`,
      cta: entry.unavailable ? 'Xem tin đã lưu' : 'Xem Tin bán',
      tone: 'info',
      open: () => (entry.unavailable ? go('da-luu') : go(`tin-ban/${entry.listingId}`)),
    })),
  ]

  const apps = [
    { id: 'tra-cuu', icon: 'search', name: 'Tra cứu Tin bán', description: `${inventory.length} Tin bán đang chào có PLID và giá chào.`, open: () => go('tin-ban') },
    { id: 'tin-da-luu', icon: 'saved', name: 'Tin đã lưu', description: 'Theo dõi giá và trạng thái của Tin bán đã lưu.', badge: data.saved.length || null, open: () => go('da-luu') },
    { id: 'so-sanh', icon: 'compare', name: 'So sánh bất động sản', description: 'Đặt 2–4 Tin bán cạnh nhau theo giá, diện tích, loại hình.', badge: data.compare.length || null, open: () => go('so-sanh') },
    { id: 'lich-xem', icon: 'calendar', name: 'Lịch xem', description: 'Đề nghị, xác nhận và hủy lịch xem nhà.', badge: upcoming.length || null, open: () => go('lich-xem') },
    { id: 'giao-dich', icon: 'folder', name: 'Hồ sơ giao dịch của tôi', description: 'Tiến độ giao dịch mà bạn là bên mua.', open: () => go('giao-dich') },
    { id: 'tai-lieu', icon: 'file', name: 'Tài liệu được chia sẻ', description: 'Tài liệu các bên chia sẻ trong hồ sơ giao dịch.', open: () => go('tai-lieu') },
    { id: 'bao-cao', icon: 'chart', name: 'Báo cáo NCTT được chia sẻ', description: 'Báo cáo nghiên cứu thị trường Môi giới gửi bạn.', open: () => go('bao-cao') },
    { id: 'thong-bao', icon: 'bell', name: 'Thông báo', description: 'Thông báo về hồ sơ và giao dịch của tài khoản.', open: () => onNavigate('#/vai-tro/buyer/thong-bao') },
  ]

  // Chart scope: the districts and types the buyer looks for, else every public Tin bán.
  const chartScope = needs ? inventory.filter((listing) => (!needs.districts.length || needs.districts.includes(listing.location.district))
    && (!needs.types.length || needs.types.includes(listing.propertyType))) : inventory
  const scopeLabel = needs ? `${summary.districts} · ${summary.types}` : 'Toàn bộ Tin bán công khai'
  const distribution = priceDistribution(chartScope, needs)
  const supply = supplyByDistrict(needs?.types.length ? inventory.filter(({ propertyType }) => needs.types.includes(propertyType)) : inventory)
  const latestUpdate = inventory.map(({ provenance }) => provenance?.retrievedAt).filter(Boolean).sort().at(-1)
  const suggestions = needs ? matches : inventory
  const firstDistrict = needs?.districts[0]
  const guides = guidesFor('buyer')
  const featured = firstDistrict ? { id: districtSlug(firstDistrict), type: 'Dữ liệu thị trường', title: `Nguồn cung Tin bán tại ${firstDistrict}`, summary: `Tin bán đang chào tại khu vực bạn đang tìm, tổng hợp từ dữ liệu công khai trên HNRE.`, source: 'Tổng hợp từ Tin bán công khai trên HNRE', date: latestUpdate, illustrative: true } : guides[0]
  const related = (firstDistrict ? guides : guides.slice(1)).slice(0, 3)

  return (
    <>
      <section className="dash-greeting" data-testid="dash-greeting">
        <div>
          <p className="landing-v5-eyebrow"><span /> Tổng quan của tôi · Người mua</p>
          <h1>Chào {account.displayName}</h1>
          <p className="dash-greeting__context">Ngữ cảnh: Tìm mua · {account.memberCode}</p>
        </div>
        {summary ? (
          <dl className="dash-needs" data-testid="dash-needs">
            <div><dt>Khu vực</dt><dd>{summary.districts}</dd></div>
            <div><dt>Loại hình</dt><dd>{summary.types}</dd></div>
            <div><dt>Ngân sách</dt><dd>{summary.budget}</dd></div>
            <button type="button" className="dash-button" onClick={() => setEditingNeeds(true)} data-testid="dash-edit-needs"><NotePencil aria-hidden="true" /> Cập nhật nhu cầu</button>
          </dl>
        ) : (
          <div className="dash-needs is-empty" data-testid="dash-needs-empty">
            <Target weight="duotone" aria-hidden="true" />
            <p><strong>Chưa thiết lập nhu cầu.</strong> Chọn khu vực, loại hình và ngân sách để HNRE lọc Tin bán gợi ý cho bạn.</p>
            <button type="button" className="landing-portal-primary" onClick={() => setEditingNeeds(true)} data-testid="dash-edit-needs">Thiết lập nhu cầu</button>
          </div>
        )}
      </section>

      <div className="dash-layout">
        <div className="dash-column">
          <Panel id="dash-tasks" title="Việc cần xử lý" meta={`${tasks.length} việc`} testId="dash-tasks">
            <TaskList tasks={tasks} onOpen={(task) => task.open()} emptyText="Bạn không có lịch xem, phản hồi hay việc giao dịch nào cần xử lý." />
          </Panel>

          <div className="dash-metrics" data-testid="dash-metrics">
            <Metric label="Tin đã lưu" value={data.saved.length} hint={data.saved.length ? 'Mở danh sách tin đã lưu' : 'Chưa lưu tin nào'} onOpen={() => go('da-luu')} testId="dash-metric-saved" />
            <Metric label="Tin mới phù hợp" value={needs ? unseen.length : null} missing="Chưa có nhu cầu" hint={needs ? 'Chưa xem kể từ lần mở gần nhất' : 'Thiết lập nhu cầu để tính'} onOpen={() => (needs ? go('tin-ban?phu-hop=1') : go('nhu-cau'))} testId="dash-metric-new" />
            <Metric label="Lịch xem sắp tới" value={upcoming.length} hint={`${upcoming.filter(({ status }) => status === APPOINTMENT_STATUSES.confirmed).length} đã xác nhận`} onOpen={() => go('lich-xem')} testId="dash-metric-viewings" />
            <Metric label="Giao dịch đang theo dõi" value={transactions.length} hint={`${transactions.filter(({ projection }) => projection.transaction.completedAt).length} đã hoàn thành sang tên`} onOpen={() => go('giao-dich')} testId="dash-metric-transactions" />
          </div>

          <Panel id="dash-apps" title="Ứng dụng của tôi" meta={`${apps.length} ứng dụng`} testId="dash-apps">
            <AppGrid apps={apps} icons={ICONS} onOpen={(app) => app.open()} />
          </Panel>

          <Panel id="dash-listings" title={needs ? 'Tin bán phù hợp nhu cầu' : 'Tin bán đang chào'} meta={`${suggestions.length} Tin bán`} testId="dash-suggestions">
            {suggestions.length ? (
              <div className="dash-listing-grid">{suggestions.slice(0, 4).map((listing) => <ListingCard key={listing.id} {...listingProps(listing)} />)}</div>
            ) : (
              <EmptyState icon={MagnifyingGlass} title="Chưa có Tin bán phù hợp" action={<button type="button" className="dash-button" onClick={() => setEditingNeeds(true)}>Mở rộng nhu cầu</button>} testId="dash-suggestions-empty">
                Không có Tin bán đang chào khớp {summary?.districts} · {summary?.types} · {summary?.budget}.
              </EmptyState>
            )}
            {suggestions.length > 4 ? <button type="button" className="dash-button" onClick={() => go(needs ? 'tin-ban?phu-hop=1' : 'tin-ban')}>Xem tất cả {suggestions.length} Tin bán <ArrowRight aria-hidden="true" /></button> : null}
            <h3 className="dash-subhead">Tin đã lưu</h3>
            {savedChanges.length ? (
              <ul className="dash-rows is-compact">
                {savedChanges.slice(0, 4).map((entry) => (
                  <li key={entry.listingId}>
                    <button type="button" className="dash-link" onClick={() => (entry.current ? go(`tin-ban/${entry.listingId}`) : go('da-luu'))}>{entry.current?.title ?? entry.title}</button>
                    {entry.unavailable ? <StatusPill>Không còn công khai</StatusPill> : entry.priceChanged ? <StatusPill tone="warning">Giá đổi</StatusPill> : <span>{formatBillions(entry.current.askingPrice.value)}</span>}
                  </li>
                ))}
              </ul>
            ) : <p className="dash-muted">Chưa lưu Tin bán nào. Bấm “Lưu tin” trên một Tin bán để theo dõi thay đổi giá.</p>}
          </Panel>

          <Panel id="dash-transactions" title="Giao dịch đang theo dõi" meta={`${transactions.length} giao dịch`} testId="dash-transactions">
            {transactions.length ? transactions.map(({ caseId, projection }) => <TransactionCard key={caseId} caseId={caseId} projection={projection} onNavigate={onNavigate} />) : (
              <EmptyState icon={FolderOpen} title="Chưa có giao dịch" testId="dash-transactions-empty">
                Hồ sơ giao dịch hiển thị khi Môi giới khai báo giao dịch đã công chứng có tài khoản là bên mua.
              </EmptyState>
            )}
          </Panel>
        </div>

        <aside className="dash-column">
          <Panel id="dash-appointments" title="Lịch hẹn" meta={`${upcoming.length} sắp tới`} testId="dash-appointments">
            {upcoming.length ? appointmentList(upcoming.slice(0, 4), true) : (
              <EmptyState icon={CalendarCheck} title="Chưa có lịch xem sắp tới" action={<button type="button" className="dash-button" onClick={() => go('tin-ban')}>Tìm Tin bán để đặt lịch</button>}>Đề nghị lịch xem từ trang chi tiết Tin bán.</EmptyState>
            )}
            {myAppointments.length ? <button type="button" className="dash-button" onClick={() => go('lich-xem')}>Tất cả lịch xem <ArrowRight aria-hidden="true" /></button> : null}
          </Panel>
          <Panel id="dash-contact" title="Người phụ trách" testId="dash-contact">
            <div className="dash-contact">
              <UserCircle weight="duotone" aria-hidden="true" />
              <p>Mỗi Tin bán do {RESPONSIBLE.toLocaleLowerCase('vi')} trên kênh nguồn xử lý lịch xem. Thông tin liên hệ chỉ hiển thị khi người phụ trách cho phép; bản demo chưa chia sẻ số điện thoại.</p>
            </div>
          </Panel>
        </aside>
      </div>

      <Panel id="dash-market" title="Thị trường liên quan" eyebrow="Giá chào bán · dữ liệu mô phỏng" className="dash-wide" testId="dash-market">
        {chartScope.length >= 1 ? (
          <div className="dash-charts">
            <ChartFrame
              title="Phân bố Tin bán theo khoảng giá chào"
              testId="dash-chart-price"
              meta={[['Phạm vi', scopeLabel], ['Kỳ', `Tin đang chào tại ${formatDate(MARKET_DATA_AS_OF)}`], ['Đơn vị', 'Số Tin bán; giá chào, tỷ đồng'], ['Số mẫu', `${chartScope.length} Tin bán`], ['Nguồn', 'Tin bán công khai trên HNRE (HouseNow)'], ['Cập nhật', formatDateTime(latestUpdate)]]}
              note={needs && (needs.budgetMin !== null || needs.budgetMax !== null) ? `Cột màu cam nằm trong ngân sách ${summary.budget}. Bấm vào cột để mở danh sách.` : 'Thiết lập ngân sách để đánh dấu khoảng giá của bạn. Bấm vào cột để mở danh sách.'}
            >
              <BarChart unit="Tin bán" highlightLabel="trong ngân sách" rows={distribution.map((row) => ({ ...row, highlight: row.inBudget }))} onSelect={(row) => go(`tin-ban?gia=${row.id}${needs ? '&khu-vuc-nhu-cau=1' : ''}`)} />
            </ChartFrame>
            <ChartFrame
              title="Nguồn cung hiện tại theo Quận/Huyện"
              testId="dash-chart-supply"
              meta={[['Phạm vi', needs?.types.length ? summary.types : 'Mọi loại hình'], ['Kỳ', `Tin đang chào tại ${formatDate(MARKET_DATA_AS_OF)}`], ['Đơn vị', 'Số Tin bán'], ['Số mẫu', `${supply.reduce((sum, { count }) => sum + count, 0)} Tin bán`], ['Nguồn', 'Tin bán công khai trên HNRE (HouseNow)'], ['Cập nhật', formatDateTime(latestUpdate)]]}
              note="Chưa có lịch sử giá chào theo thời gian, nên HNRE chưa vẽ đường xu hướng giá trung vị."
            >
              <BarChart unit="Tin bán" rows={supply.map(({ district, count }) => ({ id: districtSlug(district), label: district, count, highlight: needs?.districts.includes(district) }))} onSelect={(row) => go(`tin-ban?quan=${encodeURIComponent(row.label)}${needs?.types.length === 1 ? `&loai=${encodeURIComponent(needs.types[0])}` : ''}`)} />
            </ChartFrame>
          </div>
        ) : (
          <EmptyState icon={ChartBar} title="Chưa đủ dữ liệu để vẽ biểu đồ" action={<button type="button" className="dash-button" onClick={() => setEditingNeeds(true)}>Mở rộng nhu cầu</button>} testId="dash-market-empty">
            Không có Tin bán đang chào trong {scopeLabel}.
          </EmptyState>
        )}
      </Panel>

      <Panel id="dash-guides" title="Báo cáo, tin tức và hướng dẫn" className="dash-wide" testId="dash-guides">
        <GuideCards featured={featured} related={related} onOpen={(guide) => go(`huong-dan/${guide.id}`)} />
      </Panel>
    </>
  )
}

function TransactionCard({ caseId, projection, onNavigate }) {
  const progress = transactionProgress(caseId, projection)
  const completed = Boolean(projection.transaction.completedAt)
  return (
    <article className="dash-transaction" data-testid={`dash-transaction-${projection.transaction.id}`}>
      <header>
        <div>
          <strong>{projection.property.label}</strong>
          <small className="landing-portal-mono">{projection.property.id} · {projection.listing?.id ?? 'PLID chưa cấp'} · {projection.transaction.id}</small>
        </div>
        <StatusPill tone={completed ? 'success' : 'warning'}>{projection.transaction.status}</StatusPill>
      </header>
      <p className="dash-progress-meta">{progress.doneCount}/{progress.steps.length} mốc đã hoàn thành</p>
      <Steps steps={progress.steps} testId={`dash-steps-${projection.transaction.id}`} />
      <dl className="dash-facts">
        <div><dt>Việc tiếp theo</dt><dd>{progress.next ? progress.next.label : completed ? 'Nhận Giấy chứng nhận tại VPĐKĐĐ' : 'Chờ cập nhật từ cơ quan xử lý'}</dd></div>
        <div><dt>Người phụ trách</dt><dd>{progress.next ? progress.next.owner : completed ? 'Người mua' : 'Môi giới phụ trách giao dịch'}</dd></div>
        <div><dt>Tài liệu được chia sẻ</dt><dd>Chưa có tài liệu được chia sẻ với tài khoản</dd></div>
      </dl>
      <button type="button" className="dash-button" onClick={() => onNavigate(`#/vai-tro/buyer/ho-so/${projection.transaction.id}`)} data-testid={`dash-open-dossier-${projection.transaction.id}`}>Mở hồ sơ giao dịch <ArrowRight aria-hidden="true" /></button>
    </article>
  )
}
