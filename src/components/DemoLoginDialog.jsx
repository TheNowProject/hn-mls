import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Eye, EyeSlash, Info, Warning, X } from '@phosphor-icons/react'
import '../styles/governance.css'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
const IHANOI_NOTICE = 'Đăng nhập bằng iHanoiID chưa được hỗ trợ. Vui lòng dùng tên đăng nhập hoặc email và mật khẩu.'

/**
 * Username/email + password sign-in for the client-side demo. The caller verifies the
 * credentials; this dialog only collects them and shows pending and error states.
 */
export function DemoLoginDialog({ open, onSubmit, onCancel }) {
  const dialogRef = useRef(null)
  const identifierRef = useRef(null)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    identifierRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = previousOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [open])

  if (!open || typeof document === 'undefined') return null


  async function handleSubmit(event) {
    event.preventDefault()
    if (pending) return
    if (!identifier.trim() || !password) {
      setError('Nhập tên đăng nhập hoặc email và mật khẩu.')
      return
    }
    setPending(true)
    setError('')
    setNotice('')
    const ok = await onSubmit(identifier, password)
    if (!ok) {
      setPending(false)
      setPassword('')
      setError('Tên đăng nhập/email hoặc mật khẩu không đúng.')
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && !pending) {
      event.preventDefault()
      onCancel?.()
      return
    }
    if (event.key !== 'Tab') return
    const elements = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
    if (!elements.length) return
    const first = elements[0]
    const last = elements.at(-1)
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div className="gov-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !pending) onCancel?.() }}>
      <section
        ref={dialogRef}
        className="gov-dialog gov-login-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-login-title"
        data-testid="login-dialog"
        onKeyDown={handleKeyDown}
      >
        <button className="gov-login-close" type="button" aria-label="Đóng cửa sổ đăng nhập" onClick={onCancel} disabled={pending}>
          <X aria-hidden="true" />
        </button>
        <header className="gov-login-header">
          <img src="/assets/brand/hnre-logo.png" alt="HNRE" width="96" height="96" />
          <h2 id="demo-login-title">Đăng nhập</h2>
        </header>

        <form className="gov-login-form" onSubmit={handleSubmit} noValidate>
          <div className="gov-login-field">
            <label htmlFor="login-identifier">Tên đăng nhập hoặc email</label>
            <input
              id="login-identifier"
              ref={identifierRef}
              name="username"
              autoComplete="username"
              placeholder="Nhập tên đăng nhập hoặc email"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              disabled={pending}
              aria-invalid={error ? 'true' : undefined}
              data-testid="login-identifier"
            />
          </div>
          <div className="gov-login-field">
            <label htmlFor="login-password">Mật khẩu</label>
            <span className="gov-login-password">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={pending}
                aria-invalid={error ? 'true' : undefined}
                data-testid="login-password"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((shown) => !shown)}
                disabled={pending}
                data-testid="login-password-toggle"
              >
                {showPassword ? <EyeSlash aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </button>
            </span>
          </div>
          {error ? <p className="gov-login-error" role="alert" data-testid="login-error"><Warning aria-hidden="true" />{error}</p> : null}
          <button className="gov-login-submit" type="submit" disabled={pending} aria-busy={pending} data-testid="login-submit">
            {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>

        <p className="gov-login-divider"><span>hoặc đăng nhập bằng</span></p>
        <button className="gov-login-ihanoi" type="button" onClick={() => setNotice(IHANOI_NOTICE)} disabled={pending} data-testid="login-ihanoiid">
          <img src="/assets/brand/hnre-logo.png" alt="" width="28" height="28" />
          Đăng nhập bằng iHanoiID
        </button>
        {notice ? <p className="gov-login-notice" role="status" data-testid="login-notice"><Info aria-hidden="true" />{notice}</p> : null}
      </section>
    </div>,
    document.body,
  )
}

export default DemoLoginDialog
