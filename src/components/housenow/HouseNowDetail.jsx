import { useEffect, useState } from 'react'
import {
  Bathtub,
  Bed,
  Buildings,
  ChatCircleDots,
  Compass,
  Couch,
  FileText,
  House,
  Phone,
  Ruler,
  SealCheck,
  StarFour,
  Stack,
  X,
} from '@phosphor-icons/react'
import { HouseNowHeader } from './HouseNowShell.jsx'
import { useListingMedia } from './houseNowMedia.js'
import '../../styles/housenow.css'

// HouseNow public listing detail (apartment), cloned from the HouseNow client: gallery, price,
// title, address, Mô tả, Chi tiết, broker card. The only addition is the "Đã xác thực quyền đại
// diện" badge beside the title, shown once the Người bán confirmed the Môi giới on HNRE.

const VN_DATE = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' })
const VN_DATETIME = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' })

function roundedCurrency(value) {
  if (value >= 1e9) return `${(value / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`
  return `${(value / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu`
}

function onlyDate(value) {
  return VN_DATE.format(new Date(value.length === 10 ? `${value}T00:00:00+07:00` : value))
}

function VerificationSheet({ verification, broker, onClose }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="hn-sheet-backdrop hn-sheet-backdrop--dialog" onClick={onClose}>
      <div className="hn-sheet hn-verify-sheet" role="dialog" aria-modal="true" aria-labelledby="hn-verify-title" onClick={(event) => event.stopPropagation()} data-testid="hn-verification-drawer">
        <span className="hn-sheet__handle" aria-hidden="true" />
        <button type="button" className="hn-icon-button hn-verify-sheet__close" onClick={onClose} aria-label="Đóng"><X size={20} /></button>
        <div className="hn-verify-sheet__title" id="hn-verify-title"><SealCheck size={24} weight="fill" aria-hidden="true" /><span>Thông tin xác thực</span></div>
        <ul className="hn-verify-sheet__points">
          <li><StarFour size={20} weight="fill" aria-hidden="true" /><p><span>Người bán</span> đã xác nhận Môi giới {broker.maskedName} được đại diện cho tin đăng này.</p></li>
        </ul>
        <dl className="hn-verify-sheet__facts">
          <div><dt>Mã định danh Bất động sản (NPID)</dt><dd>{verification.propertyId}</dd></div>
          <div><dt>Hệ thống ghi nhận</dt><dd>{verification.recordedBy}</dd></div>
          <div><dt>Thời gian xác nhận</dt><dd>{VN_DATETIME.format(new Date(verification.confirmedAt))}</dd></div>
          <div><dt>Thời hạn hiệu lực</dt><dd>{onlyDate(verification.startsOn)} – {onlyDate(verification.expiresOn)}</dd></div>
        </dl>
        <p className="hn-verify-sheet__note">Thông tin này chỉ xác thực quyền đại diện của Môi giới cho tin đăng.</p>
        <button type="button" className="hn-button hn-button--secondary hn-button--block" onClick={onClose}>Đã hiểu!</button>
      </div>
    </div>
  )
}

function DetailCell({ icon: Icon, label, value }) {
  return (
    <div className="hn-detail-cell">
      <span>{label}</span>
      <p><Icon size={24} weight="duotone" aria-hidden="true" /><b>{value || '--'}</b></p>
    </div>
  )
}

function SectionTitle({ children }) {
  return <h2 className="hn-section-title"><i aria-hidden="true" />{children}</h2>
}

/**
 * @param {{
 *   listing: { id: string, content: Record<string, any>, broker: { maskedName: string, organization: string },
 *     postedAt: string, verification: null | Record<string, string> },
 *   onNavigate: (hash: string) => void,
 *   onReset: () => void,
 * }} props
 */
export default function HouseNowDetail({ listing, onNavigate, onReset }) {
  const [open, setOpen] = useState(false)
  const [photoIndex, setPhotoIndex] = useState(0)
  const { content, broker, verification } = listing
  const { photos, video } = useListingMedia(listing.id)
  const cover = photos[photoIndex] ?? photos[0]
  const bedrooms = content.bedroomLabel ?? (content.bedrooms ? `${content.bedrooms} PN` : null)
  // A field the Người bán chose not to make public is absent from the content.
  const title = content.title ?? 'Căn hộ chung cư'
  const hasPrice = content.askingPrice !== undefined
  const area = content.area !== undefined ? `${content.area} m²` : null

  return (
    <div className="hn-app hn-app--site">
      <HouseNowHeader onNavigate={onNavigate} onReset={onReset} />
      <main className="hn-detail" data-testid="hn-listing-detail">
        <nav className="hn-breadcrumbs" aria-label="Đường dẫn">
          <a href="#/housenow">HouseNow</a><span>›</span><span>Căn hộ chung cư</span><span>›</span>{content.project ? <><span>{content.project}</span><span>›</span></> : null}<span aria-current="page">{title}</span>
        </nav>
        <div className="hn-detail__grid">
          <div className="hn-detail__main">
            <div className="hn-gallery">
              {cover ? <img src={cover.src} alt={`${title} - ảnh ${photoIndex + 1}`} /> : <div className="hn-gallery__empty"><House size={56} weight="duotone" aria-hidden="true" /></div>}
            </div>
            {photos.length > 1 ? (
              <ul className="hn-gallery__thumbs">
                {photos.map((photo, index) => (
                  <li key={photo.src}><button type="button" className={index === photoIndex ? 'is-active' : ''} onClick={() => setPhotoIndex(index)} aria-label={`Ảnh ${index + 1}`}><img src={photo.src} alt="" /></button></li>
                ))}
              </ul>
            ) : null}
            {video ? <video className="hn-gallery__video" src={video.src} controls playsInline preload="metadata" aria-label="Xem chi tiết video" /> : null}

            <section className="hn-general">
              <div className="hn-general__price-row">
                <div>
                  <span className="hn-price" data-testid="hn-detail-price">{hasPrice ? roundedCurrency(content.askingPrice) : 'Giá thỏa thuận'}</span>
                  {hasPrice && area ? <b className="hn-price-per">~{(content.askingPrice / content.area / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu/m²</b> : null}
                </div>
                <ul className="hn-chips">
                  <li><Bed size={20} aria-hidden="true" />{bedrooms ?? '--'}</li>
                  <li><Bathtub size={20} aria-hidden="true" />{content.bathroomCount ? `${content.bathroomCount} WC` : '--'}</li>
                  <li><Ruler size={20} aria-hidden="true" />{area ?? '--'}</li>
                </ul>
              </div>
              <div className="hn-title-row">
                <h1 data-testid="hn-detail-title">{title}</h1>
                {verification ? (
                  <button type="button" className="hn-verified-tag" onClick={() => setOpen(true)} data-testid="hn-verified-badge">
                    <SealCheck size={16} weight="fill" aria-hidden="true" /><span>Đã xác thực quyền đại diện</span>
                  </button>
                ) : null}
              </div>
              <div className="hn-general__meta">
                {content.address ? <p>{content.address}</p> : null}
                <span>Đăng ngày {onlyDate(listing.postedAt)}</span>
              </div>
            </section>

            {content.description ? (
              <section className="hn-content-item">
                <SectionTitle>Mô tả</SectionTitle>
                <p className="hn-description">{content.description}</p>
              </section>
            ) : null}

            <section className="hn-content-item">
              <SectionTitle>Chi tiết</SectionTitle>
              <div className="hn-detail-group">
                <DetailCell icon={Bed} label="Phòng ngủ" value={bedrooms} />
                <DetailCell icon={Bathtub} label="Số phòng tắm / WC" value={content.bathroomCount} />
                <DetailCell icon={Ruler} label="Diện tích thông thuỷ" value={area} />
              </div>
              <hr />
              <div className="hn-detail-group">
                <DetailCell icon={Stack} label="Tầng" value={content.floor} />
                <DetailCell icon={Compass} label="Hướng cửa chính" value={content.mainEntranceDirection} />
                <DetailCell icon={Compass} label="Hướng ban công" value={content.balconyDirection} />
                <DetailCell icon={Couch} label="Nội thất" value={content.furnishedStatus} />
                <DetailCell icon={Buildings} label="Toà/Tháp" value={content.tower} />
                <DetailCell icon={House} label="Mã căn" value={content.unitCode} />
              </div>
              <hr />
              <div className="hn-detail-group">
                <DetailCell icon={House} label="Tình trạng bđs" value={content.handoverStatus} />
                <DetailCell icon={FileText} label="Giấy tờ pháp lý" value={content.paperworkStatus} />
              </div>
            </section>
          </div>

          <aside className="hn-detail__side">
            <h2 className="hn-section-title hn-section-title--mobile"><i aria-hidden="true" />Môi giới đăng tin</h2>
            <div className="hn-agent-card">
              <div className="hn-agent-card__cover" />
              <div className="hn-agent-card__body">
                <div className="hn-agent-card__avatar" aria-hidden="true">{broker.maskedName.slice(0, 1)}</div>
                <b>{broker.maskedName}</b>
                <p>{broker.organization}</p>
                <p className="hn-agent-card__hint">Liên hệ ngay với môi giới để được tư vấn</p>
                <div className="hn-agent-card__actions">
                  <button type="button" className="hn-button hn-button--primary hn-button--block">
                    <Phone size={20} weight="fill" aria-hidden="true" />Gọi môi giới
                  </button>
                  <button type="button" className="hn-button hn-button--zalo hn-button--block"><ChatCircleDots size={20} weight="fill" aria-hidden="true" />Liên hệ qua Zalo</button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
      {open && verification ? <VerificationSheet verification={verification} broker={broker} onClose={() => setOpen(false)} /> : null}
    </div>
  )
}
