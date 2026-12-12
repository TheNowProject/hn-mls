import { useEffect, useRef, useState } from 'react'
import {
  ArrowCircleRight,
  ArrowsClockwise,
  CaretLeft,
  CaretRight,
  CheckCircle,
  CircleNotch,
  FrameCorners,
  House,
  VideoCamera,
  WarningCircle,
  X,
} from '@phosphor-icons/react'
import { saveHouseNowPosting } from '../../demo/houseNowPostings.js'
import { HouseNowHeader } from './HouseNowShell.jsx'
import { rememberPhotos } from './houseNowMedia.js'
import '../../styles/housenow.css'

// HouseNow "Thêm bất động sản" (Căn hộ chung cư), cloned from the HouseNow agent web-view:
// Bước 1 hình ảnh & video → Bước 2 thông tin BĐS → Bước 3 xác nhận đăng tin. The only addition is
// the optional NPID field; with an NPID, Hoàn tất also syncs the tin đăng to HNRE.

const STEP_SUBTITLES = {
  1: 'Bước 1: Đăng hình ảnh & video',
  2: 'Bước 2: Điền thông tin BĐS',
  3: 'Bước 3: Xác nhận đăng tin',
}
const MIN_PHOTOS = 4
const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const DIRECTIONS = ['Đông', 'Tây', 'Nam', 'Bắc', 'Đông Bắc', 'Đông Nam', 'Tây Bắc', 'Tây Nam']
const BALCONY_DIRECTIONS = [...DIRECTIONS, 'ĐB-TB', 'ĐB-ĐN', 'ĐN-TN', 'TB-TN', 'TB-ĐN', 'TN-ĐB']
const PROJECTS = [
  { name: 'Sun Grand City Thụy Khuê', address: '69B Thụy Khuê, Phường Tây Hồ, Hà Nội' },
  { name: 'Starlake Tây Hồ Tây', address: 'Khu đô thị Tây Hồ Tây, Phường Xuân Đỉnh, Hà Nội' },
  { name: 'Vinhomes Metropolis', address: '29 Liễu Giai, Phường Ngọc Hà, Hà Nội' },
  { name: 'Vinhomes Ocean Park', address: 'Xã Gia Lâm, Hà Nội' },
]
const SHEETS = {
  mainEntranceDirection: { title: 'Hướng cửa chính', options: DIRECTIONS, required: false },
  balconyDirection: { title: 'Hướng ban công', options: BALCONY_DIRECTIONS, required: true, message: 'Bạn cần nhập hướng ban công' },
  handoverStatus: { title: 'Tình trạng bất động sản', options: ['Đã bàn giao', 'Chưa bàn giao'], required: true, message: 'Bạn cần nhập tình trạng BĐS' },
  paperworkStatus: { title: 'Giấy tờ pháp lý', options: ['Văn bản thỏa thuận', 'Hợp đồng mua bán', 'Đã có sổ'], required: true, message: 'Bạn cần nhập giấy tờ pháp lý' },
  furnishedStatus: { title: 'Nội thất', options: ['Bàn giao thô', 'Cơ bản', 'Đầy đủ'], required: true, message: 'Bạn cần nhập tình trạng nội thất' },
}
const EMPTY_FORM = {
  title: '',
  description: '',
  project: '',
  address: '',
  unitCode: '',
  floor: '',
  tower: '',
  npid: '',
  bedroomCount: 'Studio',
  bathroomCount: '1',
  mainEntranceDirection: '',
  balconyDirection: '',
  handoverStatus: '',
  paperworkStatus: '',
  furnishedStatus: '',
  listPrice: '',
  usableArea: '',
}
const SYNC_DELAY_MS = 900

function digits(value) {
  return value.replace(/\D/g, '')
}

function formatThousands(value) {
  return value ? new Intl.NumberFormat('vi-VN').format(Number(value)) : ''
}

function pricePerArea(form) {
  const price = Number(form.listPrice)
  const area = Number(form.usableArea.replace(',', '.'))
  return price > 0 && area > 0 ? String(Math.round(price / area)) : ''
}

function formatBedroom(value) {
  return value === 'Studio' ? 'Studio' : `${value} PN`
}

function validate(form) {
  const errors = {}
  if (!form.title.trim()) errors.title = 'Bạn cần nhập tiêu đề tin đăng'
  if (!form.description.trim()) errors.description = 'Bạn cần nhập mô tả tin đăng'
  if (!form.project) errors.project = 'Bạn cần nhập dự án'
  for (const [key, sheet] of Object.entries(SHEETS)) {
    if (sheet.required && !form[key]) errors[key] = sheet.message
  }
  if (!form.listPrice) errors.listPrice = 'Bạn cần nhập giá bán'
  else if (!(Number(form.listPrice) > 0)) errors.listPrice = 'Giá bán phải là số dương'
  if (!form.usableArea) errors.usableArea = 'Bạn cần nhập diện tích sử dụng'
  else if (!(Number(form.usableArea.replace(',', '.')) > 0)) errors.usableArea = 'Diện tích sử dụng phải là số dương'
  return errors
}

/** What HouseNow stores for the tin đăng, and what HNRE receives with an NPID. */
function postingContent(form) {
  const bedrooms = form.bedroomCount === 'Studio' ? 0 : Number.parseInt(form.bedroomCount, 10)
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    project: form.project,
    address: form.address,
    unitCode: form.unitCode.trim() || undefined,
    floor: form.floor.trim() || undefined,
    tower: form.tower.trim() || undefined,
    bedroomLabel: formatBedroom(form.bedroomCount),
    bedrooms,
    bathroomCount: form.bathroomCount,
    mainEntranceDirection: form.mainEntranceDirection || undefined,
    balconyDirection: form.balconyDirection,
    handoverStatus: form.handoverStatus,
    paperworkStatus: form.paperworkStatus,
    furnishedStatus: form.furnishedStatus,
    askingPrice: Number(form.listPrice),
    area: Number(form.usableArea.replace(',', '.')),
  }
}

function SegmentedControl({ id, label, options, value, onChange, className = '' }) {
  return (
    <div className={`hn-segmented ${className}`} role="radiogroup" id={id} aria-label={label}>
      {options.map((option) => (
        <button key={option} type="button" role="radio" aria-checked={value === option} className={value === option ? 'is-selected' : ''} onClick={() => onChange(option)}>{option}</button>
      ))}
    </div>
  )
}

function BottomSheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="hn-sheet-backdrop" onClick={onClose}>
      <div className="hn-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <header><h3>{title}</h3><button type="button" className="hn-icon-button" onClick={onClose} aria-label="Đóng"><X size={20} /></button></header>
        {children}
      </div>
    </div>
  )
}

function SelectSheet({ title, options, value, onSelect, onClose }) {
  return (
    <BottomSheet title={title} onClose={onClose}>
      <ul className="hn-sheet-options" role="radiogroup" aria-label={title}>
        {options.map((option) => (
          <li key={option}>
            <button type="button" role="radio" aria-checked={value === option} className={value === option ? 'is-selected' : ''} onClick={() => { onSelect(option); onClose() }}>
              <span>{option}</span><span className="hn-radio" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  )
}

function DrawerRow({ id, label, value, required, error, onOpen }) {
  return (
    <button type="button" id={id} className={`hn-drawer-row${error ? ' has-error' : ''}`} onClick={onOpen} data-testid={`hn-row-${id}`}>
      <span className="hn-drawer-row__label">{label}{required ? <i aria-hidden="true">*</i> : null}</span>
      <span className={`hn-drawer-row__value${value ? ' is-filled' : ''}`}>{value || (required ? 'Chọn' : '(không bắt buộc)')}</span>
      <CaretRight size={20} aria-hidden="true" />
    </button>
  )
}

function FieldError({ children }) {
  return children ? <p className="hn-field-error" role="alert">{children}</p> : null
}

function PhotoGrid({ photos, onAdd, onRemove, onMove, error }) {
  const dragged = useRef(null)
  return (
    <>
      <ul className="hn-photo-grid" data-testid="hn-photo-grid">
        <li>
          <label className="hn-add-tile">
            <FrameCorners size={24} aria-hidden="true" />
            <span>Thêm ảnh</span>
            <input type="file" multiple accept="image/jpeg, image/jpg, image/png, image/webp" onChange={onAdd} data-testid="hn-photo-input" />
          </label>
        </li>
        {photos.map((photo, index) => (
          <li
            key={photo.id}
            className="hn-photo-tile"
            draggable
            onDragStart={() => { dragged.current = index }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); if (dragged.current !== null) onMove(dragged.current, index); dragged.current = null }}
          >
            <img src={photo.src} alt={photo.name} />
            {index === 0 ? <span className="hn-photo-tile__cover">Ảnh bìa</span> : null}
            <button type="button" onClick={() => onRemove(photo.id)} aria-label={`Xóa ảnh ${index + 1}`}><X size={16} weight="bold" /></button>
          </li>
        ))}
      </ul>
      <p className={`hn-hint${error ? ' is-error' : ''}`}>Kích thước ảnh tải lên cần <b>dưới 10MB.</b></p>
    </>
  )
}

function VideoInput({ video, onChange }) {
  if (video) {
    return (
      <div className="hn-video-tile">
        <video src={video.src} muted playsInline preload="metadata" aria-label={video.name} />
        <button type="button" onClick={() => onChange(null)} aria-label="Xóa video"><X size={16} weight="bold" /></button>
      </div>
    )
  }
  return (
    <label className="hn-add-tile hn-add-tile--wide">
      <VideoCamera size={24} aria-hidden="true" />
      <span>Thêm video</span>
      <input type="file" accept="video/*" onChange={(event) => { const [file] = event.target.files; event.target.value = ''; if (file) onChange({ src: URL.createObjectURL(file), name: file.name }) }} data-testid="hn-video-input" />
    </label>
  )
}

function MediaSection({ photos, video, onAddPhotos, onRemovePhoto, onMovePhoto, onVideo, photoError }) {
  return (
    <div className="hn-media">
      <section>
        <h2>Hình ảnh nhà<i aria-hidden="true">*</i></h2>
        <ul className="hn-bullets">
          <li>• Đăng tối thiểu 4 hình</li>
          <li>• Ảnh đại diện sẽ là ảnh đầu tiên được chọn</li>
          <li>• Bạn có thể giữ và kéo thả ảnh để thay đổi thứ tự</li>
        </ul>
        <PhotoGrid photos={photos} onAdd={onAddPhotos} onRemove={onRemovePhoto} onMove={onMovePhoto} error={photoError} />
      </section>
      <hr />
      <section>
        <h2>Video giới thiệu nhà</h2>
        <p className="hn-bullets">HouseNow khuyến khích người dùng đăng video giới thiệu nhà để thu hút khách hàng và đạt hiệu quả nhất</p>
        <VideoInput video={video} onChange={onVideo} />
      </section>
    </div>
  )
}

function InfoStep({ form, errors, update, openSheet }) {
  const perArea = pricePerArea(form)
  return (
    <div className="hn-info">
      <div className="hn-card">
        <label className="hn-field" htmlFor="title">
          <span className="hn-field__label">Tiêu đề tin đăng<small>{form.title.length}/256</small></span>
          <input id="title" maxLength={256} placeholder="VD: Căn hộ Vinhomes Ocean Park 2 PN, 59 m²" value={form.title} onChange={(event) => update('title', event.target.value)} aria-invalid={Boolean(errors.title)} />
        </label>
        <FieldError>{errors.title}</FieldError>
      </div>
      <div className="hn-card">
        <label className="hn-field" htmlFor="description">
          <span className="hn-field__label">Mô tả</span>
          <textarea id="description" rows={5} placeholder="Nhập mô tả chi tiết cho tin đăng này" value={form.description} onChange={(event) => update('description', event.target.value)} aria-invalid={Boolean(errors.description)} />
        </label>
        <FieldError>{errors.description}</FieldError>
      </div>
      <div className="hn-card">
        <DrawerRow id="project" label="Dự án" value={form.project} required error={errors.project} onOpen={() => openSheet('project')} />
        <FieldError>{errors.project}</FieldError>
        {form.project ? <DrawerRow id="address" label="Địa chỉ" value={form.address} required onOpen={() => openSheet('project')} /> : null}
      </div>
      <div className="hn-card hn-card--stack">
        <label className="hn-field" htmlFor="unitCode">
          <span className="hn-field__label">Mã căn</span>
          <input id="unitCode" placeholder="Nhập mã căn" value={form.unitCode} onChange={(event) => update('unitCode', event.target.value)} />
        </label>
        <div className="hn-field-pair">
          <label className="hn-field" htmlFor="floor"><span className="hn-field__label">Tầng</span><input id="floor" placeholder="Tầng" value={form.floor} onChange={(event) => update('floor', event.target.value)} /></label>
          <label className="hn-field" htmlFor="tower"><span className="hn-field__label">Tháp</span><input id="tower" placeholder="Tháp" value={form.tower} onChange={(event) => update('tower', event.target.value)} /></label>
        </div>
        <label className="hn-field" htmlFor="npid">
          <span className="hn-field__label">Mã định danh Bất động sản (NPID)</span>
          <input id="npid" placeholder="Nhập mã định danh Bất động sản" value={form.npid} onChange={(event) => update('npid', event.target.value)} autoCapitalize="characters" spellCheck={false} aria-describedby="npid-help" aria-invalid={Boolean(errors.npid)} data-testid="hn-npid-input" />
          <span className="hn-field__help" id="npid-help">Nhập NPID để liên kết tin đăng với hồ sơ trên HNRE và gửi yêu cầu cấp quyền đại diện</span>
        </label>
        <FieldError>{errors.npid}</FieldError>
      </div>
      <div className="hn-card">
        <span className="hn-field__label">Số phòng ngủ</span>
        <SegmentedControl id="bedroomCount" label="Số phòng ngủ" options={['Studio', '1', '2', '3', '4', '4+']} value={form.bedroomCount} onChange={(value) => update('bedroomCount', value)} />
      </div>
      <div className="hn-card">
        <span className="hn-field__label">Số toilet</span>
        <SegmentedControl id="bathroomCount" label="Số toilet" className="hn-segmented--short" options={['1', '2', '3', '4+']} value={form.bathroomCount} onChange={(value) => update('bathroomCount', value)} />
      </div>
      {Object.entries(SHEETS).map(([key, sheet]) => (
        <div className="hn-card" key={key}>
          <DrawerRow id={key} label={sheet.title} value={form[key]} required={sheet.required} error={errors[key]} onOpen={() => openSheet(key)} />
          <FieldError>{errors[key]}</FieldError>
        </div>
      ))}
      <div className="hn-card hn-card--stack">
        <div className="hn-price-row">
          <label className="hn-field hn-field--wide" htmlFor="listPrice">
            <span className="hn-field__label">Giá bán</span>
            <span className="hn-input-suffix"><input id="listPrice" inputMode="numeric" maxLength={15} placeholder="0" value={formatThousands(form.listPrice)} onChange={(event) => update('listPrice', digits(event.target.value))} aria-invalid={Boolean(errors.listPrice)} /><em>đ</em></span>
          </label>
          <label className="hn-field" htmlFor="usableArea">
            <span className="hn-field__label">Diện tích sử dụng</span>
            <span className="hn-input-suffix"><input id="usableArea" inputMode="decimal" value={form.usableArea} onChange={(event) => update('usableArea', event.target.value.replace(/[^\d,.]/g, ''))} aria-invalid={Boolean(errors.usableArea)} /><em>m²</em></span>
          </label>
        </div>
        <FieldError>{errors.listPrice ?? errors.usableArea}</FieldError>
        <label className="hn-field hn-field--wide" htmlFor="pricePerArea">
          <span className="hn-field__label">Giá/m²</span>
          <span className="hn-input-suffix"><input id="pricePerArea" disabled value={formatThousands(perArea)} placeholder="0" /><em>đ/m²</em></span>
        </label>
      </div>
    </div>
  )
}

function PreviewRows({ content, npid }) {
  const rows = [
    ['Dự án', content.project],
    ['Mã căn', content.unitCode],
    ['Tầng', content.floor],
    ['Tháp', content.tower],
    ...(npid ? [['Mã định danh Bất động sản (NPID)', npid]] : []),
    ['Số phòng ngủ', content.bedroomLabel],
    ['Số toilet', content.bathroomCount],
    ['Diện tích sử dụng', `${new Intl.NumberFormat('vi-VN').format(content.area)} m²`],
    ['Giá/m²', `${formatThousands(String(Math.round(content.askingPrice / content.area)))} đ/m²`],
    ['Giá', `${formatThousands(String(content.askingPrice))} đ`],
    ['Hướng cửa chính', content.mainEntranceDirection],
    ['Hướng ban công', content.balconyDirection],
    ['Tình trạng bất động sản', content.handoverStatus],
    ['Giấy tờ pháp lý', content.paperworkStatus],
    ['Nội thất', content.furnishedStatus],
  ]
  return (
    <ul className="hn-preview-rows" data-testid="hn-preview-rows">
      {rows.map(([label, value]) => <li key={label}><span>{label}</span><b>{value || '--'}</b></li>)}
      <li className="hn-preview-rows__description"><span>Mô tả</span><p>{content.description}</p></li>
    </ul>
  )
}

function SyncStatus({ sync, npid, onRetry, onEdit, onContinue }) {
  if (sync.phase === 'syncing') {
    return (
      <div className="hn-sync hn-sync--active" role="status" data-testid="hn-sync-status">
        <CircleNotch size={20} className="hn-spin" aria-hidden="true" />
        <div><strong>Đang đồng bộ</strong><p>Đang kiểm tra NPID {npid} và gửi tin đăng sang HNRE.</p></div>
      </div>
    )
  }
  if (sync.phase === 'not-found' || sync.phase === 'unavailable') {
    return (
      <div className="hn-sync hn-sync--error" role="alert" data-testid="hn-sync-status">
        <WarningCircle size={20} weight="fill" aria-hidden="true" />
        <div>
          <strong>{sync.phase === 'not-found' ? 'Không tìm thấy NPID' : 'NPID chưa thể liên kết'}</strong>
          <p>{sync.phase === 'not-found'
            ? `HNRE không có Bất động sản với mã ${npid}. Kiểm tra lại NPID; nội dung tin đăng vẫn được giữ nguyên.`
            : `Bất động sản ${npid} đã có Tin bán hoặc quyền đại diện trên HNRE. Kiểm tra lại NPID; nội dung tin đăng vẫn được giữ nguyên.`}</p>
          <div className="hn-sync__actions"><button type="button" className="hn-button hn-button--primary" onClick={onEdit} data-testid="hn-edit-npid">Sửa NPID</button></div>
        </div>
      </div>
    )
  }
  if (sync.phase === 'failed') {
    return (
      <div className="hn-sync hn-sync--error" role="alert" data-testid="hn-sync-status">
        <WarningCircle size={20} weight="fill" aria-hidden="true" />
        <div>
          <strong>Đồng bộ thất bại</strong>
          <p>Chưa gửi được tin đăng sang HNRE. Nội dung tin đăng vẫn được giữ nguyên; thử lại hoặc sửa NPID.</p>
          <div className="hn-sync__actions">
            <button type="button" className="hn-button hn-button--primary" onClick={onRetry} data-testid="hn-retry-sync"><ArrowsClockwise size={18} aria-hidden="true" />Thử lại</button>
            <button type="button" className="hn-button hn-button--secondary" onClick={onEdit}>Sửa NPID</button>
          </div>
        </div>
      </div>
    )
  }
  if (sync.phase === 'synced') {
    return (
      <div className="hn-sync hn-sync--done" data-testid="hn-sync-status">
        <CheckCircle size={20} weight="fill" aria-hidden="true" />
        <div>
          <strong>Đã đồng bộ với HNRE</strong>
          <dl className="hn-sync__ids">
            <div><dt>Mã tin HouseNow</dt><dd>{sync.listingId}</dd></div>
            <div><dt>NPID</dt><dd>{sync.propertyId}</dd></div>
          </dl>
          <p className="hn-sync__state" data-testid="hn-representation-state"><span className="hn-pill hn-pill--pending">{sync.representationStatus === 'Đã xác nhận' ? 'Đã xác thực quyền đại diện' : 'Chờ xác nhận quyền đại diện'}</span></p>
          {sync.existing ? <p>NPID này đã được liên kết với tin {sync.listingId}; HNRE không tạo hồ sơ mới.</p> : null}
          <div className="hn-sync__actions"><button type="button" className="hn-button hn-button--primary" onClick={onContinue} data-testid="hn-continue-hnre">Tiếp tục trên HNRE <ArrowCircleRight size={20} aria-hidden="true" /></button></div>
        </div>
      </div>
    )
  }
  return null
}

/**
 * @param {{
 *   onSync: (npid: string, content: object) => { status: string, listingId?: string, propertyId?: string, existing?: boolean, representationStatus?: string },
 *   onPosted: () => void,
 *   onNavigate: (hash: string) => void,
 *   onReset: () => void,
 * }} props
 */
export default function HouseNowPosting({ onSync, onPosted, onNavigate, onReset }) {
  const [step, setStep] = useState(1)
  const [photos, setPhotos] = useState([])
  const [video, setVideo] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [sheet, setSheet] = useState(null)
  const [publicListing, setPublicListing] = useState(true)
  const [toast, setToast] = useState('')
  const [result, setResult] = useState(null)
  const [sync, setSync] = useState({ phase: 'idle' })
  const timer = useRef(0)
  const npid = form.npid.trim().toLocaleUpperCase('vi')

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 3000)
    return () => window.clearTimeout(timeout)
  }, [toast])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [step, result])

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function addPhotos(event) {
    const picked = [...event.target.files].filter((file) => file.type.startsWith('image/'))
    event.target.value = ''
    const files = picked.filter((file) => file.size < MAX_PHOTO_BYTES)
    if (files.length < picked.length) setToast('Kích thước ảnh tải lên cần dưới 10MB')
    setPhotos((current) => [...current, ...files.map((file, index) => ({ id: `${Date.now()}-${index}`, src: URL.createObjectURL(file), name: file.name }))])
  }

  function movePhoto(from, to) {
    setPhotos((current) => {
      const next = [...current]
      next.splice(to, 0, ...next.splice(from, 1))
      return next
    })
  }

  function runSync() {
    setSync({ phase: 'syncing' })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false
      if (offline) {
        setSync({ phase: 'failed' })
        return
      }
      const outcome = onSync(npid, postingContent(form))
      if (outcome.status === 'synced') {
        rememberPhotos(outcome.listingId, photos, video)
        setSync({ phase: 'synced', ...outcome })
      } else {
        setSync({ phase: outcome.status === 'not-found' || outcome.status === 'unavailable' ? outcome.status : 'failed' })
      }
    }, SYNC_DELAY_MS)
  }

  function next() {
    if (step === 1) {
      if (photos.length < MIN_PHOTOS) {
        setToast('Tải lên tối thiểu 4 ảnh')
        return
      }
      setStep(2)
      return
    }
    if (step === 2) {
      const found = validate(form)
      setErrors(found)
      const first = Object.keys(found).find((key) => found[key])
      if (first) {
        setToast('Vui lòng kiểm tra các thông tin còn thiếu/lỗi')
        document.getElementById(first)?.scrollIntoView({ block: 'center' })
        return
      }
      setStep(3)
      return
    }
    if (npid) {
      setResult({ kind: 'linked' })
      runSync()
      return
    }
    const listingId = saveHouseNowPosting(postingContent(form))
    rememberPhotos(listingId, photos, video)
    onPosted()
    setResult({ kind: 'plain', listingId })
  }

  function back() {
    if (result) return
    if (step === 1) onNavigate('#/housenow')
    else setStep(step - 1)
  }

  function editNpid() {
    setResult(null)
    setSync({ phase: 'idle' })
    setStep(2)
    window.requestAnimationFrame(() => {
      const input = document.getElementById('npid')
      input?.scrollIntoView({ block: 'center' })
      input?.focus()
    })
  }

  function startOver() {
    setStep(1)
    setPhotos([])
    setVideo(null)
    setForm(EMPTY_FORM)
    setResult(null)
    setSync({ phase: 'idle' })
  }

  const content = step === 3 || result ? postingContent(form) : null
  const projectSheet = sheet === 'project'

  if (result) {
    const listingId = result.kind === 'plain' ? result.listingId : sync.listingId
    return (
      <div className="hn-app">
        <HouseNowHeader onNavigate={onNavigate} onReset={onReset} />
        <main className="hn-webview" data-testid="hn-posting-result">
          <header className="hn-result-header"><h1>Hoàn tất đăng bất động sản</h1><button type="button" className="hn-icon-button hn-icon-button--brand" aria-label="Trang chủ HouseNow" onClick={() => onNavigate('#/housenow')}><House size={24} /></button></header>
          <div className="hn-result">
            <div className="hn-result__cover">
              {photos[0] ? <img src={photos[0].src} alt="" /> : null}
              <div className="hn-result__overlay"><span className="hn-status-badge hn-status-badge--review">Chờ duyệt</span><strong>{content.title}</strong></div>
            </div>
            <h2>Đăng tin thành công!</h2>
            <p>Tin đăng sẽ được HouseNow kiểm duyệt trong thời gian sớm nhất trước khi được đăng công khai</p>
            {result.kind === 'linked' ? (
              <SyncStatus
                sync={sync}
                npid={npid}
                onRetry={runSync}
                onEdit={editNpid}
                onContinue={() => onNavigate(`#/vai-tro/agent/ho-so/${sync.propertyId}`)}
              />
            ) : null}
            <div className="hn-result__actions">
              <button type="button" className="hn-button hn-button--primary" disabled={!listingId} onClick={() => onNavigate(`#/housenow/tin/${listingId}`)} data-testid="hn-manage-listing">Quản lý bất động sản</button>
              <button type="button" className="hn-button hn-button--secondary" onClick={startOver}>Đăng thêm tin nữa</button>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="hn-app">
      <HouseNowHeader onNavigate={onNavigate} onReset={onReset} />
      <main className="hn-webview" data-testid="hn-posting-form">
        <header className="hn-screen-header">
          <button type="button" className="hn-icon-button" onClick={back} aria-label="Quay lại"><CaretLeft size={24} /></button>
          <div><h1>Thêm bất động sản</h1><span data-testid="hn-step-subtitle">{STEP_SUBTITLES[step]}</span></div>
        </header>
        <div className="hn-progress" aria-hidden="true">
          {[1, 2, 3].map((index) => <span key={index} className={step >= index ? 'is-filled' : ''}><i /></span>)}
        </div>

        {step === 1 ? (
          <MediaSection
            photos={photos}
            video={video}
            onAddPhotos={addPhotos}
            onRemovePhoto={(id) => setPhotos((current) => current.filter((photo) => photo.id !== id))}
            onMovePhoto={movePhoto}
            onVideo={setVideo}
            photoError={false}
          />
        ) : null}
        {step === 2 ? <InfoStep form={form} errors={errors} update={update} openSheet={setSheet} /> : null}
        {step === 3 ? (
          <div className="hn-preview" data-testid="hn-preview">
            <div className="hn-preview__cover">{photos[0] ? <img src={photos[0].src} alt="Ảnh bìa" /> : null}</div>
            <section><h2>{content.title}</h2><p>{content.address}</p></section>
            <PreviewRows content={content} npid={npid} />
            <hr />
            <MediaSection
              photos={photos}
              video={video}
              onAddPhotos={addPhotos}
              onRemovePhoto={(id) => setPhotos((current) => current.filter((photo) => photo.id !== id))}
            onMovePhoto={movePhoto}
              onVideo={setVideo}
              photoError={photos.length < MIN_PHOTOS}
            />
          </div>
        ) : null}

        <footer className="hn-footer">
          {step === 3 ? (
            <div className="hn-public-switch">
              <img src="/assets/demo/housenow-icon.png" alt="" className={publicListing ? '' : 'is-off'} />
              <div><strong>Đăng bán</strong><span>Đăng tin công khai lên HouseNow</span></div>
              <button type="button" role="switch" aria-checked={publicListing} aria-label="Đăng bán" className="hn-switch" onClick={() => setPublicListing((value) => !value)}><span /></button>
            </div>
          ) : null}
          <div className="hn-footer__row">
            <button type="button" className="hn-text-button" onClick={() => onNavigate('#/housenow')}>Lưu nháp & Thoát</button>
            <button type="button" className="hn-button hn-button--primary hn-button--wide" onClick={next} disabled={step === 1 && photos.length < MIN_PHOTOS} data-testid="hn-next">{step === 3 ? 'Hoàn tất' : 'Tiếp tục'}</button>
          </div>
        </footer>
      </main>

      {projectSheet ? (
        <BottomSheet title="Chọn dự án" onClose={() => setSheet(null)}>
          <ul className="hn-sheet-options">
            {PROJECTS.map((project) => (
              <li key={project.name}>
                <button type="button" className={form.project === project.name ? 'is-selected' : ''} onClick={() => { update('project', project.name); update('address', project.address); setSheet(null) }}>
                  <span><strong>{project.name}</strong><small>{project.address}</small></span><span className="hn-radio" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </BottomSheet>
      ) : null}
      {sheet && !projectSheet ? (
        <SelectSheet title={SHEETS[sheet].title} options={SHEETS[sheet].options} value={form[sheet]} onSelect={(value) => update(sheet, value)} onClose={() => setSheet(null)} />
      ) : null}
      {toast ? <div className="hn-toast" role="status">{toast}</div> : null}
    </div>
  )
}
