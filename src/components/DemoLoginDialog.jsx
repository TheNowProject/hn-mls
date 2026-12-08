import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { SignIn, Warning, X } from '@phosphor-icons/react'
import '../styles/governance.css'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'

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
        aria-describedby="demo-login-description"
        data-testid="login-dialog"
        onKeyDown={handleKeyDown}
      >
        <header className="gov-dialog__header">
          <span className="gov-icon-box" aria-hidden="true"><SignIn /></span>
          <div>
            <span className="gov-eyebrow">Tài khoản HNRE</span>
            <h2 id="demo-login-title">Đăng nhập</h2>
          </div>
          <button className="gov-icon-button" type="button" aria-label="Đóng cửa sổ đăng nhập" onClick={onCancel} disabled={pending}>
            <X aria-hidden="true" />
          </button>
        </header>

        <form className="gov-dialog__body gov-login-form" onSubmit={handleSubmit} noValidate>
          <p id="demo-login-description">Mỗi tài khoản đã được gán sẵn một vai trò. Đăng nhập sẽ mở đúng không gian làm việc của vai trò đó.</p>
          <label>
            <span>Tên đăng nhập hoặc email</span>
            <input
              ref={identifierRef}
              name="username"
              autoComplete="username"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              disabled={pending}
              aria-invalid={error ? 'true' : undefined}
              data-testid="login-identifier"
            />
          </label>
          <label>
            <span>Mật khẩu</span>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={pending}
              aria-invalid={error ? 'true' : undefined}
              data-testid="login-password"
            />
          </label>
          {error ? <p className="gov-login-error" role="alert" data-testid="login-error"><Warning aria-hidden="true" />{error}</p> : null}
          <button className="gov-button gov-button--primary" type="submit" disabled={pending} aria-busy={pending} data-testid="login-submit">
            {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>
      </section>
    </div>,
    document.body,
  )
}

export default DemoLoginDialog
