import { useEffect, useLayoutEffect, useMemo, useState } from 'react'

const VIEWPORT_GUTTER = 18
const COACHMARK_WIDTH = 354
const COACHMARK_HEIGHT = 196

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function useTargetRect(targetKey) {
  const [rect, setRect] = useState(null)

  useLayoutEffect(() => {
    let frameId
    const target = document.querySelector(
      `[data-step-target="${CSS.escape(targetKey)}"][data-tutorial-target="true"]`,
    )

    if (!target) {
      frameId = requestAnimationFrame(() => setRect(null))
      return () => cancelAnimationFrame(frameId)
    }

    const measure = () => {
      const nextRect = target.getBoundingClientRect()
      const padding = 7
      setRect({
        top: Math.max(0, nextRect.top - padding),
        left: Math.max(0, nextRect.left - padding),
        right: Math.min(window.innerWidth, nextRect.right + padding),
        bottom: Math.min(window.innerHeight, nextRect.bottom + padding),
        width: nextRect.width + padding * 2,
        height: nextRect.height + padding * 2,
      })
    }

    const scheduleMeasure = () => {
      cancelAnimationFrame(frameId)
      frameId = requestAnimationFrame(measure)
    }

    const observer = new ResizeObserver(scheduleMeasure)
    observer.observe(target)
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    target.focus({ preventScroll: true })
    scheduleMeasure()
    window.addEventListener('resize', scheduleMeasure)
    window.addEventListener('scroll', scheduleMeasure, true)

    return () => {
      cancelAnimationFrame(frameId)
      observer.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
      window.removeEventListener('scroll', scheduleMeasure, true)
    }
  }, [targetKey])

  return rect
}

export function TutorialOverlay({
  chapter,
  chapters,
  step,
  stepConfig,
  onBack,
  onReset,
  onSelectChapter,
}) {
  const rect = useTargetRect(stepConfig.target)
  const coachmarkStyle = useMemo(() => {
    if (!rect) return { top: 118, left: window.innerWidth - COACHMARK_WIDTH - VIEWPORT_GUTTER }

    const roomBelow = window.innerHeight - rect.bottom
    const top = roomBelow > COACHMARK_HEIGHT + 28
      ? rect.bottom + 18
      : rect.top - COACHMARK_HEIGHT - 18
    const left = clamp(
      rect.left + rect.width / 2 - COACHMARK_WIDTH / 2,
      VIEWPORT_GUTTER,
      window.innerWidth - COACHMARK_WIDTH - VIEWPORT_GUTTER,
    )

    return { top: clamp(top, VIEWPORT_GUTTER, window.innerHeight - COACHMARK_HEIGHT - VIEWPORT_GUTTER), left }
  }, [rect])

  useEffect(() => {
    document.documentElement.dataset.tutorialActive = 'true'
    return () => delete document.documentElement.dataset.tutorialActive
  }, [])

  return (
    <div className="tutorial-layer" aria-live="polite">
      {rect ? (
        <>
          <div className="spotlight-blocker spotlight-top" style={{ height: rect.top }} />
          <div className="spotlight-blocker spotlight-left" style={{ top: rect.top, width: rect.left, height: rect.height }} />
          <div className="spotlight-blocker spotlight-right" style={{ top: rect.top, left: rect.right, height: rect.height }} />
          <div className="spotlight-blocker spotlight-bottom" style={{ top: rect.bottom }} />
          <div
            className="spotlight-ring"
            style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
            aria-hidden="true"
          />
        </>
      ) : (
        <div className="spotlight-blocker spotlight-full" />
      )}

      <section className="tutorial-coachmark" style={coachmarkStyle} aria-label="Hướng dẫn thao tác">
        <div className="tutorial-meta">
          <label>
            <span className="sr-only">Chọn chapter</span>
            <select
              data-chapter-select
              value={chapter.id}
              onChange={(event) => onSelectChapter(event.target.value)}
            >
              {chapters.map((item) => (
                <option value={item.id} key={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
          <span>{step} / {chapter.steps.length}</span>
        </div>
        <div className="tutorial-progress" aria-hidden="true">
          <i style={{ width: `${(step / chapter.steps.length) * 100}%` }} />
        </div>
        <p>{stepConfig.instruction}</p>
        <div className="tutorial-actions">
          <button type="button" data-tutorial-back onClick={onBack} disabled={!onBack}>← Quay lại</button>
          <button type="button" data-tutorial-reset onClick={onReset}>Bắt đầu lại</button>
        </div>
      </section>
    </div>
  )
}
