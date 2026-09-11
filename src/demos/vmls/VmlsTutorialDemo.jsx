import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import V5Workspace from '../../components/V5Workspace.jsx'
import { V5_ROLES } from '../../demo/v5Data.js'
import {
  projectV5StateForRole,
  V5_ACTIONS,
  v5Reducer,
} from '../../demo/v5Journey.js'
import { TutorialOverlay } from '../shared/TutorialOverlay.jsx'
import {
  buildVmlsTutorialSearch,
  getPreviousVmlsTutorialPosition,
  isExpectedVmlsTutorialAction,
  parseVmlsTutorialLocation,
  resolveVmlsTutorialAction,
  VMLS_TUTORIAL_ACTIONS,
  VMLS_TUTORIAL_CHAPTER,
  VMLS_TUTORIAL_CHAPTERS,
  VMLS_TUTORIAL_DOCUMENT,
  VMLS_TUTORIAL_STEP_COUNT,
} from './tutorialConfig.js'
import { createVmlsTutorialView } from './tutorialState.js'

const ROLE_BY_ID = new Map(V5_ROLES.map((role) => [role.id, role]))

function canonicalUrl(step) {
  return `${window.location.pathname}${buildVmlsTutorialSearch(step)}`
}

function unreadCountsByRole(state) {
  return Object.fromEntries(V5_ROLES.map(({ id }) => [
    id,
    projectV5StateForRole(state, id)?.unreadCount ?? 0,
  ]))
}

export function VmlsTutorialDemo() {
  const [position, setPosition] = useState(() => parseVmlsTutorialLocation(window.location.search))
  const [completed, setCompleted] = useState(false)
  const [gateSatisfied, setGateSatisfied] = useState(false)
  const completeDialogRef = useRef(null)
  const view = useMemo(() => createVmlsTutorialView(position.step), [position.step])
  const role = ROLE_BY_ID.get(view.stepConfig.actor)
  const unreadByRole = useMemo(() => unreadCountsByRole(view.state), [view.state])
  const workspaceView = view.stepConfig.workspaceView ?? 'overview'
  const activeStepConfig = useMemo(() => {
    const gate = view.stepConfig.gate
    if (!gate || gateSatisfied) return view.stepConfig

    return {
      ...view.stepConfig,
      target: gate.target,
      cta: gate,
      annotations: view.stepConfig.annotations.filter(
        ({ target }) => target !== gate.annotationTarget,
      ),
    }
  }, [gateSatisfied, view.stepConfig])

  const navigateToStep = useCallback((step, { replace = false } = {}) => {
    const nextPosition = parseVmlsTutorialLocation(buildVmlsTutorialSearch(step))
    const method = replace ? 'replaceState' : 'pushState'
    window.history[method](nextPosition, '', canonicalUrl(nextPosition.step))
    setCompleted(false)
    setGateSatisfied(false)
    setPosition(nextPosition)
  }, [])

  useEffect(() => {
    const expectedSearch = buildVmlsTutorialSearch(position.step)
    if (window.location.search !== expectedSearch) {
      window.history.replaceState(position, '', canonicalUrl(position.step))
    }

    const onPopState = () => {
      const next = parseVmlsTutorialLocation(window.location.search)
      const nextSearch = buildVmlsTutorialSearch(next.step)
      if (window.location.search !== nextSearch) {
        window.history.replaceState(next, '', canonicalUrl(next.step))
      }
      setCompleted(false)
      setGateSatisfied(false)
      setPosition(next)
    }

    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [position])

  useEffect(() => {
    if (!completed) return
    completeDialogRef.current?.querySelector('button, a')?.focus()
  }, [completed])

  const advanceToConfiguredStep = useCallback((target) => {
    const transition = resolveVmlsTutorialAction(position.step, target)
    if (!transition) return false
    if (transition.completed) {
      setCompleted(true)
      return true
    }
    navigateToStep(transition.position.step)
    return true
  }, [navigateToStep, position.step])

  const dispatchTutorialAction = useCallback((action) => {
    if (!isExpectedVmlsTutorialAction(position.step, action)) return false
    if (view.stepConfig.gate && !gateSatisfied) return false

    const firstResult = v5Reducer(view.state, action)
    if (firstResult === view.state) return false

    if (position.step === 6) {
      const secondResult = v5Reducer(firstResult, {
        type: V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
        actor: 'vmls',
        payload: {},
      })
      if (secondResult === firstResult || secondResult.externalEvents.length !== 2) return false
    }

    return advanceToConfiguredStep(view.stepConfig.target)
  }, [advanceToConfiguredStep, gateSatisfied, position.step, view.state, view.stepConfig])

  const runCoachmarkAction = useCallback((target) => {
    if (view.stepConfig.cta.mode !== 'coachmark') return

    if (position.step === 7) {
      let progressed = view.state
      for (let index = progressed.externalEvents.length; index < 6; index += 1) {
        const next = v5Reducer(progressed, {
          type: V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
          actor: 'vmls',
          payload: {},
        })
        if (next === progressed) return
        progressed = next
      }
      if (progressed.externalEvents.length !== 6) return
    }

    advanceToConfiguredStep(target)
  }, [advanceToConfiguredStep, position.step, view.state, view.stepConfig.cta.mode])

  const changeWorkspaceView = useCallback((nextView) => {
    if (nextView !== 'property-history') return false

    const action = {
      type: VMLS_TUTORIAL_ACTIONS.OPEN_PROPERTY_HISTORY,
      actor: view.stepConfig.actor,
    }
    if (!isExpectedVmlsTutorialAction(position.step, action)) return false

    return advanceToConfiguredStep(view.stepConfig.target)
  }, [advanceToConfiguredStep, position.step, view.stepConfig])

  const previousPosition = getPreviousVmlsTutorialPosition(position.step)
  const goBack = previousPosition
    ? () => navigateToStep(previousPosition.step)
    : null

  const closeCompletion = useCallback(() => {
    setCompleted(false)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.querySelector(view.stepConfig.cta.selector)?.focus({ preventScroll: true })
      })
    })
  }, [view.stepConfig.cta.selector])

  const trapCompletionFocus = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeCompletion()
      return
    }
    if (event.key !== 'Tab') return

    const controls = [...event.currentTarget.querySelectorAll('button, a[href]')]
    const firstControl = controls[0]
    const lastControl = controls.at(-1)
    if (event.shiftKey && document.activeElement === firstControl) {
      event.preventDefault()
      lastControl?.focus()
    } else if (!event.shiftKey && document.activeElement === lastControl) {
      event.preventDefault()
      firstControl?.focus()
    }
  }

  return (
    <div
      className="vmls-tutorial"
      data-tutorial-root
      data-step={position.step}
      data-actor={view.stepConfig.actor}
    >
      <p className="sr-only" role="status" aria-live="polite">
        Bước {position.step} trên {VMLS_TUTORIAL_STEP_COUNT}. Góc nhìn {role.label}.
      </p>

      <div inert={completed || undefined} aria-hidden={completed ? 'true' : undefined}>
        <V5Workspace
          key={view.stepConfig.id}
          role={role}
          roles={V5_ROLES}
          projection={view.projection}
          unreadCount={view.projection.unreadCount ?? 0}
          unreadByRole={unreadByRole}
          nextMilestone={view.nextMilestone}
          onDispatch={dispatchTutorialAction}
          onSwitchRole={() => {}}
          onOpenDossier={() => {}}
          onOpenLanding={() => {}}
          onReset={() => {}}
          presentationMode
          presentationDocument={VMLS_TUTORIAL_DOCUMENT}
          onPresentationGateChange={setGateSatisfied}
          workspaceView={workspaceView}
          onWorkspaceViewChange={changeWorkspaceView}
        />
      </div>

      {!completed && (
        <TutorialOverlay
          key={activeStepConfig.target}
          chapter={VMLS_TUTORIAL_CHAPTER}
          chapters={VMLS_TUTORIAL_CHAPTERS}
          step={position.step}
          stepConfig={activeStepConfig}
          onBack={goBack}
          onReset={() => navigateToStep(1)}
          onCoachmarkAction={runCoachmarkAction}
          viewportTopSelector='[data-guide-slot="workspace-header"]'
          scrollPolicy="cue"
        />
      )}

      {completed && (
        <div className="vmls-tutorial-complete-backdrop" data-tutorial-complete role="presentation">
          <section
            ref={completeDialogRef}
            className="vmls-tutorial-complete"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vmls-tutorial-complete-title"
            tabIndex={-1}
            onKeyDown={trapCompletionFocus}
          >
            <span className="vmls-tutorial-complete__check" aria-hidden="true">✓</span>
            <p className="vmls-tutorial-complete__eyebrow">Hoàn tất tutorial VMLS</p>
            <h1 id="vmls-tutorial-complete-title">Hành trình giao dịch đã được kết nối</h1>
            <p>Bạn đã đi qua đủ 9 bước từ quyền đại diện, kết quả sang tên tại VPĐKĐĐ đến lịch sử Bất động sản.</p>
            <div className="vmls-tutorial-complete__actions">
              <button type="button" onClick={closeCompletion}>Xem lại bước cuối</button>
              <button type="button" onClick={() => navigateToStep(1)}>Chạy lại từ đầu</button>
              <a className="is-primary" href="/">Về VMLS</a>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default VmlsTutorialDemo
