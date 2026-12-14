import { ImageSquare } from '@phosphor-icons/react'
import { wardCentroid } from '../../demo/marketRecords.js'
import {
  formatDate,
  formatDateTime,
  formatKm,
  formatLocation,
  formatVnd,
  formatVndShort,
  layoutPages,
} from '../../demo/cma.js'

const DISCLAIMER = 'Kết quả phân tích tham khảo do Môi giới lập trên dữ liệu HNRE; không phải chứng thư thẩm định giá.'

export function PhotoPlaceholder({ label = 'Chưa có ảnh', compact = false }) {
  return (
    <div className={`cma-photo-placeholder${compact ? ' is-compact' : ''}`} role="img" aria-label={`${label}: hồ sơ chưa có ảnh Bất động sản`}>
      <ImageSquare aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function PriceLabel({ price }) {
  return <span className={`cma-price-type is-${price.type}`}>{price.label}</span>
}

// Schematic map from ward centroids. Records in the same ward fan out around the centroid so each
// marker stays clickable; nothing here claims a street-level position.
export function CmaMap({ subject, comps, activeId = null, onSelect = null, compact = false }) {
  const width = 640
  const height = compact ? 300 : 420
  const subjectPoint = wardCentroid(subject.location)
  const placed = comps.map((comp, index) => ({ comp, number: index + 1, point: wardCentroid(comp.location) }))
  const located = placed.filter(({ point }) => point)
  const missing = placed.filter(({ point }) => !point)
  const points = [subjectPoint, ...located.map(({ point }) => point)].filter(Boolean)

  if (!points.length) {
    return <div className="cma-map cma-map--empty"><p>Chưa có vị trí cấp phường để vẽ bản đồ.</p></div>
  }

  const kmPerLng = 111.32 * Math.cos((points[0].lat * Math.PI) / 180)
  // Keep the subject's 2 km ring inside the frame.
  const ringBounds = subjectPoint ? [
    { lat: subjectPoint.lat + 2 / 110.57, lng: subjectPoint.lng + 2 / kmPerLng },
    { lat: subjectPoint.lat - 2 / 110.57, lng: subjectPoint.lng - 2 / kmPerLng },
  ] : []
  const lats = [...points, ...ringBounds].map(({ lat }) => lat)
  const lngs = [...points, ...ringBounds].map(({ lng }) => lng)
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2
  const spanX = Math.max((Math.max(...lngs) - Math.min(...lngs)) * kmPerLng, 1.5)
  const spanY = Math.max((Math.max(...lats) - Math.min(...lats)) * 110.57, 1.5)
  const pad = 36
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY)
  const cx = (Math.min(...lngs) + Math.max(...lngs)) / 2
  const cy = midLat
  const project = ({ lat, lng }) => ({
    x: width / 2 + (lng - cx) * kmPerLng * scale,
    y: height / 2 - (lat - cy) * 110.57 * scale,
  })

  const groups = new Map()
  for (const item of located) {
    const key = `${item.point.lat},${item.point.lng}`
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  const subjectKey = subjectPoint ? `${subjectPoint.lat},${subjectPoint.lng}` : null
  const markers = []
  for (const [key, items] of groups) {
    const base = project(items[0].point)
    const ring = items.length + (key === subjectKey ? 1 : 0)
    items.forEach((item, index) => {
      const slot = index + (key === subjectKey ? 1 : 0)
      const angle = (slot / Math.max(ring, 1)) * Math.PI * 2 - Math.PI / 2
      const offset = ring > 1 ? 26 : 0
      // Labels sit below markers that fan out downward so they do not cover the marker above.
      markers.push({ ...item, x: base.x + Math.cos(angle) * offset, y: base.y + Math.sin(angle) * offset, labelBelow: Math.sin(angle) > 0.3 })
    })
  }
  const subjectXY = subjectPoint ? project(subjectPoint) : null
  const subjectOffset = subjectKey && groups.has(subjectKey) ? 26 : 0
  const kmBar = scale * 1

  return (
    <figure className={`cma-map${compact ? ' is-compact' : ''}`}>
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Sơ đồ vị trí ước lượng theo phường của Bất động sản được so sánh và các tin so sánh">
        <defs>
          <pattern id="cma-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="currentColor" strokeOpacity="0.08" />
          </pattern>
        </defs>
        <rect width={width} height={height} className="cma-map__bg" />
        <rect width={width} height={height} fill="url(#cma-grid)" className="cma-map__grid" />
        {subjectXY ? <circle cx={subjectXY.x} cy={subjectXY.y - subjectOffset} r={kmBar * 2} className="cma-map__ring" /> : null}
        {markers.map(({ comp, number, x, y, labelBelow }) => {
          const active = comp.id === activeId
          const content = (
            <>
              <circle cx={x} cy={y} r={active ? 15 : 12} className={`cma-map__pin${comp.included ? '' : ' is-excluded'}${active ? ' is-active' : ''}`} />
              <text x={x} y={y + 4} textAnchor="middle" className="cma-map__pin-label">{number}</text>
              {!compact ? <text x={x} y={labelBelow ? y + 28 : y - 19} textAnchor="middle" className="cma-map__price">{formatVndShort(comp.adjustedPrice)}</text> : null}
            </>
          )
          return onSelect ? (
            <g
              key={comp.id}
              role="button"
              tabIndex={0}
              aria-label={`Tin so sánh ${number}: ${comp.title}`}
              aria-pressed={active}
              className="cma-map__marker"
              onClick={() => onSelect(comp.id)}
              onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(comp.id) } }}
            >{content}</g>
          ) : <g key={comp.id}>{content}</g>
        })}
        {subjectXY ? (
          <g aria-label="Bất động sản được so sánh">
            <rect x={subjectXY.x - 13} y={subjectXY.y - subjectOffset - 13} width="26" height="26" rx="4" transform={`rotate(45 ${subjectXY.x} ${subjectXY.y - subjectOffset})`} className="cma-map__subject" />
            <text x={subjectXY.x} y={subjectXY.y - subjectOffset + 4} textAnchor="middle" className="cma-map__subject-label">CT</text>
          </g>
        ) : null}
        <g transform={`translate(${width - 24 - kmBar}, ${height - 22})`}>
          <line x1="0" x2={kmBar} y1="0" y2="0" className="cma-map__scale" />
          <text x={kmBar / 2} y="-6" textAnchor="middle" className="cma-map__scale-label">1 km</text>
        </g>
      </svg>
      <figcaption>
        <span><i className="cma-legend cma-legend--subject" />Bất động sản được so sánh</span>
        <span><i className="cma-legend cma-legend--comp" />Tin so sánh được chọn</span>
        {comps.some(({ included }) => !included) ? <span><i className="cma-legend cma-legend--excluded" />Đã loại</span> : null}
        <small>Vị trí ước lượng theo trung tâm phường; hồ sơ chưa có tọa độ thửa đất. Vòng tròn: bán kính 2 km.</small>
        {missing.length ? <small>Chưa có vị trí: {missing.map(({ number }) => `#${number}`).join(', ')}</small> : null}
      </figcaption>
    </figure>
  )
}

function unitPrice(comp) {
  return comp.area?.value > 0 && Number.isFinite(comp.adjustedPrice) ? comp.adjustedPrice / comp.area.value : null
}

function IdLine({ propertyId, listingId }) {
  return (
    <span className="cma-ids">
      <span>Mã định danh BĐS <b>{propertyId ?? 'Chưa có'}</b></span>
      <span>Mã rao bán <b>{listingId ?? 'Chưa cấp'}</b></span>
    </span>
  )
}

function StatGrid({ stats }) {
  return (
    <dl className="cma-doc-stats">
      <div><dt>Thấp nhất</dt><dd>{formatVnd(stats.low)}</dd></div>
      <div><dt>Trung vị</dt><dd>{formatVnd(stats.median)}</dd></div>
      <div><dt>Trung bình</dt><dd>{formatVnd(stats.average)}</dd></div>
      <div><dt>Cao nhất</dt><dd>{formatVnd(stats.high)}</dd></div>
    </dl>
  )
}

function TextBlock({ content }) {
  return <div className="cma-doc-text">{String(content).split('\n').map((line, index) => (line ? <p key={index}>{line}</p> : <br key={index} />))}</div>
}

function PageBody({ page, snapshot }) {
  const { subject, stats, found, range } = snapshot
  const comps = page.items ?? snapshot.comps
  const offset = page.offset ?? 0
  switch (page.key) {
    case 'cover':
      // The cover map shows every selected comparable, not one chunk.
      return (
        <div className={`cma-cover is-${snapshot.design.cover}`}>
          <div className="cma-cover__copy">
            <span className="cma-doc-kicker">{page.content}</span>
            <h2>{snapshot.title}</h2>
            <p>{subject.title}<br />{formatLocation(subject.location)}</p>
            <IdLine propertyId={subject.propertyId} listingId={subject.listingId} />
            <dl>
              <div><dt>Dành cho</dt><dd>{snapshot.reportFor || 'Chưa nhập'}</dd></div>
              <div><dt>Môi giới</dt><dd>{snapshot.agent.name} · {snapshot.agent.organization}</dd></div>
              <div><dt>Phiên bản</dt><dd className="cma-mono">v{snapshot.version} · {formatDateTime(snapshot.publishedAt)}</dd></div>
            </dl>
          </div>
          <div className="cma-cover__visual">
            {snapshot.design.cover === 'photo' ? <PhotoPlaceholder label="Chưa có ảnh Bất động sản" /> : null}
            {snapshot.design.cover === 'map' ? <CmaMap subject={subject} comps={snapshot.comps} compact /> : null}
            {snapshot.design.cover === 'plain' ? <div className="cma-cover__plain" aria-hidden="true">NCTT</div> : null}
          </div>
        </div>
      )
    case 'map':
      return <CmaMap subject={subject} comps={comps} />
    case 'summary':
      return (
        <div className="cma-table-wrap">
          <table className="cma-doc-table">
            <thead><tr><th>#</th><th>Tin so sánh</th><th>Trạng thái</th><th>Loại giá</th><th className="is-num">Giá sau điều chỉnh</th><th className="is-num">Diện tích</th><th className="is-num">₫/m²</th><th className="is-num">Khoảng cách</th></tr></thead>
            <tbody>
              {comps.map((comp, index) => (
                <tr key={comp.id}>
                  <td>{offset + index + 1}</td>
                  <td><strong>{comp.title}</strong><small className="cma-mono">{comp.id}</small></td>
                  <td>{comp.status}</td>
                  <td>{comp.price.label}</td>
                  <td className="is-num">{formatVnd(comp.adjustedPrice)}</td>
                  <td className="is-num">{comp.area ? `${comp.area.value} m²` : 'Chưa có'}</td>
                  <td className="is-num">{comp.propertyType === subject.propertyType ? formatVnd(unitPrice(comp)) : 'Khác loại hình'}</td>
                  <td className="is-num">{formatKm(comp.distanceKm)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'listings':
      return (
        <div className="cma-doc-listings">
          {comps.map((comp, index) => (
            <article key={comp.id}>
              <PhotoPlaceholder compact />
              <div>
                <h3><span className="cma-num">{offset + index + 1}</span>{comp.title}</h3>
                <p>{formatLocation(comp.location)}</p>
                <IdLine propertyId={comp.propertyId} listingId={comp.id} />
                <p>{comp.propertyType} · {comp.area ? `${comp.area.value} m²` : 'Chưa có diện tích'} · {comp.bedrooms ? `${comp.bedrooms} phòng ngủ` : 'Chưa có số phòng'}</p>
                <p>Trạng thái: <b>{comp.status}</b>{comp.endedOn ? ` · kết thúc ${formatDate(comp.endedOn)}` : ''}</p>
                {comp.transactionResult ? <p>Giá giao dịch <b>{formatVnd(comp.transactionResult.transactionValue.value)}</b> · bản ghi <span className="cma-mono">{comp.transactionResult.id}</span> · hợp đồng {formatDate(comp.transactionResult.contractDate)}</p> : null}
                <p>{comp.transactionResult ? 'Giá chào cuối' : comp.price.label} <b>{formatVnd(comp.askingPrice)}</b></p>
                <small>Nguồn: {comp.source}{comp.sourceKey ? ` · ${comp.sourceKey}` : ''}</small>
                {comp.note ? <p className="cma-doc-note">Ghi chú: {comp.note}</p> : null}
              </div>
            </article>
          ))}
        </div>
      )
    case 'subject':
      return (
        <div className="cma-doc-subject">
          <PhotoPlaceholder label="Chưa có ảnh Bất động sản" />
          <dl className="cma-doc-facts">
            <div><dt>Bất động sản</dt><dd>{subject.title}</dd></div>
            <div><dt>Địa điểm</dt><dd>{formatLocation(subject.location)}</dd></div>
            <div><dt>Mã định danh BĐS</dt><dd className="cma-mono">{subject.propertyId}</dd></div>
            <div><dt>Mã rao bán</dt><dd className="cma-mono">{subject.listingId ?? 'Chưa cấp'}</dd></div>
            <div><dt>Loại hình</dt><dd>{subject.propertyType ?? 'Chưa có dữ liệu'}</dd></div>
            <div><dt>Diện tích</dt><dd>{subject.area ? `${subject.area.value} m²${subject.areaSource === 'manual' ? ' (Môi giới nhập)' : ''}` : 'Chưa có dữ liệu'}</dd></div>
            <div><dt>Số phòng ngủ</dt><dd>{subject.bedrooms ?? 'Chưa có dữ liệu'}</dd></div>
            <div><dt>Giấy chứng nhận</dt><dd>{subject.certificateStatus ?? 'Chưa có dữ liệu'}</dd></div>
            <div><dt>Giá chào hiện tại</dt><dd>{subject.askingPrice ? formatVnd(subject.askingPrice) : 'Chưa có Tin bán'}</dd></div>
            <div><dt>Trạng thái Tin bán</dt><dd>{subject.listingStatus ?? 'Chưa có Tin bán'}</dd></div>
          </dl>
        </div>
      )
    case 'adjustments':
      return snapshot.comps.some(({ adjustments }) => adjustments.length) ? (
        <div className="cma-doc-adjustments">
          {comps.map((comp, index) => (
            <section key={comp.id}>
              <h3><span className="cma-num">{offset + index + 1}</span>{comp.title}</h3>
              <table className="cma-doc-table">
                <tbody>
                  <tr><td>{comp.price.label} (gốc)</td><td className="is-num">{formatVnd(comp.price.value)}</td></tr>
                  {comp.adjustments.map((item) => (
                    <tr key={item.id}><td>{item.amount >= 0 ? 'Tăng' : 'Giảm'}: {item.reason}</td><td className="is-num">{item.amount >= 0 ? '+' : '−'}{formatVnd(Math.abs(item.amount))}</td></tr>
                  ))}
                  <tr className="is-total"><td>Giá sau điều chỉnh</td><td className="is-num">{formatVnd(comp.adjustedPrice)}</td></tr>
                </tbody>
              </table>
            </section>
          ))}
        </div>
      ) : <p className="cma-doc-empty">Môi giới chưa ghi nhận điều chỉnh nào; giá so sánh giữ nguyên giá gốc.</p>
    case 'statistics':
      return (
        <div className="cma-doc-statistics">
          <section>
            <h3>Toàn bộ kết quả tìm thấy ({found.total})</h3>
            <ul className="cma-doc-status">
              {Object.entries(found.statusCounts).map(([status, count]) => <li key={status}><span>{status}</span><b>{count}</b></li>)}
            </ul>
          </section>
          <section>
            <h3>Tin được chọn ({stats.total}) · giá sau điều chỉnh</h3>
            <StatGrid stats={stats.prices} />
            <p>{stats.transactionCount} giá giao dịch · {stats.askingCount} giá chào{stats.missingPriceCount ? ` · ${stats.missingPriceCount} chưa có giá` : ''}</p>
          </section>
          <section>
            <h3>Đơn giá/m² ({stats.unitPrices.count} tin cùng loại hình {subject.propertyType})</h3>
            <StatGrid stats={stats.unitPrices} />
            {stats.unitPriceExcluded ? <p>{stats.unitPriceExcluded} tin khác loại hình hoặc thiếu diện tích không tính đơn giá.</p> : null}
          </section>
          <p>{stats.adjustedComparables} tin có điều chỉnh · {stats.adjustmentLines} khoản điều chỉnh.</p>
        </div>
      )
    case 'suggested-price':
      return (
        <div className="cma-doc-range">
          <div className="cma-doc-range__value">
            <span>{range.final.mode === 'custom' ? 'Khoảng giá Môi giới đề xuất' : 'Khoảng giá chào đề xuất'}</span>
            <strong>{range.final.low ? `${formatVnd(range.final.low)} – ${formatVnd(range.final.high)}` : 'Chưa đủ dữ liệu'}</strong>
          </div>
          <p><b>Cơ sở tính:</b> {range.method}</p>
          {range.computed.low ? <p>Khoảng tính toán: {formatVnd(range.computed.low)} – {formatVnd(range.computed.high)} từ {range.computed.basisCount} tin; diện tích chủ thể {subject.area?.value} m².</p> : <p>{range.computed.reason}</p>}
          {range.final.mode === 'custom' ? <p>Môi giới đã điều chỉnh khoảng giá so với kết quả tính toán.</p> : null}
          {range.final.comment ? <p className="cma-doc-note">Nhận xét của Môi giới: {range.final.comment}</p> : null}
        </div>
      )
    case 'online-valuation':
      return <p className="cma-doc-empty">Chưa kết nối dịch vụ định giá trực tuyến. HNRE không hiển thị ước tính tự động nào trên trang này.</p>
    case 'time-to-sell':
      return snapshot.timeToSell.rows.length ? (
        <div>
          <table className="cma-doc-table">
            <thead><tr><th>Tin so sánh</th><th>Trạng thái</th><th className="is-num">Số ngày từ đăng đến kết thúc</th></tr></thead>
            <tbody>{snapshot.timeToSell.rows.map((row) => <tr key={row.id}><td>{row.title}</td><td>{row.status}</td><td className="is-num">{row.days}</td></tr>)}</tbody>
          </table>
          {snapshot.timeToSell.days.count ? <p>Trung vị với tin đã giao dịch: {Math.round(snapshot.timeToSell.days.median)} ngày ({snapshot.timeToSell.days.count} tin).</p> : null}
        </div>
      ) : <p className="cma-doc-empty">Các tin được chọn chưa có đủ ngày đăng và ngày kết thúc để tính thời gian bán.</p>
    case 'net-sheet':
      return <><TextBlock content={page.content} /><p className="cma-doc-empty">HNRE không tính thuế, phí hay số tiền nhận ròng theo quy định. Trang chỉ chứa nội dung Môi giới tự nhập.</p></>
    default:
      return <TextBlock content={page.content} />
  }
}

function ReportPage({ page, snapshot, number, total }) {
  return (
    <section className="cma-doc-page" aria-label={`Trang ${number}: ${page.title}`}>
      <header className="cma-doc-page__header">
        <span>HNRE · Báo cáo nghiên cứu thị trường</span>
        <span className="cma-mono">{snapshot.reportId} · v{snapshot.version}</span>
      </header>
      {page.key !== 'cover' ? <h2 className="cma-doc-page__title">{page.title}{page.continued ? ' (tiếp)' : ''}{page.isTemplate ? <em>Nội dung soạn sẵn</em> : null}</h2> : null}
      <div className="cma-doc-page__body"><PageBody page={page} snapshot={snapshot} /></div>
      <footer className="cma-doc-page__footer">
        <span>{DISCLAIMER} Dữ liệu đến {formatDate(snapshot.dataAsOf)}.</span>
        <span className="cma-mono">{number}/{total}</span>
      </footer>
    </section>
  )
}

/** Renders every sheet, or only `pageIndex` (an index into layoutPages). */
export function CmaReportDocument({ snapshot, pageIndex = null }) {
  const sheets = layoutPages(snapshot)
  const shown = pageIndex === null ? sheets.map((page, index) => ({ page, index })) : [{ page: sheets[pageIndex], index: pageIndex }]
  return (
    <div className={`cma-doc cma-doc--${snapshot.design.theme} cma-doc--font-${snapshot.design.font}`}>
      {shown.filter(({ page }) => page).map(({ page, index }) => (
        <ReportPage key={`${page.key}-${index}`} page={page} snapshot={snapshot} number={index + 1} total={sheets.length} />
      ))}
    </div>
  )
}

