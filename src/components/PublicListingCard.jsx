import { listingPhoto } from '../demo/v5Data.js'
import { useListingMedia } from './housenow/houseNowMedia.js'
import { Buildings, Database, House, MapPin, ShieldCheck, Sparkle } from '@phosphor-icons/react'

export function PublicListingCard({ listing }) {
  const TypeIcon = listing.propertyType === 'Căn hộ chung cư' ? Buildings : House
  // A Tin bán linked from HouseNow shows the photos the Môi giới uploaded there.
  const { photos } = useListingMedia(listing.source?.recordId)
  const features = [
    listing.areaLabel ? `Diện tích ${listing.areaLabel} (nguồn chưa ghi loại diện tích)` : null,
    Number.isFinite(listing.bedrooms) ? `${listing.bedrooms} phòng ngủ` : null,
  ].filter(Boolean)
  return (
    <article className={`landing-v5-listing-card${listing.isPrimary ? ' is-primary' : ''}`} data-testid={`public-listing-${listing.listingId ?? listing.key}`}>
      <header>
        <div>
          {listing.isPrimary ? <span className="landing-v5-primary-label"><Sparkle weight="fill" aria-hidden="true" /> Phú Thượng · hồ sơ chính</span> : <span className="landing-v5-listing-kind">Tin bán công khai</span>}
          <span className="landing-v5-property-type">{listing.propertyType}{listing.status ? ` · ${listing.status}` : ''}</span>
        </div>
        <ShieldCheck weight="duotone" aria-label="Dữ liệu công khai có nguồn" />
      </header>

      {listing.propertyId
        ? <img className="landing-v5-listing-photo" src={photos[0]?.src ?? listingPhoto(listing.propertyId)} alt={listing.title} loading="lazy" />
        : <div className="landing-v5-listing-media" aria-hidden="true"><TypeIcon weight="duotone" /></div>}

      <div className="landing-v5-listing-content">
        <h3>{listing.title}</h3>
        <p><MapPin aria-hidden="true" /> <span>{listing.location}</span></p>
        <strong className="landing-v5-price">{listing.askingPriceDisplay}</strong>
        {features.length ? <ul className="landing-v5-listing-features" aria-label="Đặc điểm có trong nguồn">{features.map((feature) => <li key={feature}>{feature}</li>)}</ul> : null}
      </div>

      <dl className="landing-v5-identifiers" aria-label="Định danh công khai">
        <div><dt>Mã định danh BĐS</dt><dd>{listing.propertyId ?? 'Chưa cấp'}</dd></div>
        <div><dt>Mã rao bán</dt><dd>{listing.listingId ?? 'Chưa cấp'}</dd></div>
      </dl>

      <div className="landing-v5-provenance">
        <span><Database aria-hidden="true" /> Nguồn dữ liệu</span>
        <dl>
          <div><dt>Nguồn</dt><dd>{listing.source.name}</dd></div>
          <div><dt>Mã tin đăng</dt><dd>{listing.source.recordId}</dd></div>
          <div><dt>Thời gian cập nhật</dt><dd>{listing.source.updatedAt}</dd></div>
        </dl>
      </div>

      <p className="landing-v5-listing-scope">
        {listing.isPrimary
          ? 'Hành trình giao dịch mở qua tài khoản hội viên.'
          : 'Tin bán công khai · chưa có hành trình giao dịch.'}
      </p>
    </article>
  )
}

export default PublicListingCard
