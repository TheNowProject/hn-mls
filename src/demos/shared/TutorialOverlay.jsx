import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

const VIEWPORT_GUTTER = 18
const COACHMARK_WIDTH = 360
const CTA_DESCRIPTION_ID = 'tutorial-cta-description'

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function pointSelector(point) {
  if (point.selector) return point.selector

  if (point.kind === 'cta') {
    return `[data-step-target="${CSS.escape(point.target)}"][data-tutorial-target="true"]`
  }

  return `[data-tutorial-annotation="${CSS.escape(point.target)}"]`
}

function paddedRect(element, padding, viewportTop = 0) {
  const rect = element.getBoundingClientRect()
  const top = Math.max(viewportTop, rect.top - padding)
  const left = Math.max(0, rect.left - padding)
  const right = Math.min(window.innerWidth, rect.right + padding)
  const bottom = Math.min(window.innerHeight, rect.bottom + padding)

  return {
    top,
    left,
    right,
    bottom,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  }
}

function rawRect(element) {
  const rect = element.getBoundingClientRect()
  return {
    top: rect.top,
    left: rect.left,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.width,
    height: rect.height,
  }
}

function intersectsSafeViewport(rect, viewportTop) {
  return Boolean(
    rect
    && rect.right > 0
    && rect.left < window.innerWidth
    && rect.bottom > viewportTop
    && rect.top < window.innerHeight,
  )
}

function isKeyboardFocusable(element) {
  return element.matches([
    'a[href]',
    'button:not(:disabled)',
    'input:not(:disabled)',
    'select:not(:disabled)',
    'textarea:not(:disabled)',
    '[contenteditable="true"]',
    '[tabindex]:not([tabindex="-1"])',
  ].join(','))
}

function useTutorialRects({
  points,
  showPoint,
  hidePoint,
  viewportTopSelector,
  autoScrollTarget,
}) {
  const [measurement, setMeasurement] = useState({
    rects: {},
    rawRects: {},
    viewportTop: 0,
  })

  useLayoutEffect(() => {
    let measureFrameId
    let focusFrameId
    const entries = points.map((point) => ({
      point,
      element: document.querySelector(pointSelector(point)),
    }))
    const ctaEntry = entries.find(({ point }) => point.kind === 'cta')
    const viewportTopElement = viewportTopSelector
      ? document.querySelector(viewportTopSelector)
      : null

    const measure = () => {
      const nextRects = {}
      const nextRawRects = {}
      const viewportTop = viewportTopElement
        ? Math.max(0, viewportTopElement.getBoundingClientRect().bottom)
        : 0
      entries.forEach(({ point, element }) => {
        if (!element) return
        nextRawRects[point.target] = rawRect(element)
        nextRects[point.target] = paddedRect(
          element,
          point.kind === 'cta' ? 11 : 0,
          viewportTop,
        )
      })
      setMeasurement({ rects: nextRects, rawRects: nextRawRects, viewportTop })
    }

    const scheduleMeasure = () => {
      cancelAnimationFrame(measureFrameId)
      measureFrameId = requestAnimationFrame(measure)
    }

    const observer = new ResizeObserver(scheduleMeasure)
    entries.forEach(({ element }) => {
      if (element) observer.observe(element)
    })
    if (viewportTopElement) observer.observe(viewportTopElement)

    const target = ctaEntry?.element
    let previousDescription
    let previousTabIndex
    let addedKeyboardFocus = false
    if (target) {
      const showCtaWithPointer = (event) => showPoint(ctaEntry.point.target, 'pointer', event)
      const showCtaWithFocus = () => showPoint(ctaEntry.point.target, 'focus')
      const hideCta = (event) => {
        const guide = document.getElementById('tutorial-guide')
        if (event.relatedTarget instanceof Node && guide?.contains(event.relatedTarget)) return
        hidePoint(ctaEntry.point.target)
      }
      const enterGuideWithKeyboard = (event) => {
        if (event.key !== 'Tab' || event.shiftKey) return
        showCtaWithFocus()
        focusFrameId = requestAnimationFrame(() => {
          focusFrameId = requestAnimationFrame(() => {
            const guideTarget = document.querySelector([
              '#tutorial-guide [data-chapter-select]',
              '#tutorial-guide [data-tutorial-coachmark-action]',
              '#tutorial-guide [data-tutorial-back]:not(:disabled)',
              '#tutorial-guide [data-tutorial-reset]',
            ].join(','))
            guideTarget?.focus({ preventScroll: true })
          })
        })
        if (document.querySelector('#tutorial-guide button, #tutorial-guide select')) {
          event.preventDefault()
        }
      }

      previousDescription = target.getAttribute('aria-describedby')
      previousTabIndex = target.getAttribute('tabindex')
      if (ctaEntry.point.mode === 'coachmark' && !isKeyboardFocusable(target)) {
        target.setAttribute('tabindex', '0')
        addedKeyboardFocus = true
      }
      const descriptionIds = new Set(previousDescription?.split(/\s+/).filter(Boolean) ?? [])
      descriptionIds.add(CTA_DESCRIPTION_ID)
      target.setAttribute('aria-describedby', [...descriptionIds].join(' '))
      target.addEventListener('pointerenter', showCtaWithPointer)
      target.addEventListener('pointerleave', hideCta)
      target.addEventListener('focus', showCtaWithFocus)
      target.addEventListener('blur', hideCta)
      target.addEventListener('keydown', enterGuideWithKeyboard)
      if (autoScrollTarget) {
        target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }

      ctaEntry.cleanup = () => {
        target.removeEventListener('pointerenter', showCtaWithPointer)
        target.removeEventListener('pointerleave', hideCta)
        target.removeEventListener('focus', showCtaWithFocus)
        target.removeEventListener('blur', hideCta)
        target.removeEventListener('keydown', enterGuideWithKeyboard)
        if (previousDescription) target.setAttribute('aria-describedby', previousDescription)
        else target.removeAttribute('aria-describedby')
        if (addedKeyboardFocus) {
          if (previousTabIndex === null) target.removeAttribute('tabindex')
          else target.setAttribute('tabindex', previousTabIndex)
        }
      }
    }

    scheduleMeasure()
    window.addEventListener('resize', scheduleMeasure)
    window.addEventListener('scroll', scheduleMeasure, true)

    return () => {
      cancelAnimationFrame(measureFrameId)
      cancelAnimationFrame(focusFrameId)
      observer.disconnect()
      ctaEntry?.cleanup?.()
      window.removeEventListener('resize', scheduleMeasure)
      window.removeEventListener('scroll', scheduleMeasure, true)
    }
  }, [autoScrollTarget, hidePoint, points, showPoint, viewportTopSelector])

  return measurement
}

export function TutorialOverlay({
  chapter,
  chapters,
  step,
  stepConfig,
  onBack,
  onReset,
  onSelectChapter,
  onCoachmarkAction,
  viewportTopSelector = null,
  scrollPolicy = 'auto',
}) {
  const points = useMemo(() => [
    ...stepConfig.annotations.map((annotation) => ({ ...annotation, kind: 'info' })),
    { ...stepConfig.cta, kind: 'cta', target: stepConfig.target },
  ], [stepConfig])
  const ctaPoint = points.at(-1)
  const [activeTarget, setActiveTarget] = useState(null)
  const [guideHeight, setGuideHeight] = useState(190)
  const exitTimerRef = useRef(null)
  const lastPointerPositionRef = useRef({ x: Number.NEGATIVE_INFINITY, y: Number.NEGATIVE_INFINITY })
  const suppressedPointerRef = useRef({
    until: 0,
    x: Number.NEGATIVE_INFINITY,
    y: Number.NEGATIVE_INFINITY,
  })
  const guideRef = useRef(null)

  const showPoint = useCallback((target, source = 'pointer', event = null) => {
    const suppressedPointer = suppressedPointerRef.current
    const isSyntheticReentry = source === 'pointer'
      && performance.now() < suppressedPointer.until
      && event
      && Math.abs(event.clientX - suppressedPointer.x) < 2
      && Math.abs(event.clientY - suppressedPointer.y) < 2
    if (isSyntheticReentry) return
    window.clearTimeout(exitTimerRef.current)
    setActiveTarget(target)
  }, [])

  const hidePoint = useCallback((target) => {
    window.clearTimeout(exitTimerRef.current)
    exitTimerRef.current = window.setTimeout(() => {
      setActiveTarget((current) => (current === target ? null : current))
    }, 400)
  }, [])

  const { rects, rawRects, viewportTop } = useTutorialRects({
    points,
    showPoint,
    hidePoint,
    viewportTopSelector,
    autoScrollTarget: scrollPolicy === 'auto',
  })
  const activePoint = points.find((point) => point.target === activeTarget) ?? ctaPoint
  const activeRect = rects[activeTarget] ?? rects[ctaPoint.target] ?? null
  const rawActiveRect = rawRects[activeTarget] ?? null
  const rawCtaRect = rawRects[ctaPoint.target] ?? null
  const guideVisible = Boolean(
    activeTarget
    && rects[activeTarget]
    && intersectsSafeViewport(rawActiveRect, viewportTop),
  )
  const isCta = activePoint.kind === 'cta'
  const isCoachmarkCta = isCta && activePoint.mode === 'coachmark'
  const ctaVisible = intersectsSafeViewport(rawCtaRect, viewportTop)
  const scrollDirection = rawCtaRect?.top < viewportTop
    ? 'up'
    : rawCtaRect?.bottom > window.innerHeight
      ? 'down'
      : null

  useLayoutEffect(() => {
    const guide = guideRef.current
    if (!guide) return undefined

    const measure = () => setGuideHeight(guide.getBoundingClientRect().height)
    const observer = new ResizeObserver(measure)
    observer.observe(guide)
    measure()

    return () => observer.disconnect()
  }, [activePoint, isCta])

  useEffect(() => {
    const trackPointer = (event) => {
      const suppressedPointer = suppressedPointerRef.current
      if (
        performance.now() < suppressedPointer.until
        && (
          Math.abs(event.clientX - suppressedPointer.x) >= 2
          || Math.abs(event.clientY - suppressedPointer.y) >= 2
        )
      ) {
        suppressedPointerRef.current.until = 0
        const hoveredElement = document.elementFromPoint(event.clientX, event.clientY)
        const infoHighlight = hoveredElement?.closest('[data-tutorial-highlight="info"]')
        const ctaTarget = hoveredElement?.closest('[data-tutorial-target="true"]')
        const configuredCtaTarget = document.querySelector(pointSelector(ctaPoint))

        if (infoHighlight?.dataset.tutorialHighlightKey) {
          showPoint(infoHighlight.dataset.tutorialHighlightKey, 'resume')
        } else if (ctaTarget?.dataset.stepTarget) {
          showPoint(ctaTarget.dataset.stepTarget, 'resume')
        } else if (configuredCtaTarget?.contains(hoveredElement)) {
          showPoint(ctaPoint.target, 'resume')
        }
      }
      lastPointerPositionRef.current = { x: event.clientX, y: event.clientY }
    }
    window.addEventListener('pointermove', trackPointer, { passive: true })
    return () => window.removeEventListener('pointermove', trackPointer)
  }, [ctaPoint, showPoint])

  useEffect(() => {
    const dismissGuide = (event) => {
      if (event.key !== 'Escape' || !activeTarget) return
      window.clearTimeout(exitTimerRef.current)
      suppressedPointerRef.current = {
        until: performance.now() + 250,
        ...lastPointerPositionRef.current,
      }
      const point = points.find((item) => item.target === activeTarget)
      const anchor = point?.kind === 'info'
        ? document.querySelector(`[data-tutorial-highlight-key="${CSS.escape(activeTarget)}"]`)
        : document.querySelector(pointSelector(point ?? ctaPoint))

      if (guideRef.current?.contains(document.activeElement)) {
        anchor?.focus({ preventScroll: true })
      }
      setActiveTarget(null)
    }

    window.addEventListener('keydown', dismissGuide)
    return () => {
      window.clearTimeout(exitTimerRef.current)
      window.removeEventListener('keydown', dismissGuide)
    }
  }, [activeTarget, ctaPoint, points])

  const coachmarkPosition = useMemo(() => {
    if (!activeRect) {
      return {
        placement: 'below',
        style: { top: 118, left: window.innerWidth - COACHMARK_WIDTH - VIEWPORT_GUTTER },
      }
    }

    const roomBelow = window.innerHeight - activeRect.bottom
    const placement = roomBelow > guideHeight + 28 ? 'below' : 'above'
    const left = clamp(
      activeRect.left + activeRect.width / 2 - COACHMARK_WIDTH / 2,
      VIEWPORT_GUTTER,
      window.innerWidth - COACHMARK_WIDTH - VIEWPORT_GUTTER,
    )
    const idealTop = placement === 'below'
      ? activeRect.bottom + 18
      : activeRect.top - guideHeight - 18

    return {
      placement,
      style: {
        top: clamp(
          idealTop,
          viewportTop + VIEWPORT_GUTTER,
          window.innerHeight - guideHeight - VIEWPORT_GUTTER,
        ),
        left,
      },
    }
  }, [activeRect, guideHeight, viewportTop])

  const scrollToCta = () => {
    const target = document.querySelector(pointSelector(ctaPoint))
    if (!target) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center',
      inline: 'nearest',
    })
    target.focus({ preventScroll: true })
  }

  const activeAnchor = () => {
    if (activePoint.kind === 'info') {
      return document.querySelector(
        `[data-tutorial-highlight-key="${CSS.escape(activePoint.target)}"]`,
      )
    }
    return document.querySelector(pointSelector(activePoint))
  }

  useEffect(() => {
    document.documentElement.dataset.tutorialActive = 'true'
    return () => delete document.documentElement.dataset.tutorialActive
  }, [])

  return (
    <div className="tutorial-layer">
      <p id={CTA_DESCRIPTION_ID} className="sr-only" aria-live="polite">
        {stepConfig.cta.body} Tiếp theo: {stepConfig.cta.next}
      </p>

      <div
        className="tutorial-highlights-viewport"
        style={{ top: viewportTop }}
      >
        {stepConfig.annotations.map((annotation) => {
          const rect = rects[annotation.target]
          if (!rect) return null
          const isVisible = rect.width > 4 && rect.height > 4

          return (
            <span
              key={annotation.target}
              className="tutorial-highlight tutorial-highlight--info"
              style={{
                top: rect.top - viewportTop,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                visibility: isVisible ? undefined : 'hidden',
                pointerEvents: isVisible ? undefined : 'none',
              }}
              data-tutorial-highlight="info"
              data-tutorial-highlight-key={annotation.target}
              role={isVisible ? 'note' : undefined}
              tabIndex={isVisible ? 0 : -1}
              aria-hidden={isVisible ? undefined : 'true'}
              aria-label={`${annotation.title}. ${annotation.body}`}
              onPointerEnter={(event) => showPoint(annotation.target, 'pointer', event)}
              onPointerLeave={(event) => {
                if (event.relatedTarget instanceof Node && guideRef.current?.contains(event.relatedTarget)) return
                hidePoint(annotation.target)
              }}
              onFocus={() => showPoint(annotation.target, 'focus')}
              onBlur={(event) => {
                if (event.relatedTarget instanceof Node && guideRef.current?.contains(event.relatedTarget)) return
                hidePoint(annotation.target)
              }}
            />
          )
        })}

        {rects[ctaPoint.target] && (
          <span
            className="tutorial-highlight tutorial-highlight--cta"
            style={{
              top: rects[ctaPoint.target].top - viewportTop,
              left: rects[ctaPoint.target].left,
              width: rects[ctaPoint.target].width,
              height: rects[ctaPoint.target].height,
              visibility: ctaVisible
                && rects[ctaPoint.target].width > 4
                && rects[ctaPoint.target].height > 4
                ? undefined
                : 'hidden',
            }}
            data-tutorial-highlight="cta"
            aria-hidden="true"
          />
        )}
      </div>

      {scrollPolicy === 'cue' && scrollDirection && (
        <button
          className={`tutorial-scroll-cue is-${scrollDirection}`}
          type="button"
          data-tutorial-scroll-cue={scrollDirection}
          style={scrollDirection === 'up' ? { top: viewportTop + 14 } : undefined}
          onClick={scrollToCta}
        >
          <span aria-hidden="true">{scrollDirection === 'up' ? '↑' : '↓'}</span>
          Cuộn {scrollDirection === 'up' ? 'lên' : 'xuống'} để đến thao tác tiếp theo
        </button>
      )}

      <section
        ref={guideRef}
        id="tutorial-guide"
        className={`tutorial-coachmark tutorial-coachmark--${activePoint.kind} is-${coachmarkPosition.placement}${guideVisible ? ' is-visible' : ''}`}
        style={coachmarkPosition.style}
        data-tutorial-guide
        data-tutorial-guide-kind={activePoint.kind}
        role={isCta ? 'dialog' : 'tooltip'}
        aria-labelledby="tutorial-guide-title"
        aria-hidden={!guideVisible}
        inert={!guideVisible}
        onPointerEnter={(event) => showPoint(activePoint.target, 'pointer', event)}
        onPointerLeave={(event) => {
          const anchor = activeAnchor()
          if (event.relatedTarget instanceof Node && anchor?.contains(event.relatedTarget)) return
          hidePoint(activePoint.target)
        }}
        onFocusCapture={() => showPoint(activePoint.target, 'focus')}
        onBlurCapture={(event) => {
          const anchor = activeAnchor()
          if (event.relatedTarget instanceof Node && (
            event.currentTarget.contains(event.relatedTarget) || anchor?.contains(event.relatedTarget)
          )) return
          hidePoint(activePoint.target)
        }}
      >
        {isCta && (
          <>
            <div className="tutorial-guide-meta">
              {chapters.length > 1 ? (
                <label>
                  <span className="sr-only">Chọn chapter</span>
                  <select
                    data-chapter-select
                    value={chapter.id}
                    onChange={(event) => onSelectChapter?.(event.target.value)}
                  >
                    {chapters.map((item) => (
                      <option value={item.id} key={item.id}>{item.label}</option>
                    ))}
                  </select>
                </label>
              ) : <span className="tutorial-guide-chapter">{chapter.label}</span>}
              <span>{step} / {chapter.steps.length}</span>
            </div>
            <div className="tutorial-progress" aria-hidden="true">
              <i style={{ width: `${(step / chapter.steps.length) * 100}%` }} />
            </div>
          </>
        )}

        <span className="tutorial-guide-eyebrow">
          {isCta ? 'CTA' : 'Màn hình hiện tại'} · {stepConfig.screen}
        </span>
        <strong id="tutorial-guide-title">{activePoint.title}</strong>
        <p>{activePoint.body}</p>

        {isCta && (
          <>
            <p className="tutorial-guide-next"><b>Tiếp theo:</b> {activePoint.next}</p>
            {isCoachmarkCta && (
              <button
                className="tutorial-guide-primary-action"
                type="button"
                data-tutorial-coachmark-action
                onClick={() => onCoachmarkAction?.(activePoint.target)}
                disabled={!onCoachmarkAction}
              >
                {activePoint.actionLabel ?? 'Tiếp tục'}
              </button>
            )}
            <nav
              className="tutorial-guide-actions"
              data-tutorial-guide-controls
              aria-label="Điều khiển hướng dẫn"
            >
              <button type="button" data-tutorial-back onClick={onBack} disabled={!onBack}>← Quay lại</button>
              <button type="button" data-tutorial-reset onClick={onReset}>Bắt đầu lại</button>
            </nav>
          </>
        )}
      </section>
    </div>
  )
}
