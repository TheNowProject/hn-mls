import { ArrowCounterClockwise, Plus } from '@phosphor-icons/react'
import { useListingMedia } from './houseNowMedia.js'

function shortPrice(value) {
  return value >= 1e9 ? `${(value / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ` : `${(value / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu`
}

/**
 * The Môi giới's HouseNow listings, the landing for "Quản lý bất động sản".
 * @param {{ listings: { id: string, content: Record<string, any>, propertyId?: string, verified?: boolean, representationStatus?: string }[],
 *   onNavigate: (hash: string) => void, onReset: () => void }} props
 */
function ListingThumb({ listingId }) {
  const { photos } = useListingMedia(listingId)
  return <span className="hn-mine__thumb">{photos[0] ? <img src={photos[0].src} alt="" /> : null}</span>
}

export function HouseNowMyListings({ listings, onNavigate, onReset }) {
  return (
    <div className="hn-app hn-app--site">
      <HouseNowHeader onNavigate={onNavigate} onReset={onReset} />
      <main className="hn-mine" data-testid="hn-my-listings">
        <h1 className="hn-section-title"><i aria-hidden="true" />Bất động sản của tôi</h1>
        {listings.length === 0 ? (
          <div className="hn-mine__empty">
            <p>Bạn chưa có tin đăng nào.</p>
            <button type="button" className="hn-button hn-button--primary" onClick={() => onNavigate('#/housenow/dang-tin')}><Plus size={20} weight="bold" aria-hidden="true" />Đăng tin</button>
          </div>
        ) : (
          <ul className="hn-mine__list">
            {listings.map((listing) => (
              <li key={listing.id}>
                <a href={`#/housenow/tin/${listing.id}`} className="hn-mine__card">
                  <ListingThumb listingId={listing.id} />
                  <span className="hn-mine__body">
                    <strong>{listing.content.title ?? 'Căn hộ chung cư'}</strong>
                    <span className="hn-mine__price">{listing.content.askingPrice !== undefined ? shortPrice(listing.content.askingPrice) : 'Giá thỏa thuận'} · {listing.content.area !== undefined ? `${listing.content.area} m²` : '--'}</span>
                    <span className="hn-mine__meta">{listing.id}{listing.propertyId ? ` · ${listing.propertyId}` : ''}</span>
                    {listing.propertyId ? (
                      <span className={`hn-pill ${listing.verified ? 'hn-pill--verified' : 'hn-pill--pending'}`}>
                        {listing.verified ? 'Đã xác thực quyền đại diện' : 'Chờ xác nhận quyền đại diện'}
                      </span>
                    ) : null}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}

/** HouseNow public header: logo, "Đăng tin", and the reset for the shared HouseNow ↔ HNRE flow. */
export function HouseNowHeader({ onNavigate, onReset }) {
  return (
    <header className="hn-site-header">
      <a className="hn-logo" href="#/housenow" aria-label="HouseNow">
        <img src="/assets/demo/housenow-icon.png" alt="" />
        <span>HouseNow</span>
      </a>
      <nav aria-label="HouseNow">
        <button type="button" className="hn-button hn-button--ghost hn-button--sm" onClick={onReset} data-testid="hn-reset">
          <ArrowCounterClockwise size={18} aria-hidden="true" />Đặt lại từ đầu
        </button>
        <button type="button" className="hn-button hn-button--primary hn-button--sm" onClick={() => onNavigate('#/housenow/dang-tin')}>
          <Plus size={18} weight="bold" aria-hidden="true" />Đăng tin
        </button>
      </nav>
    </header>
  )
}
