import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

const VIEWPORT_GUTTER = 18
const COACHMARK_WIDTH = 332
const COACHMARK_HEIGHT = 176
const TARGET_DESCRIPTION_ID = 'tutorial-step-description'

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function useTargetRect(targetKey, setPointerActive, setFocusActive) {
  const [rect, setRect] = useState(null)

  useLayoutEffect(() => {
    let frameId
    let focusFrameId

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
    const hideForFocus = (event) => {
      const guide = document.getElementById('tutorial-guide')
      if (event.relatedTarget instanceof Node && guide?.contains(event.relatedTarget)) return
      setFocusActive(false)
    }
    const enterGuideWithKeyboard = (event) => {
      if (event.key !== 'Tab' || event.shiftKey) return
      event.preventDefault()
      setFocusActive(true)
      focusFrameId = requestAnimationFrame(() => {
        document.querySelector('#tutorial-guide [data-chapter-select]')?.focus({ preventScroll: true })
      })
    }

    target.addEventListener('pointerenter', showForPointer)
    target.addEventListener('pointerleave', hideForPointer)
    target.addEventListener('focus', showForFocus)
    target.addEventListener('blur', hideForFocus)
    target.addEventListener('keydown', enterGuideWithKeyboard)
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    scheduleMeasure()
    window.addEventListener('resize', scheduleMeasure)
    window.addEventListener('scroll', scheduleMeasure, true)

    return () => {
      cancelAnimationFrame(frameId)
      cancelAnimationFrame(focusFrameId)
      observer.disconnect()
      target.removeEventListener('pointerenter', showForPointer)
      target.removeEventListener('pointerleave', hideForPointer)
      target.removeEventListener('focus', showForFocus)
      target.removeEventListener('blur', hideForFocus)
      target.removeEventListener('keydown', enterGuideWithKeyboard)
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
  const guideVisible = !guideDismissed && (pointerActive || focusActive)

  useEffect(() => {
    const dismissGuide = (event) => {
      if (event.key !== 'Escape') return
      window.clearTimeout(pointerExitTimerRef.current)
      setPointerActive(false)
      setFocusActive(false)
      setGuideDismissed(true)
      const target = document.querySelector(
        `[data-step-target="${CSS.escape(stepConfig.target)}"][data-tutorial-target="true"]`,
      )
      if (document.getElementById('tutorial-guide')?.contains(document.activeElement)) {
        target?.focus({ preventScroll: true })
        setGuideDismissed(true)
      }
    }

    window.addEventListener('keydown', dismissGuide)
    return () => {
      window.clearTimeout(pointerExitTimerRef.current)
      window.removeEventListener('keydown', dismissGuide)
    }
  }, [stepConfig.target])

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

      <section
        id="tutorial-guide"
        className={`tutorial-coachmark is-${coachmarkPosition.placement}${guideVisible ? ' is-visible' : ''}`}
        style={coachmarkPosition.style}
        data-tutorial-guide
        role="dialog"
        aria-labelledby="tutorial-guide-title"
        aria-hidden={!guideVisible}
        inert={!guideVisible}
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
        onFocusCapture={() => updateFocusActive(true)}
        onBlurCapture={(event) => {
          const target = document.querySelector(
            `[data-step-target="${CSS.escape(stepConfig.target)}"][data-tutorial-target="true"]`,
          )
          if (event.relatedTarget instanceof Node && (
            event.currentTarget.contains(event.relatedTarget) || target?.contains(event.relatedTarget)
          )) return
          updateFocusActive(false)
        }}
      >
        <div className="tutorial-guide-meta">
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
        <strong id="tutorial-guide-title">Thao tác tiếp theo</strong>
        <p>{stepConfig.instruction}</p>
        <nav
          className="tutorial-guide-actions"
          data-tutorial-guide-controls
          aria-label="Điều khiển hướng dẫn"
        >
          <button type="button" data-tutorial-back onClick={onBack} disabled={!onBack}>← Quay lại</button>
          <button type="button" data-tutorial-reset onClick={onReset}>Bắt đầu lại</button>
        </nav>
      </section>
    </div>
  )
}
