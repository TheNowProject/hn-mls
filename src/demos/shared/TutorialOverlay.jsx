import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

const VIEWPORT_GUTTER = 18
const COACHMARK_WIDTH = 332
const COACHMARK_HEIGHT = 112
const TARGET_DESCRIPTION_ID = 'tutorial-step-description'

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function useTargetRect(targetKey, setPointerActive, setFocusActive) {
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

    const previousDescription = target.getAttribute('aria-describedby')
    const descriptionIds = new Set(previousDescription?.split(/\s+/).filter(Boolean) ?? [])
    descriptionIds.add(TARGET_DESCRIPTION_ID)
    target.setAttribute('aria-describedby', [...descriptionIds].join(' '))

    const showForPointer = () => setPointerActive(true)
    const hideForPointer = (event) => {
      const guide = document.getElementById('tutorial-guide')
      if (event.relatedTarget instanceof Node && guide?.contains(event.relatedTarget)) return
      setPointerActive(false)
    }
    const showForFocus = () => setFocusActive(true)
    const hideForFocus = () => setFocusActive(false)

    target.addEventListener('pointerenter', showForPointer)
    target.addEventListener('pointerleave', hideForPointer)
    target.addEventListener('focus', showForFocus)
    target.addEventListener('blur', hideForFocus)
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    scheduleMeasure()
    window.addEventListener('resize', scheduleMeasure)
    window.addEventListener('scroll', scheduleMeasure, true)

    return () => {
      cancelAnimationFrame(frameId)
      observer.disconnect()
      target.removeEventListener('pointerenter', showForPointer)
      target.removeEventListener('pointerleave', hideForPointer)
      target.removeEventListener('focus', showForFocus)
      target.removeEventListener('blur', hideForFocus)
      if (previousDescription) target.setAttribute('aria-describedby', previousDescription)
      else target.removeAttribute('aria-describedby')
      window.removeEventListener('resize', scheduleMeasure)
      window.removeEventListener('scroll', scheduleMeasure, true)
    }
  }, [setFocusActive, setPointerActive, targetKey])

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
  const [pointerActive, setPointerActive] = useState(false)
  const [focusActive, setFocusActive] = useState(false)
  const [guideDismissed, setGuideDismissed] = useState(false)
  const [pinnedTarget, setPinnedTarget] = useState(null)
  const pointerExitTimerRef = useRef(null)
  const updatePointerActive = useCallback((active) => {
    window.clearTimeout(pointerExitTimerRef.current)
    if (active) {
      setGuideDismissed(false)
      setPointerActive(true)
      return
    }

    pointerExitTimerRef.current = window.setTimeout(() => setPointerActive(false), 400)
  }, [])
  const updateFocusActive = useCallback((active) => {
    if (active) setGuideDismissed(false)
    setFocusActive(active)
  }, [])
  const rect = useTargetRect(stepConfig.target, updatePointerActive, updateFocusActive)
  const guidePinned = pinnedTarget === stepConfig.target
  const guideVisible = !guideDismissed && (
    pointerActive || focusActive || guidePinned
  )

  useEffect(() => {
    const dismissGuide = (event) => {
      if (event.key !== 'Escape') return
      window.clearTimeout(pointerExitTimerRef.current)
      setPointerActive(false)
      setFocusActive(false)
      setGuideDismissed(true)
      setPinnedTarget(null)
    }

    window.addEventListener('keydown', dismissGuide)
    return () => {
      window.clearTimeout(pointerExitTimerRef.current)
      window.removeEventListener('keydown', dismissGuide)
    }
  }, [])

  const coachmarkPosition = useMemo(() => {
    if (!rect) {
      return {
        placement: 'below',
        style: { top: 118, left: window.innerWidth - COACHMARK_WIDTH - VIEWPORT_GUTTER },
      }
    }

    const roomBelow = window.innerHeight - rect.bottom
    const placement = roomBelow > COACHMARK_HEIGHT + 28 ? 'below' : 'above'
    const left = clamp(
      rect.left + rect.width / 2 - COACHMARK_WIDTH / 2,
      VIEWPORT_GUTTER,
      window.innerWidth - COACHMARK_WIDTH - VIEWPORT_GUTTER,
    )

    return {
      placement,
      style: placement === 'below'
        ? { top: rect.bottom + 18, left }
        : { bottom: window.innerHeight - rect.top + 18, left },
    }
  }, [rect])

  const controllerStyle = useMemo(() => {
    if (!rect) return { top: VIEWPORT_GUTTER, right: VIEWPORT_GUTTER }

    const targetIsRight = rect.left + rect.width / 2 > window.innerWidth / 2
    const targetIsBottom = rect.top + rect.height / 2 > window.innerHeight / 2

    return {
      [targetIsRight ? 'left' : 'right']: VIEWPORT_GUTTER,
      [targetIsBottom ? 'top' : 'bottom']: VIEWPORT_GUTTER,
    }
  }, [rect])

  useEffect(() => {
    document.documentElement.dataset.tutorialActive = 'true'
    return () => delete document.documentElement.dataset.tutorialActive
  }, [])

  return (
    <div className="tutorial-layer">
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

      <p id={TARGET_DESCRIPTION_ID} className="sr-only" aria-live="polite">
        {stepConfig.instruction}
      </p>

      <nav
        className="tutorial-controller"
        style={controllerStyle}
        data-tutorial-controller
        aria-label="Điều khiển hướng dẫn"
      >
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
          <button
            type="button"
            className="tutorial-help"
            data-tutorial-help
            aria-controls="tutorial-guide"
            aria-expanded={guideVisible}
            onClick={() => {
              setGuideDismissed(false)
              setPinnedTarget((current) => (
                current === stepConfig.target ? null : stepConfig.target
              ))
            }}
          >
            {guidePinned ? 'Ẩn guide' : guideVisible ? 'Giữ guide' : 'Xem guide'}
          </button>
        </div>
        <div className="tutorial-progress" aria-hidden="true">
          <i style={{ width: `${(step / chapter.steps.length) * 100}%` }} />
        </div>
        <div className="tutorial-controller-footer">
          <span>Hover hoặc focus vùng sáng để xem thao tác.</span>
          <div className="tutorial-actions">
            <button type="button" data-tutorial-back onClick={onBack} disabled={!onBack}>← Quay lại</button>
            <button type="button" data-tutorial-reset onClick={onReset}>Bắt đầu lại</button>
          </div>
        </div>
      </nav>

      <section
        id="tutorial-guide"
        className={`tutorial-coachmark is-${coachmarkPosition.placement}${guideVisible ? ' is-visible' : ''}`}
        style={coachmarkPosition.style}
        data-tutorial-guide
        role="tooltip"
        aria-hidden={!guideVisible}
        onPointerEnter={() => {
          if (!guideDismissed) updatePointerActive(true)
        }}
        onPointerLeave={(event) => {
          const target = document.querySelector(
            `[data-step-target="${CSS.escape(stepConfig.target)}"][data-tutorial-target="true"]`,
          )
          if (event.relatedTarget instanceof Node && target?.contains(event.relatedTarget)) return
          updatePointerActive(false)
        }}
      >
        <strong>Thao tác tiếp theo</strong>
        <p>{stepConfig.instruction}</p>
      </section>
    </div>
  )
}
