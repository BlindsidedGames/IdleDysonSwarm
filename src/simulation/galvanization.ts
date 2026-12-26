import { getGameAssetsByKind } from '../game-data/catalog'
import { SKILL_DEFINITION_ASSET_KIND } from '../game-data/runtimeAssetKinds'
import type { CanonicalGameStateV1, InfinityChallengeState, SkillRuntimeState } from '../game-state/types'

type GalvanizationSource = { readonly challenges?: Readonly<InfinityChallengeState> }

export const BASE_FRAGMENT_IDS: ReadonlySet<string> = new Set(getGameAssetsByKind(SKILL_DEFINITION_ASSET_KIND)
  .filter(asset => asset.data.isFragment === true || asset.data.isFragment === 1)
  .map(asset => asset.id))

/** Keep every Fracture in the save. Shattered only activates Fragment bases. */
export function galvanizedSkillIds(state: GalvanizationSource): readonly string[] {
  const ids = state.challenges?.galvanizedSkillIds ?? []
  return state.challenges?.active === 'shattered' ? ids.filter(id => BASE_FRAGMENT_IDS.has(id)) : ids
}

export function isGalvanized(state: GalvanizationSource, id: string): boolean {
  return (state.challenges?.active !== 'shattered' || BASE_FRAGMENT_IDS.has(id)) &&
    state.challenges?.galvanizedSkillIds?.includes(id) === true
}

/** Fresh run timers; SRS's secondary timer preserves Stellar Memory's bank. */
export function permanentSkillRuntime(state: GalvanizationSource & { readonly skills?: Pick<CanonicalGameStateV1['skills'], 'byId'> }): Record<string, SkillRuntimeState> {
  const permanent = new Set(galvanizedSkillIds(state))
  // A suspended SRS Fracture still needs its unowned record for the Stellar Memory bank.
  if (!state.challenges?.galvanizedSkillIds?.length) return {}
  // Permanent skills may evaluate sibling skills after their reveal gate resets.
  // Keep explicit unowned records so those dynamic effects can still resolve.
  return Object.fromEntries(getGameAssetsByKind(SKILL_DEFINITION_ASSET_KIND).map(({ id }) => [id, {
    owned: permanent.has(id), level: permanent.has(id) ? 1 : 0,
    timerSeconds: 0, secondaryTimerSeconds: id === 'superRadiantScattering'
      ? state.skills?.byId[id]?.secondaryTimerSeconds ?? 0 : 0,
  }]))
}

export function permanentFragmentCount(state: GalvanizationSource): bigint {
  return BigInt(galvanizedSkillIds(state).filter(id => BASE_FRAGMENT_IDS.has(id)).length)
}

/** Shattered waives base prerequisites only. Augments still require their Fractured parent. */
export function skipSkillPrerequisites(state: GalvanizationSource, id: string): boolean {
  return isGalvanized(state, id) || (state.challenges?.active === 'shattered' && BASE_FRAGMENT_IDS.has(id))
}

export function galvanizationDefinition<T extends {
  readonly required: readonly string[]
  readonly shadowRequired: readonly string[]
  readonly exclusiveWith: readonly string[]
}>(definition: T, id: string, state: GalvanizationSource): T {
  const independent = skipSkillPrerequisites(state, id)
  return {
    ...definition,
    required: independent ? [] : definition.required,
    shadowRequired: independent ? [] : definition.shadowRequired,
    exclusiveWith: isGalvanized(state, id) ? [] : definition.exclusiveWith.filter((other) => !isGalvanized(state, other)),
  }
}

export function validateGalvanizedSkills(state: Readonly<CanonicalGameStateV1>): readonly string[] {
  const errors: string[] = []
  for (const id of galvanizedSkillIds(state)) {
    if (state.skills.byId[id]?.owned !== true) errors.push(`Galvanized skill '${id}' must remain active.`)
  }
  return errors
}
