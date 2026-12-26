import type { CanonicalGameStateV1 } from '../game-state/types'
import { FRAGMENT_AUGMENTS as A } from './skillSubskills'
import { BASE_FRAGMENT_IDS } from './galvanization'
import type { StatEffect } from './stat'

const fragmentBases = [...BASE_FRAGMENT_IDS]

export function fragmentAssemblySettings(owned: (id: string) => boolean) {
  const threshold = owned(A.missingPieces) ? 3 : 5
  const complete = owned(A.completePicture) && fragmentBases.every(owned)
  return { threshold, factor: complete ? 6 : 3 }
}

export function terraformingYield(fragments: bigint, rapid: boolean): number {
  return Number(fragments) * (rapid ? 2 : 1)
}

/** These are separate from the parent effects so production details attribute each source. */
export function appendFragmentEffects(state: CanonicalGameStateV1, stat: string, effects: StatEffect[]) {
  const owned = state.skills.byId
  const fragments = Number(state.skills.fragments)
  switch (stat) {
    case 'Facility.AssemblyLine.Production':
      if (owned[A.parallelLines]?.owned) {
        effects.push({ id: A.parallelLines, operation: 'multiply', value: 2, order: 100 })
      }
      break
    case 'Facility.Manager.Production':
      if (owned[A.sharedBlueprints]?.owned) {
        effects.push({ id: A.sharedBlueprints, operation: 'multiply', value: 1 + 0.25 * fragments, order: 100 })
      }
      break
    case 'Global.MoneyPerSecond':
      if (owned[A.compoundInterest]?.owned) {
        effects.push({ id: A.compoundInterest, operation: 'multiply', value: 2 ** Math.floor(fragments / 4), order: 251 })
      }
      break
    case 'Global.SciencePerSecond':
      if (!state.discovery?.unlocked && owned[A.researchGrants]?.owned) {
        effects.push({ id: A.researchGrants, operation: 'multiply', value: 1 + 0.5 * fragments, order: 251 })
      }
      break
    case 'Global.PlanetsPerSecond':
      // Scientific Planets normally includes Terraforming. A standalone Fragment must also work.
      if (owned.terraformingProtocols?.owned && !owned.scientificPlanets?.owned) {
        effects.push({ id: 'terraformingProtocols', operation: 'add', order: 10,
          value: terraformingYield(state.skills.fragments, owned[A.rapidColonisation]?.owned === true) })
      }
      break
    case 'Facility.Planet.Production':
      // Direct Data Center generation is independent of the number of Planets and their boosts.
      if (owned[A.industrialExpansion]?.owned && state.challenges?.active !== 'built-by-hand') {
        effects.push({ id: A.industrialExpansion, operation: 'add', value: fragments, order: 1100 })
      }
      break
  }
}
