import {
  ArrowsLeftRight,
  Bank,
  FileText,
  ShieldCheck,
} from '@phosphor-icons/react'

function formatMoney(amount) {
  const value = typeof amount === 'number' ? amount : amount?.value
  if (!Number.isFinite(value)) return 'Chưa có'
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: amount?.currency ?? 'VND',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatDate(value) {
  if (!value) return 'Chưa có'
  const parsed = new Date(value.includes?.('T') ? value : `${value}T00:00:00+07:00`)
  if (Number.isNaN(parsed.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(parsed)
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

function formatParty(value) {
  if (!value) return 'Chưa có'
  if (typeof value === 'string') return value
  return value.displayName ?? value.maskedName ?? value.name ?? value.reference ?? value.id ?? 'Chưa có'
}

function formatInterestRate(interestRate) {
  if (!Number.isFinite(interestRate?.annualPercent)) return 'Chưa có'
  const percent = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(interestRate.annualPercent)
  return `${percent}%/năm${interestRate.type ? ` · ${interestRate.type}` : ''}`
}

function HistoryStatus({ children }) {
  const normalized = String(children ?? '').toLocaleLowerCase('vi')
  const tone = normalized.includes('đang hiệu lực') || normalized.includes('còn hiệu lực')
    ? 'active'
    : normalized.includes('đã xóa') || normalized.includes('tất toán') || normalized.includes('đã kết thúc')
      ? 'success'
      : 'neutral'
  return <span className={`v5-history-status v5-history-status--${tone}`}>{children}</span>
}

function ProvenanceCell({ source }) {
  return (
    <div className="v5-history-source">
      <strong>{source?.name ?? 'Dữ liệu HNRE Hà Nội'}</strong>
      <span className="v5-mono">{source?.sourceKey ?? 'Chưa có mã nguồn'}</span>
      <small>Cập nhật nguồn: {formatTimestamp(source?.sourceUpdatedAt)}</small>
      <small>HNRE tiếp nhận: {formatTimestamp(source?.receivedAt)}</small>
    </div>
  )
}

function EmptyHistory({ children }) {
  return <p className="v5-history-empty">{children}</p>
}

function TransferHistory({ transfers }) {
  return (
    <section
      className="v5-history-section"
      aria-labelledby="property-history-transfers-title"
      data-guide-slot="property-history-transfers"
      data-testid="property-history-transfers"
    >
      <header>
        <ArrowsLeftRight aria-hidden="true" />
        <div>
          <span className="v5-eyebrow">Chuyển quyền</span>
          <h3 id="property-history-transfers-title">Lịch sử chuyển nhượng</h3>
          <p>Các giao dịch đã được ghi nhận cho cùng một Mã định danh BĐS.</p>
        </div>
        <strong>{transfers.length} bản ghi</strong>
      </header>
      {transfers.length ? (
        <div className="v5-history-table-scroll">
          <table className="v5-history-table">
            <caption className="sr-only">Lịch sử chuyển nhượng của Bất động sản</caption>
            <thead><tr><th>Hợp đồng</th><th>Thời điểm</th><th>Giá trị</th><th>Các bên</th><th>Công chứng</th><th>Nguồn</th></tr></thead>
            <tbody>{transfers.map((transfer) => (
              <tr key={transfer.id}>
                <th scope="row" data-label="Hợp đồng"><strong>{transfer.contractNumber}</strong><span className="v5-mono">{transfer.id}</span></th>
                <td data-label="Thời điểm"><span>Hợp đồng: {formatDate(transfer.contractDate)}</span><small>Ghi nhận: {formatDate(transfer.recordedAt)}</small></td>
                <td data-label="Giá trị"><strong>{formatMoney(transfer.transactionValue)}</strong></td>
                <td data-label="Các bên"><span>Bên bán: {formatParty(transfer.seller)}</span><small>Bên mua: {formatParty(transfer.buyer)}</small></td>
                <td data-label="Công chứng"><span>{transfer.notaryOffice ?? 'Chưa có'}</span></td>
                <td data-label="Nguồn"><ProvenanceCell source={transfer.source} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <EmptyHistory>Chưa có lịch sử chuyển nhượng được chia sẻ.</EmptyHistory>}
    </section>
  )
}

function SecurityInterestHistory({ securityInterests }) {
  return (
    <section
      className="v5-history-section"
      aria-labelledby="property-history-security-title"
      data-guide-slot="property-history-security-interests"
      data-testid="property-history-security-interests"
    >
      <header>
        <ShieldCheck aria-hidden="true" />
        <div>
          <span className="v5-eyebrow">Biện pháp bảo đảm</span>
          <h3 id="property-history-security-title">Đăng ký biện pháp bảo đảm</h3>
          <p>Mỗi biện pháp giữ ngày đăng ký và ngày xóa đăng ký nếu có.</p>
        </div>
        <strong>{securityInterests.length} bản ghi</strong>
      </header>
      {securityInterests.length ? (
        <div className="v5-history-table-scroll">
          <table className="v5-history-table">
            <caption className="sr-only">Lịch sử đăng ký biện pháp bảo đảm của Bất động sản</caption>
            <thead><tr><th>Hồ sơ</th><th>Hiệu lực</th><th>Các bên</th><th>Giá trị bảo đảm</th><th>Trạng thái</th><th>Nguồn</th></tr></thead>
            <tbody>{securityInterests.map((interest) => (
              <tr key={interest.id}>
                <th scope="row" data-label="Hồ sơ"><strong>{interest.type}</strong><span className="v5-mono">{interest.id}</span></th>
                <td data-label="Hiệu lực"><span>Đăng ký: {formatDate(interest.registeredOn)}</span><small>Xóa đăng ký: {formatDate(interest.releasedOn)}</small></td>
                <td data-label="Các bên"><span>Nhận bảo đảm: {formatParty(interest.securedParty)}</span><small>Bên bảo đảm: {formatParty(interest.grantor)}</small></td>
                <td data-label="Giá trị bảo đảm"><strong>{formatMoney(interest.securedAmount)}</strong></td>
                <td data-label="Trạng thái"><HistoryStatus>{interest.status ?? 'Chưa có'}</HistoryStatus><small>Khoản vay: <span className="v5-mono">{interest.loanId ?? 'Chưa liên kết'}</span></small></td>
                <td data-label="Nguồn"><ProvenanceCell source={interest.source} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <EmptyHistory>Chưa có biện pháp bảo đảm được chia sẻ.</EmptyHistory>}
    </section>
  )
}

function LoanMilestones({ milestones = [] }) {
  if (!milestones.length) return <span>Chưa có mốc thanh toán.</span>
  return (
    <ul className="v5-history-milestones">
      {milestones.map((milestone, index) => (
        <li key={`${milestone.type ?? milestone.label}-${milestone.occurredOn}-${index}`}>
          <span>{milestone.label ?? milestone.type}</span>
          <small>{formatDate(milestone.occurredOn)}{milestone.amount ? ` · ${formatMoney(milestone.amount)}` : ''}</small>
        </li>
      ))}
    </ul>
  )
}

function LoanHistory({ loans }) {
  return (
    <section
      className="v5-history-section"
      aria-labelledby="property-history-loans-title"
      data-guide-slot="property-history-loans"
      data-testid="property-history-loans"
    >
      <header>
        <Bank aria-hidden="true" />
        <div>
          <span className="v5-eyebrow">Tín dụng</span>
          <h3 id="property-history-loans-title">Lịch sử khoản vay</h3>
          <p>Khoản vay thế chấp được theo dõi độc lập với giao dịch và đăng ký biện pháp bảo đảm.</p>
        </div>
        <strong>{loans.length} bản ghi</strong>
      </header>
      {loans.length ? (
        <div className="v5-history-table-scroll">
          <table className="v5-history-table">
            <caption className="sr-only">Lịch sử khoản vay gắn với Bất động sản</caption>
            <thead><tr><th>Khoản vay</th><th>Giá trị</th><th>Điều khoản</th><th>Thời gian</th><th>Các mốc chính</th><th>Nguồn</th></tr></thead>
            <tbody>{loans.map((loan) => (
              <tr key={loan.id}>
                <th scope="row" data-label="Khoản vay"><strong>{loan.purpose}</strong><span className="v5-mono">{loan.id}</span><HistoryStatus>{loan.status ?? 'Chưa có'}</HistoryStatus></th>
                <td data-label="Giá trị"><span>Khoản gốc: {formatMoney(loan.originalPrincipal)}</span><small>Dư nợ: {formatMoney(loan.outstandingBalance)}{loan.outstandingBalance?.asOf ? ` tại ${formatDate(loan.outstandingBalance.asOf)}` : ''}</small></td>
                <td data-label="Điều khoản"><span>{formatInterestRate(loan.interestRate)}</span><small>{Number.isFinite(loan.termMonths) ? `${loan.termMonths} tháng` : 'Chưa có kỳ hạn'}</small></td>
                <td data-label="Thời gian"><span>Giải ngân: {formatDate(loan.disbursedOn)}</span><small>Kết thúc: {formatDate(loan.closedOn)}</small>{loan.refinancesLoanId ? <small>Tái cấp vốn từ: <span className="v5-mono">{loan.refinancesLoanId}</span></small> : null}</td>
                <td data-label="Các mốc chính"><LoanMilestones milestones={loan.milestones} /></td>
                <td data-label="Nguồn"><ProvenanceCell source={loan.source} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <EmptyHistory>Chưa có khoản vay được chia sẻ.</EmptyHistory>}
    </section>
  )
}

export function PropertyHistoryPanel({ property, propertyHistory }) {
  const transfers = propertyHistory?.transfers ?? []
  const securityInterests = propertyHistory?.securityInterests ?? []
  const loans = propertyHistory?.loans ?? []

  return (
    <section
      id="workspace-property-history-panel"
      className="v5-property-history"
      role="tabpanel"
      aria-labelledby="workspace-property-history-tab"
      tabIndex={0}
      data-guide-slot="property-history-panel"
      data-testid="property-history-panel"
    >
      <header className="v5-property-history__heading">
        <div>
          <span className="v5-eyebrow">Hồ sơ Bất động sản</span>
          <h2>Lịch sử Bất động sản</h2>
          <p>Các bản ghi lịch sử gắn với Bất động sản, không thay thế Tin bán hoặc Giao dịch hiện tại.</p>
        </div>
        <div className="v5-property-history__identity" data-guide-slot="property-history-npid">
          <span>Mã định danh BĐS</span>
          <strong className="v5-mono">{propertyHistory?.propertyId ?? property?.id ?? 'Chưa có'}</strong>
        </div>
      </header>

      <aside className="v5-history-provenance-note" data-guide-slot="property-history-provenance">
        <FileText aria-hidden="true" />
        <div><strong>Nguồn dữ liệu</strong><span>Mỗi bản ghi giữ riêng mã nguồn, thời điểm cập nhật tại nguồn và thời điểm HNRE tiếp nhận.</span></div>
      </aside>

      <TransferHistory transfers={transfers} />
      <SecurityInterestHistory securityInterests={securityInterests} />
      <LoanHistory loans={loans} />
    </section>
  )
}

export default PropertyHistoryPanel
