import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { TutorialOverlay } from '../shared/TutorialOverlay.jsx'
import { CmaChapter } from './components/CloudCmaExperience.jsx'
import { HistoryChapter, ListingChapter } from './components/MatrixExperiences.jsx'
import {
  buildTutorialSearch,
  CHAPTERS,
  getChapter,
  getNextPosition,
  getPreviousPosition,
  parseTutorialLocation,
  resolveTutorialAction,
} from './tutorialConfig.js'

function canonicalizePosition(position) {
  const nextSearch = buildTutorialSearch(position.chapter, position.step)
  if (window.location.search !== nextSearch) {
    window.history.replaceState(position, '', `${window.location.pathname}${nextSearch}`)
  }
}

export function MlsUsDemo() {
  const [position, setPositionState] = useState(() => parseTutorialLocation(window.location.search))
  const [completedChapter, setCompletedChapter] = useState(null)
  const [completionVisible, setCompletionVisible] = useState(false)
  const completeDialogRef = useRef(null)

  const chapter = useMemo(() => getChapter(position.chapter) ?? CHAPTERS[0], [position.chapter])
  const stepConfig = chapter.steps[position.step - 1]

  const setPosition = useCallback((nextPosition) => {
    setCompletedChapter(null)
    setCompletionVisible(false)
    setPositionState(nextPosition)
    canonicalizePosition(nextPosition)
  }, [])

  useEffect(() => {
    canonicalizePosition(position)
    const onPopState = () => setPositionState(parseTutorialLocation(window.location.search))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [position])

  useEffect(() => {
    if (!completedChapter || !completionVisible) return
    completeDialogRef.current?.querySelector('button:not(:disabled)')?.focus()
  }, [completedChapter, completionVisible])

  const advance = useCallback((actionTarget) => {
    const transition = resolveTutorialAction(chapter.id, position.step, actionTarget)
    if (!transition) return

    if (transition.completed) {
      setCompletedChapter(chapter.id)
      setCompletionVisible(true)
      return
    }

    setPosition(transition.position)
  }, [chapter, position.step, setPosition])

  const goBack = useMemo(() => {
    const previous = getPreviousPosition(chapter.id, position.step)
    return previous ? () => setPosition(previous) : null
  }, [chapter.id, position.step, setPosition])

  const nextChapterPosition = getNextPosition(chapter.id, chapter.steps.length)

  const trapCompletionFocus = (event) => {
    if (event.key !== 'Tab') return

    const controls = [...event.currentTarget.querySelectorAll('button:not(:disabled)')]
    const firstControl = controls[0]
    const lastControl = controls.at(-1)

    if (event.shiftKey && (
      document.activeElement === firstControl
      || document.activeElement === event.currentTarget
    )) {
      event.preventDefault()
      lastControl?.focus()
    } else if (!event.shiftKey && document.activeElement === lastControl) {
      event.preventDefault()
      firstControl?.focus()
    }
  }

  return (
    <main
      className={`mls-us-demo chapter-${chapter.id}`}
      data-tutorial-root
      data-chapter={chapter.id}
      data-step={position.step}
    >
      <div
        className="vendor-experience-host"
        inert={Boolean(completedChapter && completionVisible)}
        aria-hidden={completedChapter && completionVisible ? 'true' : undefined}
      >
        {chapter.id === 'listing' && <ListingChapter step={position.step} onTarget={advance} />}
        {chapter.id === 'history' && (
          <HistoryChapter
            step={position.step}
            onTarget={advance}
            completed={completedChapter === 'history'}
          />
        )}
        {chapter.id === 'cma' && <CmaChapter step={position.step} onTarget={advance} />}
      </div>

      {!completedChapter && (
        <TutorialOverlay
          key={stepConfig.target}
          chapter={chapter}
          chapters={CHAPTERS}
          step={position.step}
          stepConfig={stepConfig}
          onBack={goBack}
          onReset={() => setPosition({ chapter: 'listing', step: 1 })}
          onSelectChapter={(chapterId) => setPosition({ chapter: chapterId, step: 1 })}
        />
      )}

      {completedChapter && completionVisible && (
        <div className="chapter-complete-backdrop" data-tutorial-complete role="presentation">
          <section
            ref={completeDialogRef}
            className="chapter-complete"
            role="dialog"
            aria-modal="true"
            aria-labelledby="complete-title"
            tabIndex={-1}
            onKeyDown={trapCompletionFocus}
          >
            <span className="complete-check" aria-hidden="true">✓</span>
            <p className="complete-eyebrow">{chapter.label} complete</p>
            <h1 id="complete-title">Hoàn tất {chapter.fullLabel}</h1>
            <p>Bạn đã thực hiện đủ {chapter.steps.length} thao tác trong chapter này.</p>
            <div>
              {completedChapter === 'history' ? (
                <button type="button" onClick={() => setCompletionVisible(false)}>Xem kết quả Realist</button>
              ) : (
                <button type="button" onClick={() => setCompletedChapter(null)}>Xem lại bước cuối</button>
              )}
              {nextChapterPosition ? (
                <button
                  type="button"
                  className="complete-primary"
                  data-tutorial-next-chapter
                  onClick={() => setPosition(nextChapterPosition)}
                >
                  Sang {getChapter(nextChapterPosition.chapter).label} →
                </button>
              ) : (
                <button
                  type="button"
                  className="complete-primary"
                  data-restart-all
                  onClick={() => setPosition({ chapter: 'listing', step: 1 })}
                >
                  Chạy lại từ đầu
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {completedChapter && !completionVisible && (
        <nav className="tutorial-result-bar" data-tutorial-result aria-label="Kết quả chapter">
          <div><strong>{chapter.label} complete</strong><span>Realist records are open for review.</span></div>
          <button type="button" onClick={() => setCompletionVisible(true)}>Mở tóm tắt</button>
          {nextChapterPosition && (
            <button
              type="button"
              className="complete-primary"
              data-tutorial-next-chapter
              onClick={() => setPosition(nextChapterPosition)}
            >
              Sang {getChapter(nextChapterPosition.chapter).label} →
            </button>
          )}
        </nav>
      )}
    </main>
  )
}
