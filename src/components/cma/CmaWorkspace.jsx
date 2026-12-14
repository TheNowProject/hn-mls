import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle,
  CircleNotch,
  Copy,
  DotsThree,
  EnvelopeSimple,
  FilePdf,
  Globe,
  MagnifyingGlass,
  Minus,
  PencilSimple,
  Plus,
  Trash,
  Warning,
  X,
} from '@phosphor-icons/react'
import { BROKERAGE_NAME } from '../../demo/v5Data.js'
import {
  CMA_COVERS,
  CMA_FONTS,
  CMA_PAGE_DEFS,
  CMA_STEPS,
  CMA_THEMES,
  COMPARABLE_STATUSES,
  RANGE_METHOD,
  SORT_OPTIONS,
  availablePages,
  buildComparable,
  buildSnapshot,
  computeSuggestedRange,
  createReport,
  findExactComparables,
  finalRange,
  formatDateTime,
  formatKm,
  formatLocation,
  formatVnd,
  layoutPages,
  publishReport,
  quickSearchComparables,
  reportTitle,
  reportStatus,
  resolveSubject,
  sortComparables,
  summarizeComparables,
} from '../../demo/cma.js'
import { loadReports, nextReportId, saveReports } from '../../demo/cmaStore.js'
import { MARKET_DATA_AS_OF, buildMarketPool } from '../../demo/marketRecords.js'
import { CmaMap, CmaReportDocument, PhotoPlaceholder, PriceLabel } from './CmaReport.jsx'
import '../../styles/cma.css'

const SEARCH_DELAY_MS = 500

function cmaHash(roleId, reportId = null, stepId = null) {
  return `#/vai-tro/${roleId}/cma${reportId ? `/${reportId}` : ''}${stepId ? `/${stepId}` : ''}`
}

function cmaPublicUrl(kind, reportId, version) {
  return `${window.location.origin}${window.location.pathname}#/cma/${kind}/${reportId}/v${version}`
}

function toMillion(value) {
  return Number.isFinite(value) ? String(Math.round(value / 1_000_000)) : ''
}

function StatusPill({ tone, children }) {
  return <span className={`v5-status v5-status--${tone}`}>{children}</span>
}

function Stepper({ current, report, roleId, reachable }) {
  const currentIndex = CMA_STEPS.findIndex(({ id }) => id === current)
  return (
    <ol className="cma-stepper" aria-label="Các giai đoạn lập Báo cáo NCTT">
      {CMA_STEPS.map((step, index) => {
        const state = index === currentIndex ? 'is-current' : index < currentIndex ? 'is-done' : ''
        const label = <><span>{index < currentIndex ? <Check weight="bold" aria-hidden="true" /> : index + 1}</span>{step.label}</>
        return (
          <li key={step.id} className={state} aria-current={index === currentIndex ? 'step' : undefined}>
            {reachable(step.id) && index !== currentIndex
              ? <a href={cmaHash(roleId, report.id, step.id)}>{label}</a>
              : <span className="cma-stepper__static">{label}</span>}
          </li>
        )
      })}
    </ol>
  )
}

function Toast({ message }) {
  if (!message) return null
  return <div className={`cma-toast is-${message.tone}`} role="status">{message.tone === 'error' ? <Warning aria-hidden="true" /> : <CheckCircle aria-hidden="true" />}<span>{message.text}</span></div>
}

function SubjectFacts({ subject }) {
  return (
    <dl className="cma-subject-facts">
      <div><dt>Mã định danh BĐS</dt><dd className="cma-mono">{subject.propertyId}</dd></div>
      <div><dt>Mã rao bán</dt><dd className="cma-mono">{subject.listingId ?? 'Chưa cấp'}</dd></div>
      <div><dt>Loại hình</dt><dd>{subject.propertyType ?? 'Chưa có dữ liệu'}</dd></div>
      <div><dt>Giá chào</dt><dd>{subject.askingPrice ? formatVnd(subject.askingPrice) : 'Chưa có Tin bán'}</dd></div>
      <div><dt>Diện tích</dt><dd>{subject.area ? `${subject.area.value} m²${subject.areaSource === 'manual' ? ' · Môi giới nhập' : ''}` : 'Chưa có dữ liệu'}</dd></div>
      <div><dt>Phòng ngủ</dt><dd>{subject.bedrooms ?? 'Chưa có dữ liệu'}</dd></div>
    </dl>
  )
}

// ---------- Screen 1: recent reports ----------

function ReportThumb({ report }) {
  return (
    <div className={`cma-thumb cma-thumb--${report.design.theme}`} aria-hidden="true">
      <span>NCTT</span>
      <i /><i /><i />
    </div>
  )
}

function RecentReports({ reports, roleId, onCreate, onDuplicate, onDelete }) {
  const [menuId, setMenuId] = useState(null)
  return (
    <>
      <header className="v5-workspace-heading">
        <div><span className="v5-eyebrow">Môi giới · Báo cáo NCTT</span><h1>Báo cáo gần đây</h1><p>Báo cáo nghiên cứu thị trường cho Bất động sản đã được Người bán cấp quyền đại diện. Mỗi lần xuất bản tạo một phiên bản cố định để gửi khách hàng.</p></div>
      </header>
      <div className="cma-report-grid">
        <button type="button" className="cma-create-card" onClick={onCreate} data-testid="cma-create">
          <Plus weight="bold" aria-hidden="true" />
          <strong>Tạo báo cáo mới</strong>
          <small>Tiêu chí → Tin so sánh → Tùy chỉnh → Xuất bản</small>
        </button>
        {reports.map((report) => {
          const status = reportStatus(report)
          const latest = report.versions.at(-1)
          const views = report.versions.reduce((sum, entry) => sum + (entry.liveViews ?? 0), 0)
          const resume = report.versions.length ? 'xuat-ban' : report.resultIds.length ? 'tin-so-sanh' : 'tieu-chi'
          return (
            <article key={report.id} className="cma-report-card" data-testid={`cma-report-${report.id}`}>
              <div className="cma-report-card__body">
                <ReportThumb report={report} />
                <div>
                  <span className="cma-mono cma-report-card__id">{report.id}</span>
                  <h2>{report.title}</h2>
                  <p>{report.subjectPropertyId ? <>{report.subjectTitle} · <span className="cma-mono">{report.subjectPropertyId}</span></> : 'Chưa chọn Bất động sản'}</p>
                  <small>Nguồn: HNRE · HouseNow · dữ liệu đến {MARKET_DATA_AS_OF.split('-').reverse().join('/')}</small>
                  <div className="cma-report-card__meta">
                    <StatusPill tone={status.tone}>{status.label}</StatusPill>
                    {latest ? <span title="Đếm số lần mở bản Live trên trình duyệt này">{views} lượt mở Live (trình duyệt này)</span> : null}
                  </div>
                </div>
                <div className="cma-menu">
                  <button type="button" className="cma-icon-button" aria-label={`Tùy chọn cho ${report.title}`} aria-expanded={menuId === report.id} onClick={() => setMenuId(menuId === report.id ? null : report.id)}><DotsThree weight="bold" aria-hidden="true" /></button>
                  {menuId === report.id ? (
                    <div className="cma-menu__list" role="menu">
                      <button type="button" role="menuitem" onClick={() => { setMenuId(null); onDuplicate(report) }}><Copy aria-hidden="true" />Nhân bản thành bản nháp</button>
                      <button type="button" role="menuitem" className="is-danger" onClick={() => { setMenuId(null); onDelete(report) }}><Trash aria-hidden="true" />Xóa báo cáo</button>
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="cma-report-card__actions">
                {latest ? <>
                  <a href={`#/cma/pdf/${report.id}/v${latest.version}`} target="_blank" rel="noreferrer"><FilePdf aria-hidden="true" />Xem PDF</a>
                  <a href={`#/cma/live/${report.id}/v${latest.version}`} target="_blank" rel="noreferrer"><Globe aria-hidden="true" />Xem trực tuyến</a>
                </> : <span className="cma-muted">Chưa xuất bản</span>}
                <a href={cmaHash(roleId, report.id, resume)} className="is-strong" data-testid={`cma-edit-${report.id}`}><PencilSimple aria-hidden="true" />Chỉnh sửa</a>
              </div>
            </article>
          )
        })}
      </div>
      {!reports.length ? (
        <p className="cma-empty" data-testid="cma-empty">Chưa có Báo cáo NCTT nào. Chọn “Tạo báo cáo mới”, chọn một Tin bán đã được cấp quyền bán, tìm tin so sánh và xuất bản báo cáo đầu tiên.</p>
      ) : null}
    </>
  )
}

// ---------- Screen 2: criteria ----------

function NumberField({ label, value, onChange, suffix, min = 0, step = 1, testId }) {
  return (
    <label className="cma-field cma-field--inline">
      <span>{label}</span>
      <span className="cma-field__control">
        <input type="number" inputMode="decimal" min={min} step={step} value={value} onChange={(event) => onChange(event.target.value)} data-testid={testId} />
        {suffix ? <em>{suffix}</em> : null}
      </span>
    </label>
  )
}

function SubjectPicker({ options, selectedId, onSelect }) {
  return (
    <section className="v5-panel cma-picker" data-testid="cma-subject-picker">
      <header><div><h2>Chọn Tin bán cần lập báo cáo</h2><p>Danh sách Bất động sản mà Người bán đã xác nhận quyền đại diện bán cho Môi giới.</p></div><span className="cma-muted">{options.length} Bất động sản</span></header>
      {options.length ? (
        <div className="cma-picker__grid" role="radiogroup" aria-label="Bất động sản đã được cấp quyền bán">
          {options.map(({ subject, representation }) => (
            <label key={subject.propertyId} className={`cma-picker__option${subject.propertyId === selectedId ? ' is-selected' : ''}`} data-testid={`cma-pick-${subject.propertyId}`}>
              <input type="radio" name="cma-subject" checked={subject.propertyId === selectedId} onChange={() => onSelect(subject)} />
              <PhotoPlaceholder compact />
              <span className="cma-picker__body">
                <strong>{subject.title}</strong>
                <small>{formatLocation(subject.location)}</small>
                <span className="cma-mono">{subject.propertyId} · {subject.listingId ?? 'Mã rao bán: Chưa cấp'}</span>
                <span className="cma-picker__facts">{subject.propertyType}{subject.area?.value ? ` · ${subject.area.value} m²` : ''}{subject.askingPrice ? ` · ${formatVnd(subject.askingPrice)}` : ''}</span>
                <StatusPill tone="success">Đã xác nhận đại diện · {representation.scope ?? 'Đại diện bán'}{representation.expiresOn ? ` · đến ${representation.expiresOn.split('-').reverse().join('/')}` : ''}</StatusPill>
              </span>
            </label>
          ))}
        </div>
      ) : (
        <div className="cma-empty cma-picker__empty" data-testid="cma-subject-empty">
          <MagnifyingGlass aria-hidden="true" />
          <div>
            <strong>Chưa có Tin bán nào được cấp quyền bán</strong>
            <p>Báo cáo NCTT chỉ lập cho Bất động sản mà Người bán đã xác nhận quyền đại diện cho bạn. Đăng ký quyền bán trong Tin bán, chờ Người bán xác nhận rồi quay lại tạo báo cáo.</p>
          </div>
          <a className="cma-secondary" href="#/tin-ban" data-testid="cma-subject-empty-find">Tìm Bất động sản để đăng ký</a>
        </div>
      )}
    </section>
  )
}

function CriteriaStep({ report, subject, pool, update, onSearched }) {
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [moreOpen, setMoreOpen] = useState(false)
  const criteria = report.criteria
  const setCriteria = (patch) => update({ criteria: { ...criteria, ...patch } })

  function runSearch(acceptPartial = false) {
    setBusy(true)
    setFeedback(null)
    window.setTimeout(() => {
      setBusy(false)
      if (criteria.mode === 'exact') {
        const result = findExactComparables(criteria.listingIdsText, pool, subject)
        if (result.error || (result.issues.length && !acceptPartial)) {
          setFeedback({ error: result.error, issues: result.issues, validCount: result.ids.length })
          return
        }
        onSearched(result.ids, { mode: 'exact', matched: result.ids.length, notice: result.issues.length ? `Đã bỏ qua ${result.issues.length} mã không dùng được.` : null })
        return
      }
      const result = quickSearchComparables(criteria, pool, subject)
      if (result.error) { setFeedback({ error: result.error, issues: [] }); return }
      onSearched(result.ids, { mode: 'quick', matched: result.matched, notice: result.notice })
    }, SEARCH_DELAY_MS)
  }

  if (!subject) return null
  const noArea = !subject.area || subject.areaSource === 'manual'

  return (
    <>
      <section className="v5-panel cma-subject-panel" data-testid="cma-subject">
        <PhotoPlaceholder label="Chưa có ảnh" />
        <div className="cma-subject-panel__summary">
          <span className="v5-eyebrow">Tin bán đã chọn</span>
          <h2>{subject.title}</h2>
          <p>{formatLocation(subject.location)}</p>
          <SubjectFacts subject={subject} />
          <small>Đọc từ hồ sơ Bất động sản {subject.propertyId}{subject.listingId ? ` và Tin bán ${subject.listingId}` : '; chưa có Tin bán nên giá chào và diện tích chưa có trong hồ sơ'}.</small>
          {noArea ? (
            <label className="cma-field cma-field--inline cma-manual-area">
              <span>Diện tích dùng để phân tích (Môi giới nhập)</span>
              <span className="cma-field__control"><input type="number" min="1" value={report.manualArea} onChange={(event) => update({ manualArea: event.target.value })} data-testid="cma-manual-area" /><em>m²</em></span>
            </label>
          ) : null}
        </div>
        <div className="cma-subject-panel__fields">
          <label className="cma-field"><span>Báo cáo dành cho</span><input value={report.reportFor} onChange={(event) => update({ reportFor: event.target.value })} placeholder="Tên khách hàng" data-testid="cma-report-for" /></label>
          <label className="cma-field"><span>Tên báo cáo</span><input value={report.title} onChange={(event) => update({ title: event.target.value })} data-testid="cma-title" /></label>
        </div>
      </section>

      <section className="v5-panel cma-method">
        <header><div><h2>Nguồn tin đăng so sánh</h2><p>Môi giới chủ động chọn; mọi tin đều được rà soát ở bước sau.</p></div></header>
        <div className="cma-method__grid" role="radiogroup" aria-label="Nguồn tin đăng so sánh">
          <div className={`cma-method__option${criteria.mode === 'exact' ? ' is-selected' : ''}`}>
            <label className="cma-radio">
              <input type="radio" name="cma-mode" checked={criteria.mode === 'exact'} onChange={() => setCriteria({ mode: 'exact' })} data-testid="cma-mode-exact" />
              <span><strong>Chọn Tin bán cụ thể</strong><small>Theo Mã rao bán</small></span>
            </label>
            <label className="cma-field">
              <span>Danh sách Mã rao bán</span>
              <textarea rows={4} value={criteria.listingIdsText} onFocus={() => criteria.mode !== 'exact' && setCriteria({ mode: 'exact' })} onChange={(event) => setCriteria({ mode: 'exact', listingIdsText: event.target.value })} placeholder="PLID-HN-00182, PLID-HN-00178" data-testid="cma-plid-input" />
            </label>
            <small>Ngăn cách bằng dấu phẩy, khoảng trắng hoặc xuống dòng.</small>
          </div>
          <div className={`cma-method__option${criteria.mode === 'quick' ? ' is-selected' : ''}`}>
            <label className="cma-radio">
              <input type="radio" name="cma-mode" checked={criteria.mode === 'quick'} onChange={() => setCriteria({ mode: 'quick' })} data-testid="cma-mode-quick" />
              <span><strong>Tìm nhanh theo vị trí</strong><small>Tự động lấy tin gần Bất động sản chủ thể</small></span>
            </label>
            <fieldset className="cma-quick" disabled={criteria.mode !== 'quick'}>
              <NumberField label="Lấy tối đa" value={criteria.desiredCount} onChange={(value) => setCriteria({ desiredCount: value })} suffix="tin" min={1} testId="cma-desired" />
              <NumberField label="Trong bán kính" value={criteria.radiusKm} onChange={(value) => setCriteria({ radiusKm: value })} suffix="km" min={0.5} step={0.5} testId="cma-radius" />
              <NumberField label="Tin đã kết thúc trong" value={criteria.lookbackMonths} onChange={(value) => setCriteria({ lookbackMonths: value })} suffix="tháng" min={1} testId="cma-lookback" />
              <button type="button" className="cma-text-button" aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)} data-testid="cma-more-criteria">{moreOpen ? <Minus aria-hidden="true" /> : <Plus aria-hidden="true" />}Thêm tiêu chí</button>
              {moreOpen ? (
                <div className="cma-more">
                  <label className="cma-field"><span>Loại hình</span>
                    <select value={criteria.propertyType} onChange={(event) => setCriteria({ propertyType: event.target.value })} data-testid="cma-type">
                      <option value="same">Cùng loại hình chủ thể ({subject.propertyType})</option>
                      <option value="Nhà ở riêng lẻ">Nhà ở riêng lẻ</option>
                      <option value="Căn hộ chung cư">Căn hộ chung cư</option>
                      <option value="all">Mọi loại hình</option>
                    </select>
                  </label>
                  <NumberField label="Diện tích từ" value={criteria.minArea} onChange={(value) => setCriteria({ minArea: value })} suffix="m²" />
                  <NumberField label="đến" value={criteria.maxArea} onChange={(value) => setCriteria({ maxArea: value })} suffix="m²" />
                  <NumberField label="Giá từ" value={criteria.minPrice} onChange={(value) => setCriteria({ minPrice: value })} suffix="tỷ ₫" step={0.1} />
                  <NumberField label="đến" value={criteria.maxPrice} onChange={(value) => setCriteria({ maxPrice: value })} suffix="tỷ ₫" step={0.1} />
                  <NumberField label="Phòng ngủ tối thiểu" value={criteria.minBedrooms} onChange={(value) => setCriteria({ minBedrooms: value })} />
                  <fieldset className="cma-status-filter"><legend>Trạng thái</legend>
                    {COMPARABLE_STATUSES.map((status) => (
                      <label key={status}><input type="checkbox" checked={criteria.statuses.includes(status)} onChange={(event) => setCriteria({ statuses: event.target.checked ? [...criteria.statuses, status] : criteria.statuses.filter((item) => item !== status) })} />{status}</label>
                    ))}
                  </fieldset>
                </div>
              ) : null}
            </fieldset>
            <small>Giá trị mặc định có thể điều chỉnh. Khoảng cách tính giữa trung tâm phường.</small>
          </div>
        </div>
        {feedback ? (
          <div className="cma-alert is-error" role="alert" data-testid="cma-search-error">
            <Warning aria-hidden="true" />
            <div>
              {feedback.error ? <strong>{feedback.error}</strong> : <strong>Một số mã không dùng được.</strong>}
              {feedback.issues.length ? <ul>{feedback.issues.map((issue) => <li key={`${issue.id}-${issue.reason}`}><span className="cma-mono">{issue.id}</span>: {issue.reason}</li>)}</ul> : null}
              {!feedback.error && feedback.validCount ? <button type="button" className="cma-secondary" onClick={() => runSearch(true)}>Tiếp tục với {feedback.validCount} Tin bán hợp lệ</button> : null}
            </div>
          </div>
        ) : null}
        <div className="cma-actions">
          <button type="button" className="cma-primary" onClick={() => runSearch(false)} disabled={busy} data-testid="cma-search">
            {busy ? <CircleNotch className="cma-spin" aria-hidden="true" /> : <MagnifyingGlass weight="bold" aria-hidden="true" />}
            {busy ? 'Đang tìm…' : 'Tìm tin so sánh'}
          </button>
        </div>
      </section>
    </>
  )
}

// ---------- Screen 3: review ----------

function AdjustmentEditor({ comp, onSaveNote, onSaveAdjustments }) {
  const [note, setNote] = useState(comp.note)
  const [draft, setDraft] = useState({ id: null, direction: 'up', amount: '', reason: '' })
  const [error, setError] = useState('')

  function saveDraft() {
    const amount = Number(draft.amount)
    if (!(amount > 0)) { setError('Nhập số tiền điều chỉnh lớn hơn 0.'); return }
    if (!draft.reason.trim()) { setError('Ghi lý do điều chỉnh.'); return }
    const item = { id: draft.id ?? `ADJ-${Date.now().toString(36)}`, amount: (draft.direction === 'up' ? 1 : -1) * amount * 1_000_000, reason: draft.reason.trim() }
    const next = draft.id ? comp.adjustments.map((entry) => (entry.id === draft.id ? item : entry)) : [...comp.adjustments, item]
    onSaveAdjustments(next)
    setDraft({ id: null, direction: 'up', amount: '', reason: '' })
    setError('')
  }

  return (
    <div className="cma-adjust" data-testid={`cma-adjust-${comp.id}`}>
      <label className="cma-field"><span>Ghi chú cho tin này</span>
        <textarea rows={2} value={note} onChange={(event) => setNote(event.target.value)} onBlur={() => onSaveNote(note)} placeholder="Ví dụ: hẻm rộng hơn, nhà mới sửa" data-testid="cma-note" />
      </label>
      <table className="cma-adjust__table">
        <tbody>
          <tr><td>{comp.price.label} (gốc, không đổi)</td><td className="is-num">{formatVnd(comp.price.value)}</td><td /></tr>
          {comp.adjustments.map((item) => (
            <tr key={item.id}>
              <td>{item.amount >= 0 ? 'Tăng' : 'Giảm'}: {item.reason}</td>
              <td className="is-num">{item.amount >= 0 ? '+' : '−'}{formatVnd(Math.abs(item.amount))}</td>
              <td className="cma-adjust__row-actions">
                <button type="button" className="cma-icon-button" aria-label={`Sửa điều chỉnh ${item.reason}`} onClick={() => setDraft({ id: item.id, direction: item.amount >= 0 ? 'up' : 'down', amount: String(Math.abs(item.amount) / 1_000_000), reason: item.reason })}><PencilSimple aria-hidden="true" /></button>
                <button type="button" className="cma-icon-button" aria-label={`Xóa điều chỉnh ${item.reason}`} onClick={() => onSaveAdjustments(comp.adjustments.filter(({ id }) => id !== item.id))}><Trash aria-hidden="true" /></button>
              </td>
            </tr>
          ))}
          <tr className="is-total"><td>Giá sau điều chỉnh (chỉ trong báo cáo)</td><td className="is-num">{formatVnd(comp.adjustedPrice)}</td><td /></tr>
        </tbody>
      </table>
      <div className="cma-adjust__form">
        <select value={draft.direction} onChange={(event) => setDraft({ ...draft, direction: event.target.value })} aria-label="Chiều điều chỉnh" data-testid="cma-adj-direction"><option value="up">Tăng</option><option value="down">Giảm</option></select>
        <span className="cma-field__control"><input type="number" min="0" step="10" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} aria-label="Số tiền điều chỉnh (triệu ₫)" placeholder="Số tiền" data-testid="cma-adj-amount" /><em>triệu ₫</em></span>
        <input value={draft.reason} onChange={(event) => setDraft({ ...draft, reason: event.target.value })} aria-label="Lý do điều chỉnh" placeholder="Lý do, ví dụ: mặt tiền hẹp hơn" data-testid="cma-adj-reason" />
        <button type="button" className="cma-secondary" onClick={saveDraft} data-testid="cma-adj-save">{draft.id ? <><Check aria-hidden="true" />Lưu sửa</> : <><Plus aria-hidden="true" />Thêm điều chỉnh</>}</button>
        {draft.id ? <button type="button" className="cma-text-button" onClick={() => { setDraft({ id: null, direction: 'up', amount: '', reason: '' }); setError('') }}>Hủy</button> : null}
      </div>
      {error ? <p className="cma-inline-error" role="alert">{error}</p> : null}
    </div>
  )
}

function ComparableCard({ comp, number, active, expanded, onFocus, onToggleInclude, onToggleExpand, onSaveNote, onSaveAdjustments }) {
  const cardRef = useRef(null)
  useEffect(() => {
    if (active) cardRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [active])
  return (
    <article ref={cardRef} className={`cma-comp${comp.included ? '' : ' is-excluded'}${active ? ' is-active' : ''}`} data-testid={`cma-comp-${comp.id}`} onClick={onFocus}>
      <span className="cma-num cma-comp__num">{number}</span>
      <PhotoPlaceholder compact />
      <div className="cma-comp__copy">
        <h3>{comp.title}</h3>
        <p>{formatLocation(comp.location)} · {formatKm(comp.distanceKm)}</p>
        <p className="cma-ids"><span>Mã định danh BĐS <b>{comp.propertyId}</b></span><span>Mã rao bán <b>{comp.id}</b></span></p>
        <p>{comp.propertyType} · {comp.area ? `${comp.area.value} m²` : 'Chưa có diện tích'} · {comp.bedrooms ? `${comp.bedrooms} PN` : 'Chưa có số phòng'}</p>
        <small>Nguồn: {comp.source}</small>
      </div>
      <div className="cma-comp__price">
        <PriceLabel price={comp.price} />
        <strong>{formatVnd(comp.price.value)}</strong>
        {comp.transactionResult ? <small>Giá chào cuối {formatVnd(comp.askingPrice)}</small> : null}
        <StatusPill tone={comp.status === 'Đã giao dịch' ? 'success' : comp.status === 'Đang bán' ? 'active' : 'warning'}>{comp.status}</StatusPill>
      </div>
      <div className="cma-comp__adjusted">
        <span>{comp.adjustments.length ? `Điều chỉnh ${comp.adjustmentTotal >= 0 ? '+' : '−'}${formatVnd(Math.abs(comp.adjustmentTotal))}` : 'Chưa điều chỉnh'}</span>
        <strong data-testid={`cma-adjusted-${comp.id}`}>{formatVnd(comp.adjustedPrice)}</strong>
        <small>{comp.included ? 'Đang đưa vào báo cáo' : 'Đã loại khỏi báo cáo'}</small>
      </div>
      <div className="cma-comp__tools">
        <button type="button" className="cma-secondary" aria-expanded={expanded} onClick={(event) => { event.stopPropagation(); onToggleExpand() }} data-testid={`cma-notes-${comp.id}`}>Ghi chú &amp; điều chỉnh{comp.note || comp.adjustments.length ? ` (${comp.adjustments.length}${comp.note ? '+ghi chú' : ''})` : ''}</button>
        <button type="button" className={comp.included ? 'cma-secondary is-danger' : 'cma-secondary is-positive'} onClick={(event) => { event.stopPropagation(); onToggleInclude() }} data-testid={`cma-toggle-${comp.id}`}>
          {comp.included ? <><X aria-hidden="true" />Loại khỏi báo cáo</> : <><Plus aria-hidden="true" />Đưa vào</>}
        </button>
      </div>
      {expanded ? <div className="cma-comp__editor" onClick={(event) => event.stopPropagation()}><AdjustmentEditor comp={comp} onSaveNote={onSaveNote} onSaveAdjustments={onSaveAdjustments} /></div> : null}
    </article>
  )
}

function RangeCard({ report, computed, subject, update }) {
  const custom = report.range.mode === 'custom'
  const [low, setLow] = useState(toMillion(report.range.low ?? computed.low))
  const [high, setHigh] = useState(toMillion(report.range.high ?? computed.high))
  const final = finalRange(report, computed)
  const invalid = custom && !(Number(low) > 0 && Number(high) >= Number(low))

  function setMode(mode) {
    if (mode === 'custom') {
      setLow(toMillion(report.range.low ?? computed.low))
      setHigh(toMillion(report.range.high ?? computed.high))
      update({ range: { ...report.range, mode, low: report.range.low ?? computed.low, high: report.range.high ?? computed.high, confirmedAt: null } })
    } else {
      update({ range: { ...report.range, mode, confirmedAt: null } })
    }
  }
  function commit(nextLow, nextHigh) {
    update({ range: { ...report.range, low: Number(nextLow) * 1_000_000 || null, high: Number(nextHigh) * 1_000_000 || null, confirmedAt: null } })
  }

  return (
    <section className="cma-range" data-testid="cma-range">
      <span className="v5-eyebrow">Khoảng giá chào đề xuất · tham khảo</span>
      <strong data-testid="cma-range-value">{final.low ? `${formatVnd(final.low)} – ${formatVnd(final.high)}` : 'Chưa đủ dữ liệu'}</strong>
      {computed.low ? <p>Tính từ {computed.basisCount} tin cùng loại hình · {formatVnd(computed.lowUnit)} – {formatVnd(computed.highUnit)}/m² × {subject.area.value} m²</p> : <p>{computed.reason}</p>}
      <details><summary>Cách tính</summary><p>{RANGE_METHOD}</p></details>
      <div className="cma-range__mode" role="radiogroup" aria-label="Nguồn khoảng giá">
        <label><input type="radio" checked={!custom} onChange={() => setMode('computed')} />Dùng khoảng tính toán</label>
        <label><input type="radio" checked={custom} onChange={() => setMode('custom')} data-testid="cma-range-custom" />Môi giới điều chỉnh</label>
      </div>
      {custom ? (
        <div className="cma-range__inputs">
          <span className="cma-field__control"><input type="number" value={low} onChange={(event) => { setLow(event.target.value); commit(event.target.value, high) }} aria-label="Giá thấp (triệu ₫)" data-testid="cma-range-low" /><em>triệu ₫</em></span>
          <span>–</span>
          <span className="cma-field__control"><input type="number" value={high} onChange={(event) => { setHigh(event.target.value); commit(low, event.target.value) }} aria-label="Giá cao (triệu ₫)" data-testid="cma-range-high" /><em>triệu ₫</em></span>
        </div>
      ) : null}
      {invalid ? <p className="cma-inline-error" role="alert">Giá thấp phải lớn hơn 0 và không vượt giá cao.</p> : null}
      <label className="cma-field"><span>Nhận xét của Môi giới</span><textarea rows={2} value={report.range.comment} onChange={(event) => update({ range: { ...report.range, comment: event.target.value } })} data-testid="cma-range-comment" /></label>
      <button type="button" className="cma-secondary" disabled={!final.low || invalid} onClick={() => update({ range: { ...report.range, confirmedAt: new Date().toISOString() } })} data-testid="cma-range-confirm">
        <Check aria-hidden="true" />{report.range.confirmedAt ? `Đã xác nhận ${formatDateTime(report.range.confirmedAt)}` : 'Xác nhận khoảng giá'}
      </button>
    </section>
  )
}

function SummaryPanel({ summary, subject }) {
  const { found, selected } = summary
  return (
    <aside className="v5-panel cma-summary" data-testid="cma-summary">
      <header><div><h2>Thống kê</h2></div></header>
      <section>
        <h3>Toàn bộ kết quả tìm thấy</h3>
        <p className="cma-summary__counts"><span><b data-testid="cma-count-found">{found.total}</b> tìm thấy</span><span><b data-testid="cma-count-selected">{selected.total}</b> được chọn</span><span><b>{selected.excluded}</b> bị loại</span></p>
        <ul className="cma-summary__status">
          {Object.entries(found.statusCounts).map(([status, count]) => <li key={status}><i className={`cma-dot is-${COMPARABLE_STATUSES.indexOf(status)}`} />{status}<b>{count}</b></li>)}
        </ul>
      </section>
      <section>
        <h3>Tin được chọn · giá sau điều chỉnh</h3>
        <dl className="cma-summary__prices">
          <div><dt>Thấp nhất</dt><dd>{formatVnd(selected.prices.low)}</dd></div>
          <div><dt>Trung vị</dt><dd data-testid="cma-median">{formatVnd(selected.prices.median)}</dd></div>
          <div><dt>Trung bình</dt><dd>{formatVnd(selected.prices.average)}</dd></div>
          <div><dt>Cao nhất</dt><dd>{formatVnd(selected.prices.high)}</dd></div>
        </dl>
        <small>{selected.transactionCount} giá giao dịch · {selected.askingCount} giá chào{selected.missingPriceCount ? ` · ${selected.missingPriceCount} chưa có giá` : ''}</small>
      </section>
      <section>
        <h3>Đơn giá/m² · tin được chọn cùng loại hình</h3>
        <dl className="cma-summary__prices">
          <div><dt>Trung vị</dt><dd>{formatVnd(selected.unitPrices.median)}</dd></div>
          <div><dt>Trung bình</dt><dd>{formatVnd(selected.unitPrices.average)}</dd></div>
        </dl>
        <small>{selected.unitPrices.count} tin {subject.propertyType}{selected.unitPriceExcluded ? ` · ${selected.unitPriceExcluded} tin khác loại hình/thiếu diện tích không tính` : ''}</small>
      </section>
      <section>
        <h3>Điều chỉnh · tin được chọn</h3>
        <p data-testid="cma-adjust-count">{selected.adjustedComparables} tin đã điều chỉnh · {selected.adjustmentLines} khoản</p>
      </section>
    </aside>
  )
}

function ReviewStep({ report, subject, comps, update, onContinue }) {
  const [activeId, setActiveId] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const summary = summarizeComparables(comps, subject)
  const computed = computeSuggestedRange(comps, subject)
  const sorted = sortComparables(comps, report.sort)
  const numbers = new Map(comps.map((comp, index) => [comp.id, index + 1]))
  const setIncluded = (ids, value) => update({ included: { ...report.included, ...Object.fromEntries(ids.map((id) => [id, value])) } })
  const customInvalid = report.range.mode === 'custom' && !(report.range.low > 0 && report.range.high >= report.range.low)
  const blocked = summary.selected.total === 0

  return (
    <>
      {report.searchSummary?.notice ? <div className="cma-alert is-info" role="status"><Warning aria-hidden="true" /><div>{report.searchSummary.notice}</div></div> : null}
      <section className="v5-panel cma-map-card">
        <CmaMap subject={subject} comps={comps} activeId={activeId} onSelect={(id) => setActiveId(id)} />
        <div className="cma-map-card__side">
          <div>
            <span className="v5-eyebrow">Bất động sản được so sánh</span>
            <strong>{subject.title}</strong>
            <SubjectFacts subject={subject} />
          </div>
          <RangeCard key={`${computed.low}-${computed.high}-${report.range.mode}`} report={report} computed={computed} subject={subject} update={update} />
        </div>
      </section>

      <div className="cma-review-layout">
        <section className="v5-panel cma-comps">
          <header>
            <div><h2>Tin so sánh</h2><p>{comps.length} kết quả · chọn thẻ hoặc điểm trên bản đồ để đối chiếu.</p></div>
            <div className="cma-comps__toolbar">
              <label className="cma-sort"><span>Sắp xếp</span>
                <select value={report.sort} onChange={(event) => update({ sort: event.target.value })} data-testid="cma-sort">
                  {SORT_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
              </label>
              <button type="button" className="cma-secondary" onClick={() => setIncluded(comps.map(({ id }) => id), true)} data-testid="cma-include-all"><Check aria-hidden="true" />Đưa tất cả vào</button>
              <button type="button" className="cma-secondary" onClick={() => setIncluded(comps.map(({ id }) => id), false)} data-testid="cma-exclude-all"><X aria-hidden="true" />Loại tất cả</button>
            </div>
          </header>
          <div className="cma-comps__list">
            {sorted.map((comp) => (
              <ComparableCard
                key={comp.id}
                comp={comp}
                number={numbers.get(comp.id)}
                active={comp.id === activeId}
                expanded={comp.id === expandedId}
                onFocus={() => setActiveId(comp.id)}
                onToggleInclude={() => setIncluded([comp.id], !comp.included)}
                onToggleExpand={() => setExpandedId(expandedId === comp.id ? null : comp.id)}
                onSaveNote={(note) => update({ notes: { ...report.notes, [comp.id]: note } })}
                onSaveAdjustments={(items) => update({ adjustments: { ...report.adjustments, [comp.id]: items } })}
              />
            ))}
          </div>
        </section>
        <SummaryPanel summary={summary} subject={subject} />
      </div>

      <div className="cma-footer-actions">
        {blocked ? <p className="cma-inline-error" role="alert" data-testid="cma-empty-selection">Chưa có tin nào được đưa vào báo cáo. Chọn “Đưa vào” trên ít nhất một tin hoặc quay lại Tiêu chí để tìm lại.</p> : null}
        {customInvalid ? <p className="cma-inline-error" role="alert">Sửa khoảng giá Môi giới nhập trước khi tiếp tục.</p> : null}
        <button type="button" className="cma-primary" disabled={blocked || customInvalid} onClick={onContinue} data-testid="cma-continue-customize">Tiếp tục tùy chỉnh<ArrowRight weight="bold" aria-hidden="true" /></button>
      </div>
    </>
  )
}

// ---------- Screen 4: customize ----------

function PreviewPager({ snapshot, index, setIndex, testId }) {
  const total = layoutPages(snapshot).length
  const safe = Math.min(index, Math.max(total - 1, 0))
  return (
    <div className="cma-preview" data-testid={testId}>
      <div className="cma-preview__paper">{total ? <CmaReportDocument snapshot={snapshot} pageIndex={safe} /> : <p className="cma-empty">Báo cáo chưa có trang nào.</p>}</div>
      <div className="cma-preview__nav">
        <button type="button" className="cma-icon-button" onClick={() => setIndex(Math.max(safe - 1, 0))} disabled={safe === 0} aria-label="Trang trước"><ArrowLeft aria-hidden="true" /></button>
        <span className="cma-mono" data-testid={`${testId}-index`}>{total ? safe + 1 : 0} / {total}</span>
        <button type="button" className="cma-icon-button" onClick={() => setIndex(Math.min(safe + 1, total - 1))} disabled={safe >= total - 1} aria-label="Trang sau"><ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  )
}

function CustomizeStep({ report, snapshot, update, onPublish, publishing }) {
  const [previewIndex, setPreviewIndex] = useState(0)
  const [editingIndex, setEditingIndex] = useState(null)
  const sheets = layoutPages(snapshot)
  const previewedPage = sheets[Math.min(previewIndex, sheets.length - 1)]?.logicalIndex
  // Report pages are logical; a long one can span several preview sheets.
  const showPage = (logical) => setPreviewIndex(Math.max(0, sheets.findIndex(({ logicalIndex }) => logicalIndex === logical)))
  const library = availablePages(report.pages)
  const libraryCount = library.reduce((sum, group) => sum + group.keys.length, 0)
  const setPages = (pages) => update({ pages })
  const move = (index, delta) => {
    const pages = [...report.pages]
    const target = index + delta
    if (target < 0 || target >= pages.length) return
    ;[pages[index], pages[target]] = [pages[target], pages[index]]
    setPages(pages)
    setPreviewIndex(0)
  }

  return (
    <>
      <section className="v5-panel cma-design" data-testid="cma-design">
        <header><div><h2>Thiết lập giao diện</h2><p>Áp dụng cho bản xem trước, PDF và Live.</p></div></header>
        <div className="cma-design__row">
          <div className="cma-theme-list" role="radiogroup" aria-label="Giao diện báo cáo">
            {CMA_THEMES.map((theme) => (
              <label key={theme.id} className={`cma-theme${report.design.theme === theme.id ? ' is-selected' : ''}`}>
                <input type="radio" name="cma-theme" checked={report.design.theme === theme.id} onChange={() => update({ design: { ...report.design, theme: theme.id } })} data-testid={`cma-theme-${theme.id}`} />
                <span className={`cma-theme__swatch cma-theme__swatch--${theme.id}`} aria-hidden="true" />
                <span><strong>{theme.label}</strong><small>{theme.hint}</small></span>
              </label>
            ))}
          </div>
          <label className="cma-field"><span>Ảnh bìa</span>
            <select value={report.design.cover} onChange={(event) => update({ design: { ...report.design, cover: event.target.value } })} data-testid="cma-cover">{CMA_COVERS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
          </label>
          <label className="cma-field"><span>Font tiêu đề</span>
            <select value={report.design.font} onChange={(event) => update({ design: { ...report.design, font: event.target.value } })} data-testid="cma-font">{CMA_FONTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
          </label>
        </div>
      </section>

      <div className="cma-customize-layout">
        <aside className="v5-panel cma-library" data-testid="cma-library">
          <header><div><span className="v5-eyebrow">Thư viện trang</span><h2>Thêm trang</h2></div><span data-testid="cma-library-count">{libraryCount} trang có thể thêm</span></header>
          {library.map((group) => (
            <section key={group.id}>
              <h3>{group.label}</h3>
              {group.keys.length ? group.keys.map((key) => (
                <div key={key} className="cma-library__item">
                  <span>{CMA_PAGE_DEFS[key].title}</span>
                  <button type="button" className="cma-icon-button" aria-label={`Thêm trang ${CMA_PAGE_DEFS[key].title}`} onClick={() => { setPages([...report.pages, { key, content: null }]); setPreviewIndex(sheets.length) }} data-testid={`cma-add-${key}`}><Plus weight="bold" aria-hidden="true" /></button>
                </div>
              )) : <p className="cma-muted">Đã thêm hết.</p>}
            </section>
          ))}
        </aside>

        <section className="v5-panel cma-selected" data-testid="cma-selected">
          <header><div><span className="v5-eyebrow">Báo cáo</span><h2>Trang đã chọn</h2></div><span data-testid="cma-page-count">{report.pages.length} trang</span></header>
          <ol>
            {report.pages.map((page, index) => {
              const def = CMA_PAGE_DEFS[page.key]
              return (
                <li key={page.key} className={index === previewedPage ? 'is-previewed' : ''} data-testid={`cma-page-${page.key}`}>
                  <button type="button" className="cma-selected__title" onClick={() => showPage(index)}><span className="cma-num">{index + 1}</span>{def.title}</button>
                  <span className="cma-selected__tools">
                    <button type="button" className="cma-icon-button" aria-label={`Đưa ${def.title} lên`} onClick={() => move(index, -1)} disabled={index === 0} data-testid={`cma-up-${page.key}`}><ArrowUp aria-hidden="true" /></button>
                    <button type="button" className="cma-icon-button" aria-label={`Đưa ${def.title} xuống`} onClick={() => move(index, 1)} disabled={index === report.pages.length - 1}><ArrowDown aria-hidden="true" /></button>
                    {def.editable ? <button type="button" className="cma-icon-button" aria-label={`Sửa nội dung ${def.title}`} aria-expanded={editingIndex === index} onClick={() => { setEditingIndex(editingIndex === index ? null : index); showPage(index) }} data-testid={`cma-edit-page-${page.key}`}><PencilSimple aria-hidden="true" /></button> : null}
                    <button type="button" className="cma-icon-button is-danger" aria-label={`Bỏ trang ${def.title}`} onClick={() => { setPages(report.pages.filter((_, i) => i !== index)); setEditingIndex(null); setPreviewIndex(0) }} data-testid={`cma-remove-${page.key}`}><Minus weight="bold" aria-hidden="true" /></button>
                  </span>
                  {editingIndex === index ? (
                    <label className="cma-field cma-selected__editor"><span>Nội dung trang</span>
                      <textarea rows={page.key === 'cover' ? 1 : 6} value={page.content ?? def.defaultContent} onChange={(event) => setPages(report.pages.map((item, i) => (i === index ? { ...item, content: event.target.value } : item)))} data-testid="cma-page-content" />
                    </label>
                  ) : null}
                </li>
              )
            })}
          </ol>
        </section>

        <section className="cma-preview-panel" aria-label="Xem trước báo cáo">
          <PreviewPager snapshot={snapshot} index={previewIndex} setIndex={setPreviewIndex} testId="cma-customize-preview" />
        </section>
      </div>

      <div className="cma-footer-actions">
        {!report.pages.length ? <p className="cma-inline-error" role="alert">Thêm ít nhất một trang trước khi xuất bản.</p> : null}
        <button type="button" className="cma-primary" onClick={onPublish} disabled={!report.pages.length || publishing} data-testid="cma-publish">
          {publishing ? <CircleNotch className="cma-spin" aria-hidden="true" /> : null}{report.versions.length ? `Xuất bản Báo cáo NCTT (v${report.versions.length + 1})` : 'Xuất bản Báo cáo NCTT'}<ArrowRight weight="bold" aria-hidden="true" />
        </button>
      </div>
    </>
  )
}

// ---------- Screen 5: publish ----------

function EmailComposer({ report, version, onClose }) {
  const live = cmaPublicUrl('live', report.id, version.version)
  const pdf = cmaPublicUrl('pdf', report.id, version.version)
  const [to, setTo] = useState('')
  const [subject, setSubject] = useState(`${report.title} (v${version.version})`)
  const [body, setBody] = useState(`Kính gửi ${report.reportFor || 'Quý khách'},\n\nGửi Quý khách Báo cáo nghiên cứu thị trường (NCTT) cho ${version.snapshot.subject.title}.\n\nXem trực tuyến: ${live}\nBản PDF: ${pdf}\n\nBáo cáo là kết quả phân tích tham khảo, không phải chứng thư thẩm định giá.\n\n${version.snapshot.agent.name} · ${version.snapshot.agent.organization}`)
  const [opened, setOpened] = useState(false)
  const validTo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())
  return (
    <div className="cma-dialog-backdrop" role="presentation">
      <div className="cma-dialog" role="dialog" aria-modal="true" aria-labelledby="cma-email-title" data-testid="cma-email-dialog">
        <header><h2 id="cma-email-title">Gửi báo cáo qua email</h2><button type="button" className="cma-icon-button" onClick={onClose} aria-label="Đóng"><X aria-hidden="true" /></button></header>
        <p className="cma-alert is-info"><Warning aria-hidden="true" /><span>Nút bên dưới mở ứng dụng email trên máy với nội dung đã soạn; HNRE không xác nhận email đã được gửi.</span></p>
        <label className="cma-field"><span>Người nhận</span><input type="email" value={to} onChange={(event) => setTo(event.target.value)} placeholder="email@khachhang.vn" data-testid="cma-email-to" /></label>
        <label className="cma-field"><span>Tiêu đề</span><input value={subject} onChange={(event) => setSubject(event.target.value)} /></label>
        <label className="cma-field"><span>Nội dung</span><textarea rows={9} value={body} onChange={(event) => setBody(event.target.value)} /></label>
        {opened ? <p className="cma-muted" role="status" data-testid="cma-email-opened">Đã mở ứng dụng email. Hãy kiểm tra và bấm gửi trong ứng dụng đó.</p> : null}
        <footer>
          <button type="button" className="cma-secondary" onClick={onClose}>Đóng</button>
          <a
            className={`cma-primary${validTo ? '' : ' is-disabled'}`}
            aria-disabled={!validTo}
            href={validTo ? `mailto:${encodeURIComponent(to.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : undefined}
            onClick={(event) => { if (!validTo) { event.preventDefault(); return } setOpened(true) }}
            data-testid="cma-email-open"
          ><EnvelopeSimple aria-hidden="true" />Mở ứng dụng email</a>
        </footer>
        {!validTo && to ? <p className="cma-inline-error">Email người nhận chưa hợp lệ.</p> : null}
      </div>
    </div>
  )
}

function PublishStep({ report, hasChanges, onRepublish, onBack, notify }) {
  const latest = report.versions.at(-1)
  const [previewIndex, setPreviewIndex] = useState(0)
  const [emailOpen, setEmailOpen] = useState(false)
  const [fallbackLink, setFallbackLink] = useState(null)
  if (!latest) return <p className="cma-empty">Báo cáo chưa được xuất bản. Quay lại bước Tùy chỉnh để xuất bản.</p>
  const { snapshot } = latest

  async function copy(kind) {
    const url = cmaPublicUrl(kind, report.id, latest.version)
    const label = kind === 'live' ? 'Live' : 'PDF'
    try {
      await navigator.clipboard.writeText(url)
      setFallbackLink(null)
      notify({ tone: 'success', text: `Đã sao chép liên kết ${label} v${latest.version}.` })
    } catch {
      setFallbackLink(url)
      notify({ tone: 'error', text: 'Trình duyệt không cho sao chép tự động; hãy chọn và sao chép liên kết bên dưới.' })
    }
  }

  return (
    <>
      {hasChanges ? (
        <div className="cma-alert is-info" role="status">
          <Warning aria-hidden="true" />
          <div><strong>Bản nháp có thay đổi sau v{latest.version}.</strong> Liên kết đã gửi vẫn mở v{latest.version}. <button type="button" className="cma-secondary" onClick={onRepublish} data-testid="cma-republish">Xuất bản lại thành v{latest.version + 1}</button></div>
        </div>
      ) : null}
      <div className="cma-publish-layout">
        <section className="v5-panel cma-ready" data-testid="cma-ready">
          <div className="cma-ready__status"><CheckCircle weight="fill" aria-hidden="true" /><div><strong>Báo cáo đã sẵn sàng</strong><span className="cma-mono">{report.id} · v{latest.version} · {formatDateTime(latest.publishedAt)}</span></div></div>
          <dl className="cma-ready__facts">
            <div><dt>Khách hàng nhận báo cáo</dt><dd>{snapshot.reportFor || 'Chưa nhập'}</dd></div>
            <div><dt>Bất động sản chủ thể</dt><dd>{snapshot.subject.title}</dd></div>
            <div><dt>Định danh</dt><dd className="cma-mono">{snapshot.subject.propertyId} · {snapshot.subject.listingId ?? 'Mã rao bán chưa cấp'}</dd></div>
            <div><dt>Khoảng giá trong báo cáo</dt><dd>{snapshot.range.final.low ? `${formatVnd(snapshot.range.final.low)} – ${formatVnd(snapshot.range.final.high)}` : 'Chưa đủ dữ liệu'}</dd></div>
          </dl>
          <div className="cma-ready__actions">
            <a className="cma-secondary" href={`#/cma/pdf/${report.id}/v${latest.version}`} target="_blank" rel="noreferrer" data-testid="cma-view-pdf"><FilePdf aria-hidden="true" />Xem/tải PDF</a>
            <a className="cma-secondary" href={`#/cma/live/${report.id}/v${latest.version}`} target="_blank" rel="noreferrer" data-testid="cma-view-live"><Globe aria-hidden="true" />Xem bản trực tuyến</a>
          </div>
          <h3>Chia sẻ</h3>
          <div className="cma-share">
            <button type="button" onClick={() => setEmailOpen(true)} data-testid="cma-email"><EnvelopeSimple aria-hidden="true" />Gửi báo cáo qua email</button>
            <button type="button" onClick={() => copy('pdf')} data-testid="cma-copy-pdf"><Copy aria-hidden="true" />Sao chép liên kết PDF</button>
            <button type="button" onClick={() => copy('live')} data-testid="cma-copy-live"><Copy aria-hidden="true" />Sao chép liên kết Live</button>
          </div>
          {fallbackLink ? <input className="cma-fallback-link" readOnly value={fallbackLink} onFocus={(event) => event.target.select()} aria-label="Liên kết báo cáo" /> : null}
          <small>Liên kết mở bản v{latest.version} trên trình duyệt này. Bản chia sẻ chỉ chứa dữ liệu Tin bán công khai, kết quả giao dịch được phép dùng và nội dung Môi giới nhập; không chứa thông tin các bên trong hồ sơ.</small>
          {report.versions.length > 1 ? (
            <div className="cma-versions"><h3>Các phiên bản đã xuất bản</h3><ul>{[...report.versions].reverse().map((entry) => <li key={entry.version}><span className="cma-mono">v{entry.version} · {formatDateTime(entry.publishedAt)}</span><a href={`#/cma/live/${report.id}/v${entry.version}`} target="_blank" rel="noreferrer">Live</a><a href={`#/cma/pdf/${report.id}/v${entry.version}`} target="_blank" rel="noreferrer">PDF</a></li>)}</ul></div>
          ) : null}
          <button type="button" className="cma-text-button" onClick={onBack}><ArrowLeft aria-hidden="true" />Về Báo cáo gần đây</button>
        </section>
        <section className="cma-preview-panel" aria-label="Xem trước báo cáo đã xuất bản">
          <PreviewPager snapshot={snapshot} index={previewIndex} setIndex={setPreviewIndex} testId="cma-publish-preview" />
        </section>
      </div>
      {emailOpen ? <EmailComposer report={report} version={latest} onClose={() => setEmailOpen(false)} /> : null}
    </>
  )
}

// ---------- container ----------

export default function CmaWorkspace({ roleId, account, role, projection, publicListings, confirmedExtras = [], reportId = null, stepId = null, onNavigate }) {
  const [reports, setReports] = useState(loadReports)
  const [toast, setToast] = useState(null)
  const [publishing, setPublishing] = useState(false)
  const creatingRef = useRef(false)

  // Skip the initial value: saving what was just loaded could overwrite a newer write from the
  // instance this one replaced (React's dev double-run of effects does exactly that).
  const loadedReports = useRef(reports)
  useEffect(() => { if (reports !== loadedReports.current) saveReports(reports) }, [reports])
  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const pool = useMemo(() => buildMarketPool(publicListings), [publicListings])
  const agent = { name: account?.displayName ?? role.label, organization: role.organization ?? BROKERAGE_NAME, memberCode: account?.memberCode ?? null }
  const report = reports.find(({ id }) => id === reportId) ?? null
  // Only Bất động sản whose Người bán confirmed this Môi giới's representation can be a report subject;
  // with none, the picker shows an empty state that points to Tin bán.
  const represented = useMemo(() => [
    ...(projection.property && projection.representation?.status === 'Đã xác nhận'
      ? [{ property: projection.property, listing: projection.listing, representation: projection.representation }]
      : []),
    // Registry properties whose Người bán confirmed this Môi giới's request.
    ...confirmedExtras.map(({ property, scope, startsOn, expiresOn }) => ({
      property,
      listing: null,
      representation: { status: 'Đã xác nhận', scope, startsOn, expiresOn },
    })),
  ], [projection.property, projection.listing, projection.representation, confirmedExtras])
  const options = represented.map((entry) => ({ ...entry, subject: resolveSubject(entry) }))
  const subjectEntry = represented.find(({ property }) => property.id === report?.subjectPropertyId)
  const subject = subjectEntry ? resolveSubject({ ...subjectEntry, manualArea: report?.manualArea }) : null

  function newReport(initialSubject = null) {
    const id = nextReportId(reports)
    const created = createReport({ id, subject: initialSubject })
    const next = [created, ...reports]
    // Saved now: the workspace remounts on the new report's route before effects would run.
    saveReports(next)
    setReports(next)
    return created
  }

  // `#/vai-tro/agent/cma/moi` (from a dossier) creates a draft for the dossier's property.
  useEffect(() => {
    if (reportId !== 'moi' || creatingRef.current) return
    creatingRef.current = true
    const dossierEntry = options.find(({ subject: option }) => option.propertyId === projection.property?.id)
    const created = newReport(dossierEntry?.subject ?? null)
    onNavigate(cmaHash(roleId, created.id, 'tieu-chi'), true)
  })

  function update(patch) {
    setReports((current) => current.map((item) => (item.id === reportId ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item)))
  }

  function chooseSubject(option) {
    if (option.propertyId === report.subjectPropertyId) return
    const keepTitle = report.title && report.title !== 'Báo cáo NCTT' && report.title !== (report.subjectTitle && `Báo cáo NCTT · ${report.subjectTitle}`)
    // A new subject invalidates the search and every report-local note or adjustment.
    update({ subjectPropertyId: option.propertyId, subjectTitle: option.title, manualArea: '', title: keepTitle ? report.title : reportTitle(option), resultIds: [], searchSummary: null, included: {}, notes: {}, adjustments: {} })
  }

  if (!reportId || reportId === 'moi') {
    if (reportId === 'moi') return <p className="cma-empty" role="status"><CircleNotch className="cma-spin" aria-hidden="true" />Đang tạo bản nháp…</p>
    return (
      <>
        <RecentReports
          reports={reports}
          roleId={roleId}
          onCreate={() => { const created = newReport(); onNavigate(cmaHash(roleId, created.id, 'tieu-chi')) }}
          onDuplicate={(source) => {
            const id = nextReportId(reports)
            const now = new Date().toISOString()
            setReports((current) => [{ ...source, id, title: `${source.title} (bản sao)`, createdAt: now, updatedAt: now, versions: [] }, ...current])
            setToast({ tone: 'success', text: `Đã tạo bản nháp ${id}.` })
          }}
          onDelete={(target) => {
            if (!window.confirm(`Xóa báo cáo ${target.id}? Liên kết Live và PDF đã chia sẻ sẽ không mở được nữa.`)) return
            setReports((current) => current.filter(({ id }) => id !== target.id))
            setToast({ tone: 'success', text: `Đã xóa ${target.id}.` })
          }}
        />
        <Toast message={toast} />
      </>
    )
  }

  if (!report) {
    return (
      <div className="cma-empty" role="alert">
        <p>Không tìm thấy báo cáo {reportId} trên trình duyệt này.</p>
        <a href={cmaHash(roleId)}>Về Báo cáo gần đây</a>
      </div>
    )
  }

  const comps = !subject ? [] : report.resultIds.map((id) => pool.find((record) => record.id === id)).filter(Boolean).map((record) => buildComparable(record, subject, report))
  const missingResults = subject ? report.resultIds.length - comps.length : 0
  const selectedCount = comps.filter(({ included }) => included).length
  const step = CMA_STEPS.some(({ id }) => id === stepId) ? stepId : 'tieu-chi'
  const reachable = (id) => id === 'tieu-chi'
    || (id === 'tin-so-sanh' && Boolean(subject) && comps.length > 0)
    || (id === 'tuy-chinh' && selectedCount > 0)
    || (id === 'xuat-ban' && report.versions.length > 0)
  if (!reachable(step)) {
    return (
      <div className="cma-empty" role="alert">
        <p>Bước này chưa mở được: hãy hoàn tất các bước trước.</p>
        <a href={cmaHash(roleId, report.id, 'tieu-chi')}>Về bước Tiêu chí</a>
      </div>
    )
  }
  const draftSnapshot = subject && buildSnapshot({ report, subject, comps, agent, version: report.versions.length + 1, publishedAt: report.updatedAt })
  const latest = report.versions.at(-1)
  const hasChanges = Boolean(latest) && report.updatedAt > latest.publishedAt

  function publish() {
    setPublishing(true)
    window.setTimeout(() => {
      const next = publishReport(report, { subject, comps, agent })
      setReports((current) => current.map((item) => (item.id === report.id ? next : item)))
      setPublishing(false)
      setToast({ tone: 'success', text: `Đã xuất bản ${report.id} v${next.versions.length}.` })
      onNavigate(cmaHash(roleId, report.id, 'xuat-ban'))
    }, 400)
  }

  const titles = {
    'tieu-chi': ['Tạo Báo cáo NCTT — Tiêu chí', 'Chọn Tin bán đã được cấp quyền bán và nguồn tin đăng so sánh.'],
    'tin-so-sanh': ['Rà soát tin so sánh', 'Đưa vào hoặc loại từng tin, ghi chú và điều chỉnh giá trong phạm vi báo cáo.'],
    'tuy-chinh': ['Tùy chỉnh báo cáo', 'Chọn giao diện, thêm, bỏ và sắp xếp trang; xem trước đúng bản sẽ xuất bản.'],
    'xuat-ban': ['Xuất bản và chia sẻ', 'Bản PDF và Live dùng cùng một phiên bản, cùng số liệu và thứ tự trang.'],
  }[step]
  const stepIndex = CMA_STEPS.findIndex(({ id }) => id === step)

  return (
    <div className="cma-wizard" data-testid={`cma-step-${step}`}>
      <header className="v5-workspace-heading cma-heading">
        <div>
          <a className="cma-back" href={cmaHash(roleId)}><ArrowLeft aria-hidden="true" />Báo cáo gần đây</a>
          <span className="v5-eyebrow">{report.id} · {reportStatus(report).label}</span>
          <h1>{titles[0]}</h1>
          <p>{titles[1]}</p>
        </div>
        <div><span>Lưu tự động</span><span className="cma-mono">{formatDateTime(report.updatedAt)}</span></div>
      </header>
      <Stepper current={step} report={report} roleId={roleId} reachable={reachable} />
      {missingResults > 0 && step !== 'tieu-chi' ? <div className="cma-alert is-info" role="status"><Warning aria-hidden="true" /><div>{missingResults} tin trong lần tìm trước không còn trong dữ liệu được phép tra cứu và đã bị bỏ qua.</div></div> : null}

      {step === 'tieu-chi' ? <SubjectPicker options={options} selectedId={subject?.propertyId ?? null} onSelect={chooseSubject} /> : null}
      {step === 'tieu-chi' ? (
        <CriteriaStep
          report={report}
          subject={subject}
          pool={pool}
          update={update}
          onSearched={(ids, summary) => {
            update({ resultIds: ids, searchSummary: summary })
            setToast({ tone: 'success', text: `Đã tìm thấy ${ids.length} tin so sánh.` })
            onNavigate(cmaHash(roleId, report.id, 'tin-so-sanh'))
          }}
        />
      ) : null}
      {step === 'tin-so-sanh' ? <ReviewStep report={report} subject={subject} comps={comps} update={update} onContinue={() => onNavigate(cmaHash(roleId, report.id, 'tuy-chinh'))} /> : null}
      {step === 'tuy-chinh' ? <CustomizeStep report={report} snapshot={draftSnapshot} update={update} onPublish={publish} publishing={publishing} /> : null}
      {step === 'xuat-ban' ? <PublishStep report={report} hasChanges={hasChanges && Boolean(subject)} onRepublish={publish} onBack={() => onNavigate(cmaHash(roleId))} notify={setToast} /> : null}

      {stepIndex > 0 && step !== 'xuat-ban' ? (
        <div className="cma-back-row"><a className="cma-text-button" href={cmaHash(roleId, report.id, CMA_STEPS[stepIndex - 1].id)}><ArrowLeft aria-hidden="true" />Quay lại {CMA_STEPS[stepIndex - 1].label}</a></div>
      ) : null}
      <Toast message={toast} />
    </div>
  )
}
