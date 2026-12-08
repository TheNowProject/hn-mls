import {
  createV5InitialState,
  getNextExternalMilestone,
  projectV5StateForRole,
  v5Reducer,
} from '../../demo/v5Journey.js'
import {
  getVmlsTutorialStep,
  normalizeVmlsTutorialStep,
} from './tutorialConfig.js'

/**
 * Builds a deterministic V5 state for a tutorial step by replaying the approved
 * reducer commands. Tutorial snapshots never read or write the product store.
 */
export function createVmlsTutorialState(step) {
  const actions = getVmlsTutorialStep(step).prerequisiteActions
  return actions.reduce((state, action) => {
    const next = v5Reducer(state, action)
    if (next === state) {
      throw new Error(`Invalid HNRE tutorial action prefix at ${action.type}`)
    }
    return next
  }, createV5InitialState())
}

export function createVmlsTutorialSnapshot(step) {
  return createVmlsTutorialState(step)
}

/**
 * Returns everything the tutorial shell needs for one deep-linked screen.
 */
export function createVmlsTutorialView(step) {
  const normalizedStep = normalizeVmlsTutorialStep(step)
  const stepConfig = getVmlsTutorialStep(normalizedStep)
  const state = createVmlsTutorialState(normalizedStep)
  const projection = projectV5StateForRole(state, stepConfig.actor)

  return {
    step: normalizedStep,
    stepConfig,
    state,
    projection,
    nextMilestone: stepConfig.actor === 'vmls' ? getNextExternalMilestone(state) : null,
  }
}

export function getVmlsTutorialSnapshotActionCount(step) {
  return getVmlsTutorialStep(normalizeVmlsTutorialStep(step)).prerequisiteActions.length
}
