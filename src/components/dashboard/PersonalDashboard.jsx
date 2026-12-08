import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Bell, Info, LockKey, MagnifyingGlass, SignOut, X } from '@phosphor-icons/react'
import BrandMark from '../BrandMark.jsx'
import { loadReports } from '../../demo/cmaStore.js'
import { guidesFor } from '../../demo/dashboardGuides.js'
import {
  DASHBOARD_STORAGE_KEY,
  KNOWN_DISTRICTS,
  accountData,
  buyerCases,
  buyerInventory,
  restoreDashboardStore,
  sellerCases,
} from '../../demo/personalDashboard.js'
import BuyerDashboard from './BuyerDashboard.jsx'
import SellerDashboard from './SellerDashboard.jsx'
import { EmptyState } from './DashboardParts.jsx'
import { DASHBOARD_HASH, areaArticle, districtSlug, formatBillions, formatDate, formatLocation, normalizeText } from './dashboardFormat.js'
import '../../styles/landing.css'
import '../../styles/dashboard.css'

function initialStore() {
  try {
    return restoreDashboardStore(window.localStorage.getItem(DASHBOARD_STORAGE_KEY))
  } catch {
    return { ...restoreDashboardStore(null), error: 'Trình duyệt không cho đọc dữ liệu cá nhân đã lưu; thay đổi chỉ giữ trong phiên này.' }
  }
}

function ArticleView({ article, onBack, onOpenListing }) {
  return (
    <article className="landing-portal-panel dash-article" data-testid="dash-article">
      <button type="button" className="dash-back" onClick={onBack}><ArrowLeft aria-hidden="true" /> Tổng quan của tôi</button>
      <span className="dash-eyebrow">{article.type}{article.illustrative ? ' · Nội dung minh họa' : ''}</span>
      <h1>{article.title}</h1>
      {article.thumbnail ? <img className="dash-article__hero" src={article.thumbnail} alt="" /> : null}
      <p className="dash-article__meta">{article.source}{article.date ? ` · ${formatDate(article.date)}` : ''}</p>
      <p className="dash-article__lede">{article.summary}</p>
      {article.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      {article.listings?.length ? (
        <ul className="dash-article__list">
          {article.listings.map((listing) => (
            <li key={listing.id}>
              {onOpenListing ? <button type="button" className="dash-link" onClick={() => onOpenListing(listing)}>{listing.title}</button> : <strong>{listing.title}</strong>}
              <span>{formatLocation(listing.location)} · {formatBillions(listing.askingPrice.value)} · <span className="landing-portal-mono">{listing.id}</span></span>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  )
}

function initials(name) {
  const parts = String(name ?? '').split(/\s+/).filter(Boolean)
  return [parts[0], parts.length > 1 ? parts.at(-1) : null].filter(Boolean).map((part) => part[0]).join('').toLocaleUpperCase('vi')
}

/**
 * “Tổng quan của tôi” for Người mua and Người bán. `path` is the hash after `#/tong-quan/`, for
 * example `tin-ban?gia=7-10`. Business data comes only from the role projections and public
 * listings passed in; personal data comes from the dashboard store.
 */
export default function PersonalDashboard({
  account,
  role,
  caseProjections,
  publicListings,
  unreadCount,
  path = '',
  onNavigate,
  onLogout,
}) {
  const [{ store, error }, setStoreState] = useState(initialStore)
  const [reports] = useState(loadReports)
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const noticeTimer = useRef(0)
  const storeRef = useRef(store)
  const [pathPart, queryPart = ''] = path.split('?')
  const segments = pathPart.split('/').filter(Boolean)
  const params = useMemo(() => new URLSearchParams(queryPart), [queryPart])
  const data = accountData(store, account.username)
  const inventory = useMemo(() => buyerInventory(publicListings), [publicListings])

  useEffect(() => {
    try {
      window.localStorage.setItem(DASHBOARD_STORAGE_KEY, JSON.stringify(store))
    } catch {
      // The dashboard stays usable when storage is denied; changes then last for this page only.
    }
  }, [store])

  useEffect(() => () => window.clearTimeout(noticeTimer.current), [])

  /** Applies one store change; `message` is announced only when the change was accepted. */
  function update(change, message) {
    const next = change(storeRef.current)
    if (next === storeRef.current) return false
    storeRef.current = next
    setStoreState((current) => ({ ...current, store: next }))
    if (message) {
      window.clearTimeout(noticeTimer.current)
      setNotice(message)
      noticeTimer.current = window.setTimeout(() => setNotice(''), 4000)
    }
    return true
  }

  function go(sub = '') {
    onNavigate(sub ? `${DASHBOARD_HASH}/${sub}` : DASHBOARD_HASH)
  }

  const searchResults = useMemo(() => {
    const needle = normalizeText(query).trim()
    if (!needle) return []
    const items = role.id === 'buyer'
      ? [
        ...inventory.map((listing) => ({
          key: listing.id,
          label: listing.title,
          sub: `Tin bán · ${listing.id} · ${formatLocation(listing.location)}`,
          text: [listing.id, listing.propertyId, listing.title, formatLocation(listing.location)].join(' '),
          hash: `${DASHBOARD_HASH}/tin-ban/${listing.id}`,
        })),
        ...buyerCases(caseProjections).map(({ projection }) => ({
          key: projection.transaction.id,
          label: projection.property.label,
          sub: `Hồ sơ giao dịch · ${projection.transaction.id}`,
          text: [projection.transaction.id, projection.property.id, projection.property.label].join(' '),
          hash: `#/vai-tro/buyer/ho-so/${projection.transaction.id}`,
        })),
      ]
      : sellerCases(caseProjections).flatMap(({ projection }) => [
        {
          key: projection.property.id,
          label: projection.property.label,
          sub: `Bất động sản · ${projection.property.id}`,
          text: [projection.property.id, projection.property.label, formatLocation(projection.property.location)].join(' '),
          hash: `#/vai-tro/seller/ho-so/${projection.transaction?.id ?? projection.property.id}`,
        },
        projection.listing ? {
          key: projection.listing.id,
          label: projection.listing.title,
          sub: `Tin bán · ${projection.listing.id}`,
          text: [projection.listing.id, projection.listing.title].join(' '),
          hash: `${DASHBOARD_HASH}/tin-ban-cua-toi`,
        } : null,
        projection.transaction?.id ? {
          key: projection.transaction.id,
          label: projection.property.label,
          sub: `Giao dịch · ${projection.transaction.id}`,
          text: [projection.transaction.id, projection.property.label].join(' '),
          hash: `#/vai-tro/seller/ho-so/${projection.transaction.id}`,
        } : null,
      ].filter(Boolean))
    return items.filter((item) => normalizeText(item.text).includes(needle)).slice(0, 8)
  }, [caseProjections, inventory, query, role.id])

  const roleProps = { account, role, store, data, update, go, onNavigate, caseProjections, inventory, reports, segments, params }
  const isArticle = segments[0] === 'huong-dan'
  const article = isArticle
    ? guidesFor(role.id).find(({ id }) => id === segments[1])
      ?? (KNOWN_DISTRICTS.some((district) => districtSlug(district) === segments[1])
        ? areaArticle(KNOWN_DISTRICTS.find((district) => districtSlug(district) === segments[1]), inventory)
        : null)
    : null

  return (
    <div className="landing-v5 landing-portal dash" data-testid="personal-dashboard" data-role={role.id}>
      <header className="landing-v5-header">
        <div className="landing-v5-container landing-portal-header">
          <button className="landing-v5-brand" type="button" onClick={() => onNavigate('#/')} aria-label="Về trang chủ HNRE">
            <BrandMark inverse ariaLabel="HNRE" />
          </button>
          <nav aria-label="Điều hướng tài khoản">
            <a href="#/">Trang chủ</a>
            <a href={DASHBOARD_HASH} aria-current={!segments.length ? 'page' : undefined} data-testid="dash-nav-overview">Tổng quan của tôi</a>
          </nav>
          <div className="landing-portal-app-search dash-search">
            <form role="search" onSubmit={(event) => {
              event.preventDefault()
              if (searchResults[0]) {
                setQuery('')
                onNavigate(searchResults[0].hash)
              }
            }}>
              <label className="sr-only" htmlFor="dash-search">{role.id === 'buyer' ? 'Tìm Tin bán và hồ sơ được chia sẻ' : 'Tìm Bất động sản, Tin bán và Giao dịch của tôi'}</label>
              <input
                id="dash-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={role.id === 'buyer' ? 'Tìm Tin bán, hồ sơ được chia sẻ' : 'Tìm BĐS, Tin bán, Giao dịch của tôi'}
                autoComplete="off"
                data-testid="dash-search"
              />
              <MagnifyingGlass aria-hidden="true" />
            </form>
            {query.trim() ? (
              <div className="dash-search__results" data-testid="dash-search-results">
                {searchResults.length ? (
                  <ul>
                    {searchResults.map((item) => (
                      <li key={item.key}>
                        <button type="button" onClick={() => { setQuery(''); onNavigate(item.hash) }}>
                          <strong>{item.label}</strong><small>{item.sub}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : <p>Không có kết quả trong phạm vi tài khoản.</p>}
              </div>
            ) : null}
          </div>
          <div className="landing-portal-utilities">
            <button type="button" className="landing-portal-icon-button dash-bell" onClick={() => onNavigate(`#/vai-tro/${role.id}/thong-bao`)} aria-label={`Thông báo, ${unreadCount} chưa đọc`} title="Thông báo" data-testid="dash-notifications">
              <Bell aria-hidden="true" />
              {unreadCount ? <span className="landing-v5-unread" aria-hidden="true">{unreadCount}</span> : null}
            </button>
            <div className="landing-portal-session" data-testid="dash-account">
              <button type="button" className="landing-portal-session__workspace" onClick={() => go()} title={`Tổng quan của tôi · ${account.displayName} · ${role.label}`}>
                <span className="landing-portal-avatar" aria-hidden="true">{initials(account.displayName)}</span>
                <span className="landing-portal-session__name">
                  <strong>{account.displayName}</strong>
                  <small>{role.label} · {account.memberCode}</small>
                </span>
              </button>
              <button type="button" className="landing-portal-icon-button" onClick={onLogout} aria-label="Đăng xuất" title="Đăng xuất" data-testid="logout">
                <SignOut aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main id="dash-main" className="landing-v5-container dash-main" tabIndex="-1">
        {error ? <p className="dash-alert" role="alert" data-testid="dash-store-error"><Info aria-hidden="true" /> {error}</p> : null}
        {isArticle ? (article
          ? <ArticleView article={article} onBack={() => go()} onOpenListing={role.id === 'buyer' ? (listing) => go(`tin-ban/${listing.id}`) : null} />
          : <EmptyState icon={LockKey} title="Không tìm thấy nội dung" action={<button type="button" className="dash-button" onClick={() => go()}>Về Tổng quan của tôi</button>}>Bài viết không tồn tại hoặc không dành cho tài khoản này.</EmptyState>)
          : role.id === 'buyer' ? <BuyerDashboard {...roleProps} /> : <SellerDashboard {...roleProps} />}
      </main>

      {notice ? (
        <div className="landing-portal-toast" role="status" data-testid="dash-notice">
          <Info weight="fill" aria-hidden="true" />
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Đóng thông báo"><X aria-hidden="true" /></button>
        </div>
      ) : null}

      <footer className="landing-v5-footer">
        <div className="landing-v5-container">
          <BrandMark compact ariaLabel="HNRE" />
          <p>Dữ liệu trên trang là dữ liệu mô phỏng của bản demo HNRE.</p>
          <button type="button" onClick={() => window.scrollTo({ top: 0 })}>Về đầu trang</button>
        </div>
      </footer>
    </div>
  )
}
