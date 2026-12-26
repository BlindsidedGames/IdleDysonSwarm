import { getGameAssetsByKind } from '../game-data/catalog'
import { SKILL_DEFINITION_ASSET_KIND } from '../game-data/runtimeAssetKinds'
import type { InfinityChallengeState } from '../game-state/types'
import { BASE_FRAGMENT_IDS } from './galvanization'
import { AUGMENT_BY_ID, SUBSKILL_ASSETS } from './skillSubskills'

export const SKILL_DEFINITION_ASSETS = Object.freeze([
  ...getGameAssetsByKind(SKILL_DEFINITION_ASSET_KIND), ...SUBSKILL_ASSETS,
])

/** Use the same group for visibility, assignment, automatic resets and imported saves. */
export function challengeAllowsSkill(state: { readonly challenges?: Readonly<InfinityChallengeState> }, id: string): boolean {
  return state.challenges?.active !== 'shattered' || BASE_FRAGMENT_IDS.has(id) || AUGMENT_BY_ID.get(id)?.fragment === true
}

export const SKILL_COSTS: ReadonlyMap<string, bigint> = new Map(
  SKILL_DEFINITION_ASSETS.map(asset => {
    const cost = asset.data.cost
    if (typeof cost !== 'number' || !Number.isSafeInteger(cost) || cost < 0) {
      throw new Error(`Invalid skill cost: ${asset.id}`)
    }
    return [asset.id, BigInt(cost)] as const
  }),
)
