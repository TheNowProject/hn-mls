import { useState } from 'react'
import { ArrowRight, CheckCircle, ImageSquare, MagnifyingGlass, Warning, X } from '@phosphor-icons/react'
import { LISTING_SHARING_GROUPS, findBroker, listingPhoto } from '../demo/v5Data.js'
import { V5_ACTIONS } from '../demo/v5Journey.js'
import { HANOI_WARDS } from '../demo/hanoiWards.js'
import '../styles/listing-posting.css'

// The term must cover the HouseNow publication (20/08/2026) and declaration (21/08/2026) dates.
const TERM = Object.freeze({ earliestStart: '2026-08-11', latestStart: '2026-08-20', earliestExpiry: '2026-08-21' })
const DEFAULT_GROUPS = ['identity', 'property', 'price', 'content', 'brokerage']
// Sharing groups whose value is the posted term rather than a separate entry.
const TERM_DETAILS = { desiredPrice: 'askingPrice', landArea: 'landArea', builtArea: 'builtArea' }

function formatThousands(value) {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function ErrorText({ children, testId }) {
  return children ? <p className="v5-form-error" role="alert" data-testid={testId}><Warning weight="fill" aria-hidden="true" />{children}</p> : null
}

/** Read-only certificate data of a registry property, as HNRE fills it from the NPID. */
export function RegistryFacts({ property }) {
  const registry = property.registry ?? {}
  const facts = [
    ['NPID', property.id, true],
    ['Loại hình', property.type],
    ['Địa chỉ', [property.location?.ward, property.location?.district].filter(Boolean).join(', ')],
    ['Số Giấy chứng nhận', registry.certificateNumber, true],
    ['Số vào sổ cấp GCN', registry.registryEntryNumber, true],
    ['Thửa đất số / Tờ bản đồ số', registry.parcelNumber ? `${registry.parcelNumber} / ${registry.mapSheetNumber}` : null, true],
    ['Dự án', registry.project],
    ['Tòa / Căn hộ', registry.building ? `${registry.building} · ${registry.unit}` : null],
    ['Mục đích sử dụng đất', registry.landUsePurpose],
    ['Hình thức sở hữu', registry.ownershipForm],
    ['Chủ sở hữu', registry.ownerMasked],
  ].filter(([, value]) => value)
  return (
    <dl className="v5-form-readonly" aria-label="Thông tin từ Hồ sơ Bất động sản" data-testid="registry-facts">
      {facts.map(([label, value, mono]) => (
        <div key={label}><dt>{label}</dt><dd className={mono ? 'v5-mono' : undefined}>{value}</dd></div>
      ))}
    </dl>
  )
}

// Photos for the Tin bán. The property's stock photo fills the first slot; added files stay in
// this browser session only and are not sent anywhere.
function ListingPhotos({ propertyId, title }) {
  const [photos, setPhotos] = useState(() => [{ id: 'cover', src: listingPhoto(propertyId), name: title }])

  function addFiles(event) {
    const files = [...event.target.files].filter((file) => file.type.startsWith('image/'))
    event.target.value = ''
    setPhotos((current) => [...current, ...files.map((file, index) => ({ id: `${Date.now()}-${index}`, src: URL.createObjectURL(file), name: file.name }))].slice(0, 10))
  }

  return (
    <div className="lp-photos" data-testid="post-photos">
      <ul>
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <img src={photo.src} alt={photo.name} />
            {index === 0 ? <span className="lp-photos__cover">Ảnh đại diện</span> : null}
            <button type="button" onClick={() => setPhotos((current) => current.filter(({ id }) => id !== photo.id))} aria-label={`Bỏ ảnh ${photo.name}`}><X weight="bold" aria-hidden="true" /></button>
          </li>
        ))}
        {photos.length < 10 ? (
          <li>
            <label className="lp-photos__add">
              <ImageSquare aria-hidden="true" />
              <span>Thêm ảnh</span>
              <small>{photos.length}/10 ảnh</small>
              <input type="file" accept="image/*" multiple onChange={addFiles} data-testid="post-photo-input" />
            </label>
          </li>
        ) : null}
      </ul>
    </div>
  )
}

function NpidLookup({ lookupNpid, onFound, disabled = false }) {
  const [npid, setNpid] = useState('')
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    const result = lookupNpid(npid)
    setError(result.error ?? '')
    onFound(result.error ? null : result)
  }

  return (
    <form className="lp-lookup" onSubmit={submit} data-testid="npid-lookup">
      <label>
        <span>Mã định danh Bất động sản (NPID)</span>
        <input value={npid} onChange={(event) => setNpid(event.target.value)} placeholder="VD: NPID-HN-10601" autoComplete="off" required disabled={disabled} data-testid="npid-input" />
      </label>
      <button type="submit" className="v5-secondary-button" disabled={disabled} data-testid="npid-lookup-submit"><MagnifyingGlass weight="bold" aria-hidden="true" /> Tra cứu</button>
      <ErrorText testId="npid-error">{error}</ErrorText>
    </form>
  )
}

/** Môi giới: enter an NPID nobody has put up for sale, check it, then continue to the selling-rights request. */
export function AgentNpidEntry({ lookupNpid, onContinue }) {
  const [found, setFound] = useState(null)
  return (
    <section className="v5-panel lp-panel" data-testid="agent-npid-entry">
      <header><div><span className="v5-eyebrow">Bước 1</span><h2>Nhập NPID của Bất động sản</h2><p>Bất động sản đã có Tin bán hoặc đã được cấp quyền bán không thể đăng ký mới.</p></div></header>
      <NpidLookup lookupNpid={lookupNpid} onFound={setFound} />
      {found ? <>
        <RegistryFacts property={found.property} />
        <div className="lp-actions">
          <button type="button" className="v5-primary-button" onClick={() => onContinue(found.property.id)} data-testid="npid-continue">
            Tiếp tục đăng ký quyền bán <ArrowRight weight="bold" aria-hidden="true" />
          </button>
        </div>
      </> : null}
    </section>
  )
}

/**
 * Người bán (and Người mua): post a registry property for sale. `public` lists it on Tin bán for
 * Môi giới to register; `assign` hands selling rights straight to one Môi giới together with the
 * sharing choices, so no further confirmation follows.
 */
export function PostListingForm({ roleId, lookupNpid, onDispatch, onDone }) {
  const [found, setFound] = useState(null)
  const [askingPrice, setAskingPrice] = useState('')
  const [landArea, setLandArea] = useState('')
  const [builtArea, setBuiltArea] = useState('')
  const [bedrooms, setBedrooms] = useState('')
  const [mode, setMode] = useState('public')
  const [brokerCode, setBrokerCode] = useState('')
  const [broker, setBroker] = useState(null)
  const [brokerError, setBrokerError] = useState('')
  const [scope, setScope] = useState('Độc quyền')
  const [startsOn, setStartsOn] = useState('2026-08-11')
  const [expiresOn, setExpiresOn] = useState('2026-09-10')
  const [groups, setGroups] = useState(() => new Set(DEFAULT_GROUPS))
  const [addressWard, setAddressWard] = useState('')
  const [addressStreet, setAddressStreet] = useState('')
  const [error, setError] = useState('')
  const [posted, setPosted] = useState(null)

  function findBrokerByCode() {
    const match = findBroker(brokerCode)
    setBroker(match)
    setBrokerError(match ? '' : 'Mã Môi giới không tồn tại.')
  }

  function toggleGroup(group) {
    if (group.required) return
    setGroups((current) => {
      const next = new Set(current)
      if (next.has(group.id)) next.delete(group.id)
      else next.add(group.id)
      return next
    })
  }

  function submit(event) {
    event.preventDefault()
    setError('')
    const terms = {
      askingPrice: Number(askingPrice),
      landArea: Number(landArea),
      builtArea: Number(builtArea),
      bedrooms: Number(bedrooms),
    }
    let payload = { mode, ...terms }
    if (mode === 'assign') {
      if (!broker) {
        setError('Tìm Môi giới bằng mã định danh cá nhân hoặc mã chứng chỉ hành nghề trước khi giao quyền bán.')
        return
      }
      if (expiresOn <= startsOn || startsOn < TERM.earliestStart || startsOn > TERM.latestStart || expiresOn < TERM.earliestExpiry) {
        setError('Thời hạn đại diện phải bắt đầu từ 11/08/2026 đến 20/08/2026 và kết thúc từ 21/08/2026, sau ngày hiệu lực.')
        return
      }
      const visibleGroups = LISTING_SHARING_GROUPS.filter(({ id }) => groups.has(id)).map(({ id }) => id)
      const details = Object.fromEntries(LISTING_SHARING_GROUPS
        .filter(({ id, detail }) => detail && groups.has(id))
        .map(({ detail }) => [detail, detail === 'address'
          ? { ward: addressWard, street: addressStreet.trim() }
          : terms[TERM_DETAILS[detail]]]))
      payload = { ...payload, brokerCode: brokerCode.trim(), scope, startsOn, expiresOn, visibleGroups, details }
    }
    const accepted = onDispatch({ type: V5_ACTIONS.POST_LISTING, actor: roleId, payload }, found.caseId)
    if (!accepted) {
      setError('Thông tin đăng tin chưa hợp lệ. Kiểm tra giá, diện tích, số phòng ngủ và các thông tin giao quyền.')
      return
    }
    setPosted({ mode, property: found.property, broker })
  }

  if (posted) {
    return (
      <section className="v5-panel lp-panel lp-done" data-testid="post-listing-done">
        <CheckCircle weight="fill" aria-hidden="true" />
        <h2>{posted.mode === 'public' ? 'Đã đăng Tin bán công khai' : 'Đã giao quyền bán cho Môi giới'}</h2>
        <p>{posted.mode === 'public'
          ? `${posted.property.label} hiển thị trên Tin bán với trạng thái “Có thể đăng ký quyền bán”. Bạn sẽ nhận yêu cầu xác nhận khi có Môi giới đăng ký.`
          : `${posted.broker.name} đã có quyền bán ${posted.property.label}. HNRE đã cấp PLID; Môi giới có thể đăng Tin bán lên HouseNow.`}</p>
        <button type="button" className="v5-primary-button" onClick={() => onDone(posted.property.id)} data-testid="post-listing-open">
          {roleId === 'seller' ? 'Mở hồ sơ Bất động sản' : 'Về Danh sách BĐS'} <ArrowRight weight="bold" aria-hidden="true" />
        </button>
      </section>
    )
  }

  return (
    <section className="v5-panel lp-panel" data-testid="post-listing">
      <header><div><span className="v5-eyebrow">Bước 1</span><h2>Nhập NPID của Bất động sản</h2><p>HNRE tự điền thông tin từ Hồ sơ Bất động sản; bạn nhập giá và diện tích.</p></div></header>
      <NpidLookup lookupNpid={lookupNpid} onFound={(result) => { setFound(result); setError('') }} />
      {found ? (
        <form onSubmit={submit} data-testid="post-listing-form">
          <RegistryFacts property={found.property} />

          <h3 className="lp-step">Bước 2 · Giá và diện tích</h3>
          <div className="v5-form-grid">
            <label><span>Giá mong muốn (VND)</span><input type="text" inputMode="numeric" value={formatThousands(askingPrice)} onChange={(event) => setAskingPrice(event.target.value.replace(/\D/g, ''))} required data-testid="post-price" /></label>
            <label><span>Số phòng ngủ</span><input type="number" min="0" max="50" step="1" value={bedrooms} onChange={(event) => setBedrooms(event.target.value)} required data-testid="post-bedrooms" /></label>
            <label><span>Diện tích sổ đỏ (m²)</span><input type="number" min="0.01" max="100000" step="0.01" inputMode="decimal" value={landArea} onChange={(event) => setLandArea(event.target.value)} required data-testid="post-land-area" /></label>
            <label><span>Diện tích xây dựng (m²)</span><input type="number" min="0.01" max="100000" step="0.01" inputMode="decimal" value={builtArea} onChange={(event) => setBuiltArea(event.target.value)} required data-testid="post-built-area" /></label>
          </div>

          <h3 className="lp-step">Hình ảnh</h3>
          <ListingPhotos key={found.property.id} propertyId={found.property.id} title={found.property.label} />

          <h3 className="lp-step">Bước 3 · Hình thức đăng</h3>
          <div className="lp-modes" role="radiogroup" aria-label="Hình thức đăng">
            <label className={mode === 'public' ? 'is-selected' : undefined}>
              <input type="radio" name="post-mode" value="public" checked={mode === 'public'} onChange={() => setMode('public')} data-testid="post-mode-public" />
              <span><strong>Đăng công khai</strong><small>Môi giới tìm Tin bán và đăng ký quyền bán; bạn xác nhận quyền đại diện và thông tin chia sẻ như hiện tại.</small></span>
            </label>
            <label className={mode === 'assign' ? 'is-selected' : undefined}>
              <input type="radio" name="post-mode" value="assign" checked={mode === 'assign'} onChange={() => setMode('assign')} data-testid="post-mode-assign" />
              <span><strong>Giao cho Môi giới</strong><small>Môi giới được cấp quyền bán ngay, không cần gửi yêu cầu và chờ bạn xác nhận.</small></span>
            </label>
          </div>

          {mode === 'assign' ? <>
            <div className="lp-lookup">
              <label>
                <span>Mã định danh cá nhân hoặc mã chứng chỉ hành nghề của Môi giới</span>
                <input value={brokerCode} onChange={(event) => { setBrokerCode(event.target.value); setBroker(null); setBrokerError('') }} autoComplete="off" data-testid="broker-code" />
              </label>
              <button type="button" className="v5-secondary-button" onClick={findBrokerByCode} data-testid="broker-lookup"><MagnifyingGlass weight="bold" aria-hidden="true" /> Tìm Môi giới</button>
              <ErrorText testId="broker-error">{brokerError}</ErrorText>
            </div>
            {broker ? (
              <dl className="v5-form-readonly" data-testid="broker-found">
                <div><dt>Môi giới</dt><dd>{broker.name}</dd></div>
                <div><dt>Sàn môi giới</dt><dd>{broker.organization}</dd></div>
                <div><dt>Mã chứng chỉ hành nghề</dt><dd className="v5-mono">{broker.certificateId}</dd></div>
                <div><dt>Mã định danh Môi giới</dt><dd className="v5-mono">{broker.reference}</dd></div>
              </dl>
            ) : null}
            <div className="v5-form-grid">
              <label><span>Phạm vi đại diện</span><select value={scope} onChange={(event) => setScope(event.target.value)} data-testid="assign-scope"><option>Độc quyền</option><option>Không độc quyền</option></select></label>
              <span aria-hidden="true" />
              <label><span>Ngày hiệu lực</span><input type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} required data-testid="assign-starts" /></label>
              <label><span>Ngày hết hạn</span><input type="date" value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} required data-testid="assign-expires" /></label>
            </div>

            <h3 className="lp-step">Thông tin được chia sẻ khi đăng lên HouseNow</h3>
            <div className="lp-groups">
              {LISTING_SHARING_GROUPS.map((group) => (
                <label key={group.id} className="lp-group">
                  <input type="checkbox" checked={groups.has(group.id)} disabled={group.required} onChange={() => toggleGroup(group)} data-testid={`share-${group.id}`} />
                  <span>{group.label}{group.required ? <small> · Bắt buộc</small> : null}</span>
                </label>
              ))}
            </div>
            {groups.has('address') ? (
              <div className="v5-form-grid">
                <label><span>Phường/Xã</span><select value={addressWard} onChange={(event) => setAddressWard(event.target.value)} required>
                  <option value="" disabled>Chọn Phường/Xã tại Hà Nội</option>
                  {HANOI_WARDS.map((ward) => <option key={ward} value={ward}>{ward}</option>)}
                </select></label>
                <label><span>Địa chỉ chi tiết</span><input value={addressStreet} maxLength={200} onChange={(event) => setAddressStreet(event.target.value)} placeholder="Số nhà, ngõ, đường" required /></label>
              </div>
            ) : null}
          </> : null}

          <ErrorText testId="post-error">{error}</ErrorText>
          <div className="lp-actions">
            <button type="submit" className="v5-primary-button" data-testid="post-listing-submit">
              {mode === 'public' ? 'Đăng Tin bán công khai' : 'Giao quyền bán cho Môi giới'} <ArrowRight weight="bold" aria-hidden="true" />
            </button>
          </div>
        </form>
      ) : null}
    </section>
  )
}
