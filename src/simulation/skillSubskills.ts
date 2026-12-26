import type { RuntimeGameAsset } from '../game-data/types'
import { SKILL_DEFINITION_ASSET_KIND } from '../game-data/runtimeAssetKinds'
import type { CanonicalGameStateV1 } from '../game-state/types'
import { isGalvanized } from './galvanization'

export const CASH_SCIENCE_SUBSKILLS = Object.freeze({
  lifetime: 'subskill.cashScience.lifetime',
  decay: 'subskill.cashScience.decay',
  production: 'subskill.cashScience.production',
  paidOvertime: 'subskill.cashScience.paidOvertime',
  appliedScience: 'subskill.cashScience.appliedScience',
} as const)

export const SRS_AUGMENTS = Object.freeze({
  hotStart: 'subskill.srs.hotStart',
  afterglow: 'subskill.srs.afterglow',
  deepExposure: 'subskill.srs.deepExposure',
  focusedBeam: 'subskill.srs.focusedBeam',
  researchConversion: 'subskill.srs.researchConversion',
  researchActivity: 'subskill.srs.researchActivity',
  stellarMemory: 'subskill.srs.stellarMemory',
} as const)

export const MANUAL_LABOUR_AUGMENTS = Object.freeze({
  handAssembly: 'subskill.manualLabour.handAssembly',
  practice: 'subskill.manualLabour.practice',
  workingSmarter: 'subskill.manualLabour.workingSmarter',
  patientHands: 'subskill.manualLabour.patientHands',
} as const)

/** Independent sequential branch: each node retains all earlier Tinker rewards. */
export const MANUAL_FACILITY_AUGMENTS = Object.freeze([
  { id: 'subskill.manualLabour.managers', facilityId: 'ai_managers' },
  { id: 'subskill.manualLabour.servers', facilityId: 'servers' },
  { id: 'subskill.manualLabour.dataCenters', facilityId: 'data_centers' },
  { id: 'subskill.manualLabour.planets', facilityId: 'planets' },
  { id: 'subskill.manualLabour.matrioshka', facilityId: 'matrioshka_brains' },
  { id: 'subskill.manualLabour.birch', facilityId: 'birch_planets' },
  { id: 'subskill.manualLabour.galactic', facilityId: 'galactic_brains' },
] as const)

export const SWARM_AUGMENTS = Object.freeze({
  headStart: 'subskill.swarm.headStart',
  botnet: 'subskill.swarm.botnet',
  deferredBilling: 'subskill.swarm.deferredBilling',
  pooledPurchases: 'subskill.swarm.pooledPurchases',
  economyOfScale: 'subskill.swarm.economyOfScale',
  steadySupply: 'subskill.swarm.steadySupply',
  selfReplicatingWorkers: 'subskill.swarm.selfReplicatingWorkers',
  stellarSwarm: 'subskill.swarm.stellarSwarm',
  compoundFragments: 'subskill.swarm.compoundFragments',
  reductiveScaling: 'subskill.swarm.reductiveScaling',
} as const)

export const SWARM_AUGMENT_DEFINITIONS = Object.freeze([
  ['headStart', 'superSwarm', 1], ['botnet', 'superSwarm', 3], ['deferredBilling', 'superSwarm', 3],
  ['pooledPurchases', 'megaSwarm', 3], ['economyOfScale', 'megaSwarm', 1],
  ['steadySupply', 'ultimateSwarm', 3], ['selfReplicatingWorkers', 'ultimateSwarm', 5], ['stellarSwarm', 'ultimateSwarm', 4],
  ['compoundFragments', 'productionScaling', 3], ['reductiveScaling', 'productionScaling', 3],
] as const)

export const FRAGMENT_AUGMENTS = Object.freeze({
  parallelLines: 'subskill.fragments.parallelLines',
  sharedBlueprints: 'subskill.fragments.sharedBlueprints',
  compoundInterest: 'subskill.fragments.compoundInterest',
  governmentFunding: 'subskill.fragments.governmentFunding',
  extendedCoverage: 'subskill.fragments.extendedCoverage',
  insuranceClaim: 'subskill.fragments.insuranceClaim',
  peerReview: 'subskill.fragments.peerReview',
  researchGrants: 'subskill.fragments.researchGrants',
  rapidColonisation: 'subskill.fragments.rapidColonisation',
  industrialExpansion: 'subskill.fragments.industrialExpansion',
  missingPieces: 'subskill.fragments.missingPieces',
  completePicture: 'subskill.fragments.completePicture',
} as const)

const FRAGMENT_AUGMENT_DEFINITIONS = [
  ['parallelLines', 'progressiveAssembly', 2],
  ['sharedBlueprints', 'progressiveAssembly', 1],
  ['compoundInterest', 'monetaryPolicy', 2],
  ['governmentFunding', 'monetaryPolicy', 1],
  ['extendedCoverage', 'panelWarranty', 2],
  ['insuranceClaim', 'panelWarranty', 1],
  ['peerReview', 'regulatedAcademia', 2],
  ['researchGrants', 'regulatedAcademia', 1],
  ['rapidColonisation', 'terraformingProtocols', 2],
  ['industrialExpansion', 'terraformingProtocols', 2],
  ['missingPieces', 'fragmentAssembly', 1],
  ['completePicture', 'fragmentAssembly', 3],
] as const

export interface SkillAugmentDefinition {
  readonly id: string
  readonly parentSkillId: string
  readonly cost: number
  readonly requiredSkillIds: readonly string[]
  readonly fragment?: boolean
}

export const SKILL_AUGMENTS: readonly SkillAugmentDefinition[] = Object.freeze(
  [...MANUAL_FACILITY_AUGMENTS.map(({ id }, index) => ({
    id, parentSkillId: 'manualLabour', cost: 1, requiredSkillIds: [index === 0 ? 'manualLabour' : MANUAL_FACILITY_AUGMENTS[index - 1].id],
  })), ...SWARM_AUGMENT_DEFINITIONS.map(([key, parentSkillId, cost]) => ({ id: SWARM_AUGMENTS[key], parentSkillId, cost, requiredSkillIds: [parentSkillId], fragment: parentSkillId === 'productionScaling' })),
  ...FRAGMENT_AUGMENT_DEFINITIONS.map(([key, parentSkillId, cost]) => ({
    id: FRAGMENT_AUGMENTS[key], parentSkillId, cost, requiredSkillIds: [parentSkillId], fragment: true,
  })),
  ...Object.values(MANUAL_LABOUR_AUGMENTS).map(id => Object.freeze({
    id, parentSkillId: 'manualLabour', cost: 1, requiredSkillIds: Object.freeze(id === MANUAL_LABOUR_AUGMENTS.handAssembly ? ['manualLabour'] : [MANUAL_LABOUR_AUGMENTS.handAssembly]),
  })), ...Object.values(CASH_SCIENCE_SUBSKILLS).map((id) => Object.freeze({
    id,
    parentSkillId: 'startHereTree',
    cost: 1,
    requiredSkillIds: Object.freeze(['startHereTree']),
  })),
  ...Object.entries(SRS_AUGMENTS).map(([key, id]) => Object.freeze({
    id, parentSkillId: 'superRadiantScattering',
    cost: key === 'stellarMemory' ? 5 : key === 'hotStart' || key === 'deepExposure' ? 3
      : key === 'researchActivity' ? 2 : 1,
    requiredSkillIds: Object.freeze(
      key === 'stellarMemory' ? [SRS_AUGMENTS.researchActivity, SRS_AUGMENTS.researchConversion] :
      key === 'afterglow' ? [SRS_AUGMENTS.hotStart] :
      key === 'researchConversion' ? [SRS_AUGMENTS.focusedBeam] :
      key === 'researchActivity' ? [SRS_AUGMENTS.deepExposure, SRS_AUGMENTS.focusedBeam] :
      ['superRadiantScattering']),
  }))],
)

export const AUGMENT_BY_ID: ReadonlyMap<string, SkillAugmentDefinition> = new Map(
  SKILL_AUGMENTS.map(augment => [augment.id, augment]),
)
const augmentsByParent = new Map<string, SkillAugmentDefinition[]>()
for (const augment of SKILL_AUGMENTS) {
  const group = augmentsByParent.get(augment.parentSkillId)
  if (group) group.push(augment)
  else augmentsByParent.set(augment.parentSkillId, [augment])
}

export function skillAugments(parentSkillId: string): readonly SkillAugmentDefinition[] {
  return augmentsByParent.get(parentSkillId) ?? []
}

export const SUBSKILL_ASSETS: readonly RuntimeGameAsset[] = Object.freeze(
  SKILL_AUGMENTS.map(({ id, cost, requiredSkillIds, fragment = false }) => ({
    id, kind: SKILL_DEFINITION_ASSET_KIND,
    data: {
      cost, refundable: id !== SRS_AUGMENTS.hotStart, isFragment: fragment,
      requiredSkillIds: [...requiredSkillIds], shadowRequirementIds: [],
      exclusiveWithIds: [], unrefundableWithIds: [], effects: [],
      firstRunBlocked: false, purityLine: false, terraLine: false,
      powerLine: false, paragadeLine: false, stellarLine: false,
    },
  })),
)

export function isSubskill(id: string): boolean {
  return AUGMENT_BY_ID.has(id)
}

export function isSubskillUnlocked(state: Readonly<CanonicalGameStateV1>, id: string): boolean {
  const augment = AUGMENT_BY_ID.get(id)
  return augment !== undefined && isGalvanized(state, augment.parentSkillId)
}

export function hasCashScienceSubskill(state: Readonly<CanonicalGameStateV1>, bonus: keyof typeof CASH_SCIENCE_SUBSKILLS): boolean {
  return isGalvanized(state, 'startHereTree') && state.skills.byId[CASH_SCIENCE_SUBSKILLS[bonus]]?.owned === true
}

export function hasSrsAugment(state: Pick<CanonicalGameStateV1, 'skills' | 'challenges'>, bonus: keyof typeof SRS_AUGMENTS): boolean {
  return isGalvanized(state, 'superRadiantScattering') &&
    state.skills.byId.superRadiantScattering?.owned === true &&
    state.skills.byId[SRS_AUGMENTS[bonus]]?.owned === true
}

export function hasManualLabourAugment(state: Pick<CanonicalGameStateV1, 'skills' | 'challenges'>, bonus: keyof typeof MANUAL_LABOUR_AUGMENTS): boolean {
  return isGalvanized(state, 'manualLabour') && state.skills.byId.manualLabour?.owned === true && state.skills.byId[MANUAL_LABOUR_AUGMENTS[bonus]]?.owned === true
}

export function hasSwarmAugment(state: Pick<CanonicalGameStateV1, 'skills' | 'challenges'>, key: keyof typeof SWARM_AUGMENTS): boolean {
  const parent = SWARM_AUGMENT_DEFINITIONS.find(([name]) => name === key)![1]
  return isGalvanized(state, parent) && state.skills.byId[parent]?.owned === true && state.skills.byId[SWARM_AUGMENTS[key]]?.owned === true
}
