import '../styles/tokens.css'

export function BrandMark({
  className = '',
  compact = false,
  inverse = false,
  ariaLabel = 'HNRE',
}) {
  const classes = [
    'vmls-brand-mark',
    compact ? 'vmls-brand-mark--compact' : '',
    inverse ? 'vmls-brand-mark--inverse' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} role="img" aria-label={ariaLabel}>
      <img className="vmls-brand-mark__glyph" src="/assets/brand/hnre-logo.png" alt="" aria-hidden="true" />

      <span className="vmls-brand-mark__wordmark" aria-hidden="true">
        <strong>HNRE</strong>
      </span>
    </span>
  )
}

export default BrandMark
