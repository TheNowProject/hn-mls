import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle, MagnifyingGlass, Warning } from '@phosphor-icons/react'
import {
  DECLARATION_STATUS,
  OWNER_DECLARATION_ACTIONS,
  isInitialOwnerDeclarationState,
  TRANSACTION_SIGNALS,
  searchBrokers,
  signalById,
  todayIso,
  validateDeclaration,
} from '../demo/ownerDeclaration.js'
import { findDemoAccount } from '../demo/demoAccounts.js'
import { OWNER_DECLARED_CASES } from '../demo/v5Cases.js'
import '../styles/owner-declaration.css'

function formatMoney(value) {
  if (!Number.isFinite(value)) return 'Chưa có'
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value)
}

function formatDate(value) {
  if (!value) return 'Chưa có'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(`${value}T00:00:00+07:00`))
}

function formatDateTime(value) {
  return value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value)) : 'Chưa có'
}

function statusTone(status) {
  if (status === DECLARATION_STATUS.declared) return 'success'
  if (status === DECLARATION_STATUS.pending) return 'warning'
  return 'neutral'
}

function Status({ children }) {
  return <span className={`v5-status v5-status--${statusTone(children)}`}>{children}</span>
}

/** The Tin bán (PLID) and transaction (PTID) HNRE creates when the seller declares a signal. */
function caseOf(signal) {
  return OWNER_DECLARED_CASES.find(({ ownerDeclared }) => ownerDeclared.signalId === signal.id)
}

/** Property, Tin bán and Giao dịch shown as three separate records. */
function IdentityRow({ signal }) {
  return (
    <dl className="od-identity" aria-label="Bất động sản, Tin bán và Giao dịch">
      <div><dt>Bất động sản (NPID)</dt><dd className="v5-mono">{signal.property.id}</dd></div>
      <div><dt>Tin bán (PLID)</dt><dd>Chưa có; HNRE tạo khi bạn gửi khai báo</dd></div>
      <div><dt>Giao dịch (PTID)</dt><dd>Chưa có; HNRE tạo khi bạn gửi khai báo</dd></div>
    </dl>
  )
}

/** Vận hành HNRE: where the two preloaded source signals stand, and a reset back to the start. */
export function SignalSimulator({ state, onDispatch }) {
  return (
    <>
      <header className="v5-workspace-heading">
        <div><span className="v5-eyebrow">Vận hành HNRE</span><h1>Tín hiệu giao dịch từ nguồn ngoài</h1><p>Hai nguồn đã gửi tín hiệu về Bất động sản chưa có Tin bán trên HNRE, và Người bán đã nhận thông báo. Tín hiệu chỉ gửi thông báo và điền sẵn thông tin; Người bán vẫn phải tự xác nhận và khai giao dịch.</p></div>
      </header>
      <p className="od-callout" data-testid="signal-simulation-note"><Warning aria-hidden="true" />HNRE chưa kết nối trực tiếp với Hệ thống thông tin về Nhà ở và Thị trường BĐS hay VPĐKĐĐ; tín hiệu dưới đây được tạo trong trình duyệt.</p>
      <div className="od-signal-grid">
        {TRANSACTION_SIGNALS.map((signal) => {
          const record = state.signals[signal.id]
          const recipient = findDemoAccount(signal.sellerUsername)
          return (
            <section key={signal.id} className="v5-panel od-signal" data-testid={`signal-${signal.source}`}>
              <header><div><span className="v5-eyebrow">{signal.scenario}</span><h2>{signal.scenarioTitle}</h2></div><Status>{record.status}</Status></header>
              <dl className="v5-facts v5-facts--compact">
                <div><dt>Nguồn</dt><dd>{signal.sourceLabel}</dd></div>
                <div><dt>Mã bản ghi nguồn</dt><dd className="v5-mono">{signal.sourceRecordId}</dd></div>
                <div><dt>Bất động sản</dt><dd>{signal.property.label}<span className="v5-secondary-identity v5-mono">{signal.property.id}</span></dd></div>
                <div><dt>Trên HNRE</dt><dd>Chưa có Tin bán hoặc giao dịch</dd></div>
                <div><dt>Người nhận thông báo</dt><dd>{recipient?.displayName} · Người bán<span className="v5-secondary-identity">{signal.source === 'vpdkdd' ? 'Bên chuyển nhượng, không phải chủ sở hữu mới' : 'Bên bán theo khai báo của VPCC'}</span></dd></div>
                <div><dt>{signal.sourceDateLabel}</dt><dd>{formatDate(signal.sourceDate)}</dd></div>
                <div><dt>Đã gửi thông báo</dt><dd data-testid={`signal-sent-${signal.source}`}>{formatDateTime(record.receivedAt)}</dd></div>
              </dl>
            </section>
          )
        })}
      </div>
      <div className="od-reset">
        <button type="button" className="v5-secondary-button" disabled={isInitialOwnerDeclarationState(state)} onClick={() => onDispatch({ type: OWNER_DECLARATION_ACTIONS.RESET })} data-testid="reset-signals">Đặt lại hai tình huống</button>
        <span>Đưa cả hai thông báo của Người bán về trạng thái Chờ khai báo để làm lại nhánh có hoặc không thông qua môi giới.</span>
      </div>
    </>
  )
}

const MISMATCH_REASONS = Object.freeze([
  'Tôi không phải người bán trong giao dịch này',
  'Thông tin Bất động sản không đúng',
  'Thông tin giao dịch không đúng',
])

function MismatchForm({ onSubmit, onCancel }) {
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  return (
    <form className="v5-panel" data-testid="mismatch-form" onSubmit={(event) => {
      event.preventDefault()
      if (!reason) { setError('Chọn lý do phản hồi.'); return }
      onSubmit({ reason, note })
    }}>
      <header><div><span className="v5-eyebrow">Phản hồi</span><h2>Thông tin không đúng / Không phải giao dịch của tôi</h2><p>HNRE ghi nhận phản hồi để Vận hành kiểm tra lại nguồn; không có giao dịch nào được tạo.</p></div></header>
      <fieldset className="od-choices">
        <legend className="sr-only">Lý do phản hồi</legend>
        {MISMATCH_REASONS.map((item) => (
          <label key={item} className="od-choice"><input type="radio" name="mismatch-reason" checked={reason === item} onChange={() => setReason(item)} /><span>{item}</span></label>
        ))}
      </fieldset>
      <div className="v5-form-grid od-single">
        <label><span>Ghi chú thêm (không bắt buộc)</span><input value={note} maxLength={300} onChange={(event) => setNote(event.target.value)} data-testid="mismatch-note" /></label>
      </div>
      {error ? <p className="v5-form-error" role="alert"><Warning weight="fill" aria-hidden="true" />{error}</p> : null}
      <div className="v5-form-actions">
        <button type="submit" className="v5-primary-button" data-testid="submit-mismatch">Gửi phản hồi</button>
        <button type="button" className="v5-secondary-button" onClick={onCancel}>Quay lại</button>
      </div>
    </form>
  )
}

function SourceTag({ signal }) {
  return <small className="od-source-tag">{signal.sourceLabel}</small>
}

function MissingTag() {
  return <small className="od-missing-tag">Cần bổ sung</small>
}

function BrokerSection({ draft, setDraft }) {
  const [query, setQuery] = useState('')
  const results = searchBrokers(query)
  const selected = draft.broker?.memberId ? draft.broker : null
  const setBroker = (broker) => setDraft((current) => ({ ...current, broker }))
  return (
    <div className="od-broker" data-testid="broker-section">
      <p className="od-callout od-callout--info" data-testid="broker-disclaimer">Đây là thông tin do người bán khai báo, chưa đồng nghĩa môi giới đã xác nhận tham gia giao dịch.</p>
      {draft.brokerMode === 'manual' ? (
        <div data-testid="broker-manual">
          <div className="v5-form-grid">
            <label><span>Tên môi giới</span><input value={draft.broker?.name ?? ''} maxLength={120} onChange={(event) => setBroker({ ...draft.broker, memberId: null, name: event.target.value })} data-testid="broker-name" /></label>
            <label><span>Số điện thoại môi giới</span><input value={draft.broker?.phone ?? ''} inputMode="tel" maxLength={12} onChange={(event) => setBroker({ ...draft.broker, memberId: null, phone: event.target.value })} data-testid="broker-phone" /></label>
            <label><span>Đơn vị môi giới (nếu có)</span><input value={draft.broker?.brokerage ?? ''} maxLength={160} onChange={(event) => setBroker({ ...draft.broker, memberId: null, brokerage: event.target.value })} data-testid="broker-brokerage" /></label>
          </div>
          <button type="button" className="od-link" onClick={() => setDraft((current) => ({ ...current, brokerMode: 'search', broker: null }))}>Tìm lại môi giới trên HNRE</button>
        </div>
      ) : (
        <div>
          {selected ? (
            <div className="od-selected-broker" data-testid="broker-selected">
              <CheckCircle weight="fill" aria-hidden="true" />
              <span><strong>{selected.name}</strong><small>{selected.brokerage} · <span className="v5-mono">{selected.memberId}</span></small></span>
              <button type="button" className="od-link" onClick={() => setBroker(null)}>Đổi môi giới</button>
            </div>
          ) : <>
            <label className="od-search">
              <span>Tìm môi giới trên HNRE</span>
              <span className="od-search__field"><MagnifyingGlass aria-hidden="true" /><input type="search" value={query} placeholder="Họ tên, mã hội viên hoặc tên sàn" onChange={(event) => setQuery(event.target.value)} data-testid="broker-search" /></span>
            </label>
            {query.trim() ? (results.length ? (
              <ul className="od-broker-results" data-testid="broker-results">
                {results.map((broker) => (
                  <li key={broker.id}>
                    <button type="button" onClick={() => setBroker({ memberId: broker.id, name: broker.name, phone: broker.phone, brokerage: broker.brokerage })} data-testid={`broker-option-${broker.id}`}>
                      <strong>{broker.name}</strong><small>{broker.brokerage} · <span className="v5-mono">{broker.id}</span></small>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="od-empty" data-testid="broker-no-results">Không tìm thấy môi giới trên HNRE.</p>) : null}
          </>}
          {selected ? null : <button type="button" className="od-link" onClick={() => setDraft((current) => ({ ...current, brokerMode: 'manual', broker: { memberId: null, name: '', phone: '', brokerage: '' } }))} data-testid="broker-enter-manually">Không tìm thấy? Nhập tên và số điện thoại môi giới</button>}
        </div>
      )}
    </div>
  )
}

function brokerSummary(draft) {
  if (draft.viaBroker === false) return 'Không thông qua môi giới'
  const broker = draft.broker
  if (!broker) return 'Có thông qua môi giới'
  return `${broker.name}${broker.brokerage ? ` · ${broker.brokerage}` : ''}${broker.memberId ? ` · ${broker.memberId}` : ` · ${broker.phone}`}`
}

const STEPS = Object.freeze([['check', 'Kiểm tra thông tin'], ['form', 'Khai giao dịch'], ['review', 'Kiểm tra và gửi']])

/** Người bán: confirm the synced transaction, declare it, then review and submit. */
export function OwnerDeclarationPage({ signalId, state, onDispatch, onBack, onOpenDossier = () => {} }) {
  const signal = signalById(signalId)
  const record = state.signals[signalId]
  const [step, setStep] = useState('check')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState(() => ({
    transactionDate: signal?.prefill.transactionDate ?? '',
    transactionValue: signal?.prefill.transactionValue ? String(signal.prefill.transactionValue) : '',
    buyerName: signal?.prefill.buyerName ?? '',
    buyerPhone: '',
    viaBroker: null,
    brokerMode: 'search',
    broker: null,
    attested: false,
  }))

  useEffect(() => {
    if (record && !record.readAt) onDispatch({ type: OWNER_DECLARATION_ACTIONS.MARK_READ, payload: { signalId } })
  }, [record, signalId, onDispatch])

  useEffect(() => {
    document.getElementById('workspace-main')?.scrollTo?.(0, 0)
    window.scrollTo({ top: 0, left: 0 })
  }, [step])

  if (!signal || !record) return null
  const prefilled = (field) => signal.prefill[field] !== undefined
  const editedFromSource = Object.keys(signal.prefill).filter((field) => String(signal.prefill[field]) !== String(draft[field]).trim())
  const payload = { ...draft, transactionValue: Number(draft.transactionValue), sellerConfirmed: true, editedFromSource }
  const set = (field) => (event) => setDraft((current) => ({ ...current, [field]: event.target.value }))

  const heading = (
    <header className="v5-workspace-heading od-heading">
      <div><span className="v5-eyebrow">Người bán · {signal.sourceLabel}</span><h1>Xác nhận và khai thông tin giao dịch</h1><p>{signal.property.address}</p></div>
      <div><span>Trạng thái thông báo</span><Status>{record.status}</Status></div>
    </header>
  )

  if (record.status === DECLARATION_STATUS.declared) {
    const declaration = record.declaration
    const fixtures = caseOf(signal)
    return <>
      {heading}
      <section className="v5-panel od-success" data-testid="declaration-success" tabIndex="-1">
        <header><div><span className="v5-eyebrow">Giao dịch <span className="v5-mono">{fixtures.transactionId}</span></span><h2><CheckCircle weight="fill" aria-hidden="true" />Đã tiếp nhận khai báo giao dịch</h2><p>HNRE đã lưu khai báo của bạn lúc {formatDateTime(declaration.submittedAt)}, tạo Tin bán và giao dịch, rồi chuyển hồ sơ sang Thuế. Thông báo ban đầu được chuyển sang “Đã khai báo”.</p></div></header>
        <dl className="od-identity" aria-label="Bất động sản, Tin bán và Giao dịch" data-testid="declaration-identities">
          <div><dt>Bất động sản (NPID)</dt><dd className="v5-mono">{signal.property.id}</dd></div>
          <div><dt>Tin bán (PLID)</dt><dd className="v5-mono">{fixtures.listing.id}</dd></div>
          <div><dt>Giao dịch (PTID)</dt><dd className="v5-mono">{fixtures.transactionId}</dd></div>
        </dl>
        <dl className="v5-confirmation-summary" data-testid="declaration-receipt">
          <div><dt>Bất động sản</dt><dd>{signal.property.label}<span className="v5-secondary-identity v5-mono">{signal.property.id}</span></dd></div>
          <div><dt>Nguồn thông báo</dt><dd>{signal.sourceLabel}</dd></div>
          <div><dt>Thời điểm giao dịch</dt><dd>{formatDate(declaration.transactionDate)}</dd></div>
          <div><dt>Giá trị giao dịch</dt><dd>{formatMoney(declaration.transactionValue)}</dd></div>
          <div><dt>Bên mua</dt><dd>{declaration.buyerName}</dd></div>
          <div><dt>Môi giới</dt><dd>{brokerSummary(declaration)}{declaration.viaBroker ? <span className="v5-secondary-identity">{declaration.broker?.memberId === 'HV-MG-0208' ? 'Đã gửi đến Môi giới để xác nhận tham gia' : 'Người bán khai báo; môi giới chưa xác nhận tham gia'}</span> : null}</dd></div>
        </dl>
        <div className="v5-form-actions">
          <button type="button" className="v5-primary-button" onClick={() => onOpenDossier(fixtures.transactionId)} data-testid="declaration-open-dossier">Mở hồ sơ giao dịch <ArrowRight aria-hidden="true" /></button>
          <button type="button" className="v5-secondary-button" onClick={onBack} data-testid="declaration-back-to-inbox">Về Thông báo</button>
        </div>
      </section>
    </>
  }

  if (record.status === DECLARATION_STATUS.disputed) {
    return <>
      {heading}
      <section className="v5-panel" data-testid="mismatch-sent">
        <header><div><span className="v5-eyebrow">Phản hồi đã gửi</span><h2>HNRE đã ghi nhận phản hồi của bạn</h2><p>Lý do: {record.feedback.reason}{record.feedback.note ? ` · ${record.feedback.note}` : ''}. Vận hành HNRE sẽ kiểm tra lại {signal.sourceLabel}; không có giao dịch nào được khai báo.</p></div></header>
        <div className="v5-form-actions"><button type="button" className="v5-primary-button" onClick={onBack}>Về Thông báo</button></div>
      </section>
    </>
  }

  function goReview() {
    const result = validateDeclaration({ ...payload, attested: true })
    if (result.error) { setError(result.error); return }
    setError('')
    setStep('review')
  }

  function submit(event) {
    event.preventDefault()
    const result = validateDeclaration(payload)
    if (result.error) { setError(result.error); return }
    onDispatch({ type: OWNER_DECLARATION_ACTIONS.SUBMIT_DECLARATION, payload: { signalId, ...payload } })
  }

  return <>
    {heading}
    <ol className="od-steps" aria-label="Các bước khai báo">
      {STEPS.map(([id, label], index) => (
        <li key={id} aria-current={step === id ? 'step' : undefined} className={STEPS.findIndex(([item]) => item === step) > index ? 'is-done' : undefined}><span>{index + 1}</span>{label}</li>
      ))}
    </ol>

    {step === 'check' ? <>
      <section className="v5-panel" data-testid="declaration-check">
        <header><div><span className="v5-eyebrow">Nguồn thông báo</span><h2>{signal.sourceLabel}</h2><p>{signal.sourceOrganization} · mã bản ghi <span className="v5-mono">{signal.sourceRecordId}</span></p></div><Status>{record.status}</Status></header>
        <IdentityRow signal={signal} />
        <dl className="v5-facts v5-facts--compact" data-testid="source-facts">
          <div><dt>Bất động sản</dt><dd>{signal.property.label} · {signal.property.type}</dd></div>
          <div><dt>Địa chỉ</dt><dd>{signal.property.address}</dd></div>
          <div><dt>Diện tích</dt><dd>{signal.property.area}</dd></div>
          <div><dt>{signal.sourceDateLabel}</dt><dd>{formatDate(signal.sourceDate)}</dd></div>
          <div><dt>Giá trị giao dịch</dt><dd>{prefilled('transactionValue') ? formatMoney(signal.prefill.transactionValue) : 'Nguồn không cung cấp'}</dd></div>
          <div><dt>Bên mua</dt><dd>{signal.prefill.buyerName ?? 'Nguồn không cung cấp'}</dd></div>
        </dl>
        <div className="v5-form-actions">
          <button type="button" className="v5-primary-button" onClick={() => setStep('form')} data-testid="confirm-seller">Tôi là chủ của BĐS trong giao dịch này <ArrowRight aria-hidden="true" /></button>
          <button type="button" className="v5-secondary-button" onClick={() => setStep('mismatch')} data-testid="report-mismatch">Thông tin không đúng / Không phải giao dịch của tôi</button>
        </div>
      </section>
    </> : null}

    {step === 'mismatch' ? (
      <MismatchForm onCancel={() => setStep('check')} onSubmit={({ reason, note }) => onDispatch({ type: OWNER_DECLARATION_ACTIONS.REPORT_MISMATCH, payload: { signalId, reason, note } })} />
    ) : null}

    {step === 'form' ? (
      <form className="v5-panel" data-testid="declaration-form" onSubmit={(event) => { event.preventDefault(); goReview() }} noValidate>
        <header><div><span className="v5-eyebrow">Bước 2</span><h2>Khai thông tin giao dịch</h2><p>Thông tin có nhãn nguồn đã được điền sẵn; bạn có thể sửa nếu chưa đúng và bổ sung phần còn thiếu.</p></div></header>
        <dl className="v5-form-readonly">
          <div><dt>Bất động sản giao dịch</dt><dd>{signal.property.label}<span className="v5-secondary-identity">{signal.property.address} · <span className="v5-mono">{signal.property.id}</span></span></dd></div>
          <div><dt>Người bán</dt><dd>Bạn (tài khoản đang đăng nhập)</dd></div>
        </dl>
        <div className="v5-form-grid">
          <label><span>Thời điểm giao dịch {prefilled('transactionDate') ? <SourceTag signal={signal} /> : <MissingTag />}</span><input type="date" value={draft.transactionDate} max={todayIso()} onChange={set('transactionDate')} data-testid="field-transaction-date" /></label>
          <label><span>Giá trị giao dịch (VND) {prefilled('transactionValue') ? <SourceTag signal={signal} /> : <MissingTag />}</span><input type="text" inputMode="numeric" value={draft.transactionValue.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} onChange={(event) => setDraft((current) => ({ ...current, transactionValue: event.target.value.replace(/\D/g, '') }))} data-testid="field-transaction-value" /></label>
          <label><span>Họ tên bên mua {prefilled('buyerName') ? <SourceTag signal={signal} /> : <MissingTag />}</span><input value={draft.buyerName} maxLength={120} onChange={set('buyerName')} data-testid="field-buyer-name" /></label>
          <label><span>Số điện thoại bên mua (không bắt buộc)</span><input value={draft.buyerPhone} inputMode="tel" maxLength={12} onChange={set('buyerPhone')} data-testid="field-buyer-phone" /></label>
        </div>
        <fieldset className="od-question" data-testid="broker-question">
          <legend>Giao dịch này có thông qua môi giới không? <span aria-hidden="true">*</span></legend>
          <div className="od-choices od-choices--row">
            <label className="od-choice"><input type="radio" name="via-broker" checked={draft.viaBroker === true} onChange={() => setDraft((current) => ({ ...current, viaBroker: true }))} data-testid="via-broker-yes" /><span>Có thông qua môi giới</span></label>
            <label className="od-choice"><input type="radio" name="via-broker" checked={draft.viaBroker === false} onChange={() => setDraft((current) => ({ ...current, viaBroker: false, broker: null, brokerMode: 'search' }))} data-testid="via-broker-no" /><span>Không thông qua môi giới</span></label>
          </div>
          {draft.viaBroker === true ? <BrokerSection draft={draft} setDraft={setDraft} /> : null}
        </fieldset>
        {error ? <p className="v5-form-error" role="alert" data-testid="declaration-error"><Warning weight="fill" aria-hidden="true" />{error}</p> : null}
        <div className="v5-form-actions">
          <button type="submit" className="v5-primary-button" data-testid="go-review">Kiểm tra khai báo <ArrowRight aria-hidden="true" /></button>
          <button type="button" className="v5-secondary-button" onClick={() => { setError(''); setStep('check') }}><ArrowLeft aria-hidden="true" />Quay lại</button>
        </div>
      </form>
    ) : null}

    {step === 'review' ? (
      <form className="v5-panel" data-testid="declaration-review" onSubmit={submit}>
        <header><div><span className="v5-eyebrow">Bước 3</span><h2>Kiểm tra trước khi gửi</h2><p>HNRE lưu đúng các thông tin dưới đây làm khai báo của bạn.</p></div></header>
        <dl className="v5-confirmation-summary" data-testid="review-summary">
          <div><dt>Bất động sản</dt><dd>{signal.property.label}<span className="v5-secondary-identity v5-mono">{signal.property.id}</span></dd></div>
          <div><dt>Nguồn thông báo</dt><dd>{signal.sourceLabel}</dd></div>
          <div><dt>Thời điểm giao dịch</dt><dd>{formatDate(draft.transactionDate)}</dd></div>
          <div><dt>Giá trị giao dịch</dt><dd>{formatMoney(Number(draft.transactionValue))}</dd></div>
          <div><dt>Bên mua</dt><dd>{draft.buyerName}{draft.buyerPhone ? <span className="v5-secondary-identity">{draft.buyerPhone}</span> : null}</dd></div>
          <div><dt>Thông qua môi giới</dt><dd data-testid="review-broker">{brokerSummary(draft)}{draft.viaBroker ? <span className="v5-secondary-identity">Người bán khai báo; môi giới chưa xác nhận tham gia</span> : null}</dd></div>
        </dl>
        {editedFromSource.length ? <p className="od-callout od-callout--info">Bạn đã sửa {editedFromSource.length} thông tin so với nguồn; HNRE lưu cả hai giá trị để đối soát.</p> : null}
        <label className="v5-review-checkbox">
          <input type="checkbox" checked={draft.attested} onChange={(event) => setDraft((current) => ({ ...current, attested: event.target.checked }))} data-testid="declaration-attest" />
          <span>Tôi xác nhận thông tin khai báo là đúng theo hiểu biết của mình</span>
        </label>
        {error ? <p className="v5-form-error" role="alert" data-testid="declaration-error"><Warning weight="fill" aria-hidden="true" />{error}</p> : null}
        <div className="v5-form-actions">
          <button type="submit" className="v5-primary-button" disabled={!draft.attested} data-testid="submit-owner-declaration">Gửi khai báo giao dịch</button>
          <button type="button" className="v5-secondary-button" onClick={() => { setError(''); setStep('form') }}><ArrowLeft aria-hidden="true" />Sửa thông tin</button>
        </div>
      </form>
    ) : null}
  </>
}
