import { useEffect, useRef, useState } from 'react'
import { FilePdf, Globe, Printer } from '@phosphor-icons/react'
import BrandMark from '../BrandMark.jsx'
import { formatDateTime } from '../../demo/cma.js'
import { loadReports, recordLiveView } from '../../demo/cmaStore.js'
import { CmaReportDocument } from './CmaReport.jsx'
import '../../styles/cma.css'

// Client-facing views of one published version. Both read the same frozen snapshot, so the
// Live page and the PDF always carry the same numbers and page order.
export default function CmaPublicView({ kind, reportId, version }) {
  const [entry] = useState(() => loadReports().find(({ id }) => id === reportId)?.versions.find((item) => item.version === version) ?? null)
  const counted = useRef(false)

  useEffect(() => {
    if (kind !== 'live' || !entry || counted.current) return
    counted.current = true
    recordLiveView(reportId, version)
  }, [entry, kind, reportId, version])

  useEffect(() => {
    if (entry) document.title = `${entry.snapshot.title} · v${version} · HNRE`
  }, [entry, version])

  if (!entry) {
    return (
      <main className="cma-public cma-public--missing" data-testid="cma-public-missing">
        <BrandMark />
        <h1>Không mở được báo cáo</h1>
        <p>Không tìm thấy báo cáo <span className="cma-mono">{reportId} v{version}</span> trong môi trường demo này. Báo cáo demo được lưu trên trình duyệt đã lập báo cáo.</p>
        <a href="#/">Về trang chủ HNRE</a>
      </main>
    )
  }

  const { snapshot } = entry
  return (
    <div className={`cma-public cma-public--${kind}`} data-testid={`cma-public-${kind}`}>
      <header className="cma-public__bar">
        <BrandMark compact />
        <div>
          <strong>{snapshot.title}</strong>
          <span className="cma-mono">{snapshot.reportId} · v{snapshot.version} · xuất bản {formatDateTime(snapshot.publishedAt)}</span>
        </div>
        <nav>
          {kind === 'live'
            ? <a href={`#/cma/pdf/${reportId}/v${version}`}><FilePdf aria-hidden="true" />Bản PDF</a>
            : <>
              <a href={`#/cma/live/${reportId}/v${version}`}><Globe aria-hidden="true" />Bản Live</a>
              <button type="button" className="cma-primary" onClick={() => window.print()} data-testid="cma-print"><Printer aria-hidden="true" />Tải PDF</button>
            </>}
        </nav>
      </header>
      {kind === 'pdf' ? <p className="cma-public__hint">Bản in A4. “Tải PDF” mở hộp thoại in của trình duyệt; chọn “Lưu dưới dạng PDF”.</p> : null}
      <main className="cma-public__pages">
        <CmaReportDocument snapshot={snapshot} />
      </main>
    </div>
  )
}
