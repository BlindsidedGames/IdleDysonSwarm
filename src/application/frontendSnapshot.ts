import { realitySpeedSources } from '../simulation/realityTranscendence'
import { builtByHandTinkerGoal } from '../simulation/canonicalGoalProgression'
import { projectInfinityTimeBonus, type InfinityTimeBonusProgress } from '../simulation/infinityTimeBonus'
import { challengeAllowsTinker, effectiveDivisions, quantumDoubleIpEnabled, isBreakInfinityEnabled, infinityChallenges } from '../simulation/infinityChallenges'
import { deriveDiscoveryEffects, type DiscoveryEffects } from '../simulation/discoveryEffects'
import { EMPTY_DISCOVERY } from '../simulation/discovery'
import { hasReachedOverflow, OVERFLOW_BOT_CAP } from '../simulation/overflowBoundary'
import type { DeepReadonly } from '../core/contracts'
import { clampUnitInterval } from '../core/clampUnitInterval'
import { deepFreezePlainGraph } from '../core/deepFreezePlainGraph'
import { isSafeNonNegativeInteger } from '../core/finiteNonNegativeNumber'
import { sameOrderedStrings } from '../core/sameOrderedStrings'
import type { DysonCompatibilityTuning } from '../game-state/compatibilityTuning'
import type { DysonSkillEffectEvaluationSnapshot } from '../game-state/skillEffectEvaluationSnapshot'
import { botBoostMultiplier } from '../simulation/botBoost'
import {
  DREAM_EDUCATION_IDS,
  type CanonicalFacilityId,
  type CanonicalGameStateV1,
  type DreamEducationId,
  type DreamUpgradeFlag,
  type DreamState,
  type InfinityCycleHistoryEntry,
  type TimelineState,
} from '../game-state/types'
import {
  deriveAvocadoMultiplier,
  feedAllToAvocado,
  type AvocadoFeedSource,
  type AvocadoMultiplierBreakdown,
} from '../simulation/avocadoDomain'
import {
  AVOCADO_MEDITATION_SKILL_POINT_REWARD,
  completeCanonicalAvocadoMeditationStep,
} from '../simulation/avocadoMeditation'
import {
  applyCanonicalBlackHoleReset,
  applyCanonicalDreamReset,
} from '../simulation/canonicalDreamReset'
import {
  deriveBasicDysonState,
  type DerivedBasicDysonState,
  type DysonPresentationTuning,
  type DysonDerivationIssue,
  type DysonEntitlements,
} from '../simulation/canonicalDysonDerivation'
import {
  deriveCanonicalDreamDerivedFacts,
  type CanonicalDreamDerivedFactsResult,
} from '../simulation/canonicalDreamDerivedFacts'
import {
  isCanonicalFacilityVisible,
  previewCanonicalFacilityPurchase,
  type CanonicalFacilityPurchasePreview,
} from '../simulation/canonicalDysonCommands'
import {
  availableCanonicalInfinityShopPoints,
  CANONICAL_INFINITY_SHOP_ITEM_IDS,
  purchaseCanonicalInfinityShopItem,
  type CanonicalInfinityShopItemId,
} from '../simulation/canonicalInfinityShop'
import {
  previewCanonicalSkillCatalog,
  type CanonicalSkillCatalogPreview,
} from '../simulation/canonicalSkillTransactions'
import {
  purchaseSimulationUpgrade,
  SIMULATION_UPGRADE_DEFINITIONS,
  startDreamEducation,
  findSimulationUpgradeCanonicalGaps,
} from '../simulation/dreamEducationUpgrades'
import {
  purchaseDreamFoundationalInformation,
  type DreamPurchaseCommand,
} from '../simulation/dreamFoundationalInformation'
import {
  purchaseDreamSpaceAge,
  type DreamSpaceAgePurchase,
} from '../simulation/dreamSpaceAge'
import {
  BASIC_DYSON_FACILITY_IDS,
  type BasicDysonFacilityId,
} from '../simulation/dysonFacilities'
import {
  DYSON_FACILITY_DEFINITIONS,
  DYSON_FACILITY_IDS,
  MEGA_STRUCTURE_FACILITY_IDS,
} from '../simulation/dysonFacilityCatalog'
import {
  divideContinuous,
  multiplyContinuous,
} from '../simulation/numeric'
import {
  infinityPointsPerMinute,
  ordinaryInfinityBotThreshold,
  projectBreakInfinityPresentationControl,
  projectInfinityProgress,
  type BreakInfinityPresentationControl,
  type InfinityProgressFacts,
} from '../simulation/infinityCycle'
import {
  availableQuantumPoints,
  findQuantumUpgradeCanonicalGaps,
  previewQuantumUpgradeSections,
  maximumQuantumUpgradeQuantity,
  purchaseQuantumUpgrade,
  QUANTUM_CONSTANTS,
  QUANTUM_UPGRADE_DEFINITIONS,
  QUANTUM_UPGRADE_IDS,
  quantumUpgradeCost,
  type QuantumUpgradeId,
  type QuantumUpgradeSectionPreview,
} from '../simulation/quantumUpgrades'
import {
  findRealityUpgradeCanonicalGaps,
  purchaseRealityUpgrade,
  REALITY_UPGRADE_DEFINITIONS,
  REALITY_UPGRADE_IDS,
  type RealityUpgradeId,
} from '../simulation/realityUpgrades'
import {
  advanceUniverseDesignation,
  advanceRealityWorkers,
  gatherRealityInfluence,
  realityInfluenceGenerationStarted,
  type RealityWorkerAdvanceStatus,
  type RealityWorkerTuning,
} from '../simulation/realityWorkers'
import {
  selectCanonicalTinkerUiFacts,
  type CanonicalTinkerUiFacts,
  type CanonicalTinkerRuntimeState,
} from '../simulation/canonicalTinker'
import { withCanonicalBotAllocation } from '../simulation/canonicalBotAllocation'
import {
  previewCanonicalResearchPurchase,
  selectCanonicalResearchPresentationFacts,
  UNITY_RESEARCH_PRESENTATION_ORDER,
  type CanonicalResearchPurchasePreview,
} from '../simulation/researchAutomation'
import { deriveSecretBuffs } from '../simulation/secretBuffs'
import { STORED_TIME_MAXIMUM_SECONDS, upgradeStoredTimeCapacity } from '../simulation/timeResources'
import { MAXIMUM_OFFLINE_BOOST_MULTIPLIER } from '../simulation/offlineBoost'
import {
  CANONICAL_PLAYER_COMMAND_KINDS,
  CANONICAL_PLAYER_COMMAND_SUPPORT,
  type CanonicalPlayerCommand,
  type CanonicalPlayerCommandKind,
} from './canonicalPlayerCommands'
import type { CanonicalRuntimeState } from './canonicalRuntimeSession'
import type {
  ApplicationCommandEnvelope,
  ApplicationRevision,
  ApplicationSnapshot,
  BlockingStartupOutcome,
  CheckpointState,
  ExclusiveOperation,
  ReadySource,
} from './contracts'

export const FRONTEND_GAMEPLAY_SNAPSHOT_VERSION = 2 as const

export const FRONTEND_COMMAND_FAMILIES = Object.freeze([
  'discovery',
  'reality-transcendence',
  'boost',
  'dyson',
  'research',
  'skill',
  'dream',
  'reality',
  'quantum',
  'challenge',
  'infinity',
  'avocado',
  'time',
  'settings',
  'statistics',
  'navigation',
  'tinker',
] as const)

export type FrontendCommandFamily =
  (typeof FRONTEND_COMMAND_FAMILIES)[number]

const DREAM_FOUNDATIONAL_PURCHASES = Object.freeze([
  'hunters',
  'gatherers',
  'community-boost',
  'factories-boost',
] as const satisfies readonly DreamPurchaseCommand[])

const DREAM_SPACE_AGE_PURCHASES = Object.freeze([
  'solar',
  'fusion',
] as const satisfies readonly DreamSpaceAgePurchase[])

export const FRONTEND_SIMULATION_FOUNDATIONAL_PANEL_IDS =
  Object.freeze([
    'hunters',
    'gatherers',
    'community',
    'housing',
    'villages',
    'workers',
    'cities',
  ] as const)

export type FrontendSimulationFoundationalPanelId =
  (typeof FRONTEND_SIMULATION_FOUNDATIONAL_PANEL_IDS)[number]

export const FRONTEND_SIMULATION_INFORMATION_PANEL_IDS =
  Object.freeze([
    'engineering',
    'shipping',
    'world-trade',
    'world-peace',
    'mathematics',
    'advanced-physics',
    'factories',
    'bots',
    'rockets',
  ] as const)

export type FrontendSimulationInformationPanelId =
  (typeof FRONTEND_SIMULATION_INFORMATION_PANEL_IDS)[number]

export const FRONTEND_SIMULATION_SPACE_AGE_PANEL_IDS =
  Object.freeze([
    'solar',
    'fusion',
    'space-factories',
    'railguns',
    'swarm-stats',
  ] as const)

export type FrontendSimulationSpaceAgePanelId =
  (typeof FRONTEND_SIMULATION_SPACE_AGE_PANEL_IDS)[number]

const SIMULATION_UPGRADE_SECTIONS = Object.freeze({
  countermeasures: Object.freeze([
    'counterMeteor',
    'counterAi',
    'counterGw',
  ] as const satisfies readonly DreamUpgradeFlag[]),
  education: Object.freeze([
    'engineering1',
    'engineering2',
    'engineering3',
    'shipping1',
    'shipping2',
    'worldTrade1',
    'worldTrade2',
    'worldTrade3',
    'worldPeace1',
    'worldPeace2',
    'worldPeace3',
    'worldPeace4',
    'mathematics1',
    'mathematics2',
    'mathematics3',
    'advancedPhysics1',
    'advancedPhysics2',
    'advancedPhysics3',
    'advancedPhysics4',
  ] as const satisfies readonly DreamUpgradeFlag[]),
  foundational: Object.freeze([
    'hunter1',
    'hunter2',
    'hunter3',
    'hunter4',
    'gatherer1',
    'gatherer2',
    'gatherer3',
    'gatherer4',
    'workerBoost',
    'citiesBoost',
  ] as const satisfies readonly DreamUpgradeFlag[]),
  information: Object.freeze([
    'factoriesBoost',
    'bots1',
    'bots2',
    'rockets1',
    'rockets2',
    'rockets3',
  ] as const satisfies readonly DreamUpgradeFlag[]),
  spaceAge: Object.freeze([
    'sfacs1',
    'sfacs2',
    'sfacs3',
    'railguns1',
    'railguns2',
  ] as const satisfies readonly DreamUpgradeFlag[]),
})

const REALITY_UPGRADE_SECTIONS = Object.freeze({
  translation: Object.freeze(
    REALITY_UPGRADE_IDS.filter((id) => id.startsWith('translation')),
  ),
  speed: Object.freeze(
    REALITY_UPGRADE_IDS.filter((id) => id.startsWith('speed')),
  ),
  qualityOfLife: Object.freeze([
    'doubleTimeOwned',
    'workerAutoConvert',
  ] as const satisfies readonly RealityUpgradeId[]),
})

const AVOCADO_FEED_SOURCES = Object.freeze([
  'infinity-points',
  'influence',
  'strange-matter',
] as const satisfies readonly AvocadoFeedSource[])

type CommandSupportEntry =
  (typeof CANONICAL_PLAYER_COMMAND_SUPPORT)[CanonicalPlayerCommandKind]

type RequirementFromSupport<TSupport> =
  TSupport extends {
    readonly requires: readonly (infer TRequirement extends string)[]
  }
    ? TRequirement
    : never

export type FrontendCommandRequirement =
  RequirementFromSupport<CommandSupportEntry>

export type FrontendCommandRequirementReadiness = Readonly<
  Partial<Record<FrontendCommandRequirement, boolean>>
>

export type FrontendDefinitionDomain =
  | 'dream-upgrades'
  | 'quantum-upgrades'
  | 'reality-upgrades'

export interface FrontendDefinitionDomainCoverage {
  readonly complete: boolean
  readonly gaps: readonly string[]
}

export interface FrontendDefinitionCoverage {
  readonly complete: boolean
  readonly domains: Readonly<
    Record<FrontendDefinitionDomain, FrontendDefinitionDomainCoverage>
  >
}

export type FrontendCommandRouteStatus =
  | 'available'
  | 'definition-gap'
  | 'missing-runtime-requirement'
  | 'unsupported'

export interface FrontendCommandAvailability {
  readonly kind: CanonicalPlayerCommandKind
  readonly family: FrontendCommandFamily
  readonly supported: boolean
  /**
   * Means the backend route is present and its composition requirements are
   * available. It does not claim that a particular command payload is
   * affordable, unlocked, or otherwise eligible in the current game state.
   */
  readonly routeAvailable: boolean
  readonly status: FrontendCommandRouteStatus
  readonly authority: string
  readonly blocker: string | null
  readonly requirements: readonly FrontendCommandRequirement[]
  readonly missingRequirements: readonly FrontendCommandRequirement[]
  readonly definitionGaps: readonly string[]
}

export interface FrontendCommandFamilyAvailability {
  readonly family: FrontendCommandFamily
  readonly commandKinds: readonly CanonicalPlayerCommandKind[]
  readonly supportedCount: number
  readonly routeAvailableCount: number
}

export interface FrontendCommandAvailabilityIndex {
  readonly byKind: Readonly<
    Record<CanonicalPlayerCommandKind, FrontendCommandAvailability>
  >
  readonly byFamily: Readonly<
    Record<FrontendCommandFamily, FrontendCommandFamilyAvailability>
  >
}

export interface FrontendCanonicalResources {
  readonly dyson: {
    readonly money: number
    readonly science: number
    readonly bots: number
    readonly workers: number
    readonly researchers: number
  }
  readonly infinity: {
    readonly points: bigint
    readonly spentPoints: bigint
    readonly availablePoints: bigint
    readonly secretsOfTheUniverse: bigint
    readonly permanentSkillPoints: bigint
  }
  readonly skills: {
    readonly points: bigint
    readonly fragments: bigint
  }
  readonly reality: {
    readonly universeDesignationCount: bigint
    readonly workersReady: bigint
    readonly workerGenerationProgress: number
    readonly influence: number
  }
  readonly quantum: {
    readonly pointsEarned: bigint
    readonly pointsSpent: bigint
    readonly availablePoints: bigint
    readonly permanentSecrets: bigint
    readonly influenceSpeedBonus: bigint
    readonly cashBonusLevels: bigint
    readonly scienceBonusLevels: bigint
    readonly timeBonusLevel: number
  }
  readonly avocado: {
    readonly infinityPoints: number
    readonly influence: number
    readonly strangeMatter: number
    readonly overflowMultiplier: number
    readonly overflowPoints: bigint
  }
  readonly dream: DeepReadonly<DreamState['resources']> & {
    readonly strangeMatter: number
  }
  readonly time: {
    readonly storedTimeAvailableSeconds: number
    readonly storedTimeCapacitySeconds: number
    readonly offlineBoost?: { readonly multiplier: number }
    readonly maximumOfflineBoostMultiplier: number
    readonly offlineBoostAutoResume?: 'off' | 'last' | 'max'
  }
}

type TimelineProgression = Pick<
  TimelineState,
  'processing' | 'infinityCycleSeconds'
> & {
  readonly doubleTime: Pick<TimelineState['doubleTime'], 'unlocked'>
}

export interface FrontendCanonicalProgression {
  readonly challenges?: Readonly<import('../game-state/types').InfinityChallengeState>
  readonly meta: DeepReadonly<CanonicalGameStateV1['meta']>
  readonly dyson: DeepReadonly<
    Omit<
      CanonicalGameStateV1['dyson'],
      'money' | 'science' | 'bots' | 'workers' | 'researchers'
    >
  >
  readonly infinity: DeepReadonly<
    Omit<
      CanonicalGameStateV1['infinity'],
      | 'points'
      | 'spentPoints'
      | 'secretsOfTheUniverse'
      | 'permanentSkillPoints'
    >
  >
  readonly skills: DeepReadonly<
    Omit<CanonicalGameStateV1['skills'], 'points' | 'fragments'>
  >
  readonly realityTranscendence?: DeepReadonly<CanonicalGameStateV1['realityTranscendence']>
  readonly discovery?: DeepReadonly<CanonicalGameStateV1['discovery']>
  readonly research: DeepReadonly<CanonicalGameStateV1['research']>
  readonly reality: DeepReadonly<
    Pick<CanonicalGameStateV1['reality'], 'autoGather'>
  >
  readonly quantum: DeepReadonly<
    Pick<
      CanonicalGameStateV1['quantum'],
      'divisionsPurchased' | 'unlocks' | 'buyMode'
    >
  >
  readonly avocado: DeepReadonly<
    Pick<CanonicalGameStateV1['avocado'], 'unlocked'>
  >
  readonly timeline: DeepReadonly<TimelineProgression>
  readonly secretProgress: DeepReadonly<
    CanonicalGameStateV1['secretProgress']
  >
  readonly dream: DeepReadonly<
    Omit<DreamState, 'resources' | 'strangeMatter'>
  >
  readonly statistics: DeepReadonly<
    CanonicalGameStateV1['statistics']
  >
}

export interface FrontendSnapshotContext {
  readonly unlockAllTabs?: boolean
  readonly runtimeRequirements?: FrontendCommandRequirementReadiness
  readonly dysonPresentationTuning?: Readonly<DysonPresentationTuning>
  readonly compatibilityTuning: Readonly<DysonCompatibilityTuning>
  readonly evaluationSnapshot: Readonly<DysonSkillEffectEvaluationSnapshot>
  readonly entitlements: Readonly<DysonEntitlements>
  readonly tinker: Readonly<CanonicalTinkerRuntimeState>
  readonly realityWorkerTuning: Readonly<RealityWorkerTuning>
  /**
   * The event-time facade owns Quantum Leap preview because exact artifact
   * points and reset validation depend on its captured definitions/assets.
   */
  readonly quantumLeap: FrontendQuantumLeapPreview
  readonly storedTimeCheater: boolean
  readonly selectedSkillPresetSlot:
    CanonicalRuntimeState['selectedSkillPresetSlot']
  readonly lastSkillPresetApplication:
    CanonicalRuntimeState['lastSkillPresetApplication']
  readonly presentationEvents:
    CanonicalRuntimeState['presentationEvents']
  readonly previewDemand?: FrontendGameplayPreviewDemand
  readonly previousPreviews?: DeepReadonly<FrontendGameplayPreviews>
  /**
   * Previous detached projection owned by the application. Expensive
   * destination-only facts and unchanged domain slices may retain their
   * identity while a different destination is active.
   */
  readonly previousGameplay?: DeepReadonly<FrontendGameplaySnapshot>
}

export type FrontendApplicationSnapshotContext = Pick<
  FrontendSnapshotContext,
  | 'runtimeRequirements'
  | 'dysonPresentationTuning'
  | 'quantumLeap'
  | 'realityWorkerTuning'
  | 'previewDemand'
  | 'previousPreviews'
  | 'previousGameplay'
>

export interface FrontendQuantumLeapPreview {
  readonly eligible: boolean
  readonly code: string
  readonly branch: 'reset' | 'entanglement' | null
  readonly artifactSkillPoints: bigint | null
  readonly definitionGap: string | null
}

export interface FrontendResearchCatalogPreview {
  readonly complete: boolean
  readonly issue: string | null
  readonly purchases: readonly CanonicalResearchPurchasePreview[]
  readonly cards: readonly FrontendResearchCardPreview[]
}

export interface FrontendResearchCardPreview
  extends CanonicalResearchPurchasePreview {
  readonly prerequisitesMet: boolean
  readonly visible: boolean
  readonly maxed: boolean
  readonly automationActive: boolean
  readonly effectKind: 'percentage' | 'panel-lifetime-seconds'
  readonly perLevelEffect: number
  readonly currentEffect: number
  readonly projectedEffect: number
  readonly passiveProgress: number
}

export interface FrontendInfinityShopPreview {
  readonly itemId: CanonicalInfinityShopItemId
  readonly eligible: boolean
  readonly cost: bigint
  readonly code: string
  readonly definitionGap: string | null
}

export interface FrontendDreamPurchasePreview<
  TPurchase extends string,
> {
  readonly purchase: TPurchase
  readonly eligible: boolean
  readonly cost: number
  readonly code: string
}

export interface FrontendDreamUpgradePreview {
  readonly upgradeId: DreamUpgradeFlag
  readonly eligible: boolean
  readonly cost: number
  readonly code: string
  readonly definitionGap: string | null
}

export interface FrontendDreamEducationPreview {
  readonly educationId: DreamEducationId
  readonly eligible: boolean
  readonly cost: number
  readonly code: string
}

export interface FrontendDreamResetPreview {
  readonly eligible: boolean
  readonly code: string
  readonly cause: string | null
  readonly requestedReward: number
  readonly rewardCapped?: boolean
  readonly definitionGaps: readonly string[]
}

export interface FrontendRealityUpgradePreview {
  readonly upgradeId: RealityUpgradeId
  readonly eligible: boolean
  readonly cost: number
  readonly code: string
  readonly definitionGap: string | null
}

export interface FrontendQuantumUpgradePreview {
  readonly maximumQuantity: bigint | null
  readonly upgradeId: QuantumUpgradeId
  readonly eligible: boolean
  readonly cost: bigint
  readonly code: string
  readonly definitionGap: string | null
}

export interface FrontendAvocadoFeedPreview {
  readonly source: AvocadoFeedSource
  readonly eligible: boolean
  readonly amount: number
  readonly code: string
}

export interface FrontendStoredCapacityPreview {
  readonly eligible: boolean
  readonly code: string
  readonly currentCapacitySeconds: number
  readonly nextCapacitySeconds: number
  readonly consumesStoredSeconds: number
}

export type FrontendDysonSwarmVisualizationFacts =
  | {
      readonly phase: 'stellar-swarm'
      readonly activePanels: number
      readonly completion: number
    }
  | {
      readonly phase: 'galaxy'
      readonly starsSurrounded: number
      readonly completion: number
    }
  | {
      readonly phase: 'galaxy-group'
      readonly galaxiesEngulfed: number
      readonly completion: number
    }

export interface FrontendDysonPresentationFacts {
  readonly swarmScale: {
    readonly activePanels: number
    readonly starsSurrounded: number
    readonly galaxiesEngulfed: number
  }
  readonly activePanelMetric: {
    readonly kind:
      | 'active-panels'
      | 'stars-surrounded'
      | 'galaxies-engulfed'
    readonly value: number
  }
  readonly currentGoal:
    | {
        readonly kind:
          | 'create-bots'
          | 'build-assembly-lines'
          | 'tinkers'
          | 'have-active-panels'
          | 'own-planets'
          | 'decay-panels'
          | 'surround-stars'
          | 'engulf-galaxies'
          | 'reach-bots'
        readonly target: number
      }
  readonly swarmVisualization:
    FrontendDysonSwarmVisualizationFacts
  readonly facilities: Readonly<
    DerivedBasicDysonState['facilityFacts']
  >
}

export type FrontendDysonDerivedFacts =
  | {
      readonly status: 'ready'
      readonly value: Omit<
        DerivedBasicDysonState,
        'nextEvaluationSnapshot' | 'megaRates'
      > & {
        readonly presentation: FrontendDysonPresentationFacts
      }
    }
  | {
      readonly status: 'unavailable'
      readonly issues: readonly DysonDerivationIssue[]
    }

export interface FrontendRealityDerivedFacts {
  readonly status: RealityWorkerAdvanceStatus
  readonly generationPerSecond: number
  /** Unity's full-bar fast-generation presentation is projected canonically. */
  readonly workerGenerationFillFraction: number
  readonly workerBatchSize: bigint
  /** Unity labels the active batch with the next consumed universe number. */
  readonly nextUniverseDesignation: bigint
  /** Bounded Unity WorkerFillPercent equivalent for presentation controls. */
  readonly workerBatchFillFraction: number
  /**
   * Unity halts manual consumption at a full batch until Gather Influence is
   * accepted. Automatic gathering remains running at the same boundary.
   */
  readonly consumptionStatus: 'running' | 'halted'
  readonly autoGatherEnabled: boolean
  /** Display-only Artifact projection; the UI does not infer upgrade rules. */
  readonly artifact: {
    readonly replacements: readonly {
      readonly source: string
      readonly replacement: string
    }[]
    readonly progressLabel: 'undefined' | 'cpu-time'
    /** Unity character-scramble interval; null once Speed VIII stops it. */
    readonly scrambleIntervalSeconds: number | null
  }
}

export interface FrontendDreamDerivedFacts {
  /**
   * Production facts describe the current shared-step Dream rate basis.
   * The application prepares this multiplier from permanent game-speed state;
   * frontends must not infer or apply an additional multiplier.
   */
  readonly productionBasis: 'current-rate'
  readonly effectiveDoubleTimeMultiplier: number
  readonly result: CanonicalDreamDerivedFactsResult
}

export type FrontendSimulationEra =
  | 'foundational'
  | 'information'
  | 'space-age'

export interface FrontendSimulationsDerivedFacts {
  /** Highest live-production era reached in the current Simulation. */
  readonly currentEra: FrontendSimulationEra
  /**
   * Unity-authored live panel visibility. The frontend may arrange these
   * panels responsively, but must not infer unlocks from resource values.
   */
  readonly eras: {
    readonly foundational: {
      readonly visible: true
      readonly visiblePanelIds:
        readonly FrontendSimulationFoundationalPanelId[]
    }
    readonly information: {
      readonly visible: boolean
      readonly visiblePanelIds:
        readonly FrontendSimulationInformationPanelId[]
    }
    readonly spaceAge: {
      readonly visible: boolean
      readonly visiblePanelIds:
        readonly FrontendSimulationSpaceAgePanelId[]
    }
  }
  /** Canonical live values needed by the era panels. */
  readonly live: {
    readonly resources: DeepReadonly<DreamState['resources']>
    readonly education: DeepReadonly<DreamState['education']>
    readonly timers: DeepReadonly<DreamState['timers']>
    readonly railgun: DeepReadonly<DreamState['railgun']>
    readonly production: CanonicalDreamDerivedFactsResult
  }
  readonly resets: {
    readonly count: bigint
    readonly disasterStage: bigint
    readonly automatic: FrontendDreamResetPreview
    readonly blackHole: FrontendDreamResetPreview
  }
  /**
   * Unity's permanent ResearchManager panels. Only unowned panels whose
   * authored prerequisites are met are included; affordability remains in
   * the corresponding command preview.
   */
  readonly permanentUpgrades: {
    readonly simulationCategoryVisible: boolean
    readonly simulation: {
      readonly countermeasures: readonly DreamUpgradeFlag[]
      readonly education: readonly DreamUpgradeFlag[]
      readonly foundational: readonly DreamUpgradeFlag[]
      readonly information: readonly DreamUpgradeFlag[]
      readonly spaceAge: readonly DreamUpgradeFlag[]
    }
    readonly realityCategoryVisible: boolean
    readonly anomalyCategoryVisible: boolean
    readonly reality: {
      readonly translation: readonly RealityUpgradeId[]
      readonly speed: readonly RealityUpgradeId[]
      readonly qualityOfLife: readonly RealityUpgradeId[]
    }
  }
}

export type FrontendStoryChapterId =
  | 'chapter-1'
  | 'chapter-2'
  | 'chapter-3'
  | 'chapter-4'
  | 'chapter-5'
  | 'chapter-6'

export type FrontendStoryPassageId =
  | 'chapter-1-intro'
  | 'chapter-1-part-2'
  | 'chapter-1-part-3'
  | 'chapter-2-intro'
  | 'chapter-2-part-2'
  | 'chapter-2-part-3'
  | 'chapter-3-intro'
  | 'chapter-3-part-2'
  | 'chapter-4-intro'
  | 'chapter-4-part-2'
  | 'chapter-4-part-3'
  | 'chapter-4-part-4'
  | 'chapter-4-part-5'
  | 'chapter-4-part-6'
  | 'chapter-4-part-7'
  | 'chapter-4-part-8'
  | 'chapter-4-part-9'
  | 'chapter-4-part-10'
  | 'chapter-5-part-1'
  | 'chapter-5-part-2'
  | 'chapter-5-part-3'
  | 'chapter-5-part-4'
  | 'chapter-5-part-5'
  | 'chapter-6-translation'
  | 'chapter-6-speed'
  | 'chapter-6-complete'

/** Unity StoryManager visibility, projected without presentation copy. */
export interface FrontendStoryDerivedFacts {
  readonly visibleChapterIds: readonly FrontendStoryChapterId[]
  readonly visiblePassageIds: readonly FrontendStoryPassageId[]
  readonly avocatoEntryVisible: boolean
}

export interface FrontendGameplayDerivedFacts {
  readonly realityTranscendence?: ReturnType<typeof realitySpeedSources>
  readonly discovery?: DiscoveryEffects
  readonly dyson: FrontendDysonDerivedFacts
  readonly dysonBotDistribution: {
    readonly workersFraction: number
    readonly scientistsFraction: number
  }
  readonly infinity: InfinityProgressFacts & {
    readonly elapsedSeconds: number
    readonly resetSpeedMultiplier: number
    readonly timeBonusSeconds: number
    readonly timeBonusBaseReward: bigint
    readonly timeBonus?: InfinityTimeBonusProgress
    readonly currentRunIpPerMinute: number
    readonly currentRunPeakIpPerMinute: number
    readonly currentRunPeakReward: bigint
    readonly currentRunPeakSeconds?: number
    readonly currentIpPerMinute: number
    readonly peakIpPerMinute: number
    readonly peakReward: bigint
  }
  readonly dream: FrontendDreamDerivedFacts
  readonly simulations: FrontendSimulationsDerivedFacts
  readonly reality: FrontendRealityDerivedFacts
  readonly story: FrontendStoryDerivedFacts
  readonly avocado: AvocadoMultiplierBreakdown
}

export interface FrontendDysonVisibility {
  readonly showTinker: boolean
  readonly visibleFacilityIds: readonly CanonicalFacilityId[]
  readonly showNextFacilityTeaser: boolean
}

export interface FrontendGameplayVisibility {
  readonly allTabsUnlocked?: boolean
  readonly dyson: FrontendDysonVisibility
  readonly research: {
    readonly routeUnlocked: boolean
  }
  readonly skills: {
    readonly routeVisible: boolean
    readonly routeUnlocked: boolean
  }
  readonly infinity: {
    readonly routeVisible: boolean
    readonly routeUnlocked: boolean
    readonly unlockProgress: {
      readonly currentBots: number
      readonly requiredBots: number
      readonly fraction: number
    }
  }
  readonly reality: {
    readonly routeVisible: boolean
    /**
     * WorkerService is the Unity authority: one Quantum Point or the complete
     * Secrets collection unlocks Reality.
     */
    readonly routeUnlocked: boolean
    readonly unlockProgress: {
      readonly currentSecrets: bigint
      readonly requiredSecrets: bigint
      readonly fraction: number
    }
  }
  readonly simulations: {
    readonly routeVisible: boolean
    readonly routeUnlocked: boolean
    readonly unlockProgress: {
      readonly currentInfluence: number
      readonly requiredInfluence: number
      readonly fraction: number
    }
  }
  readonly quantum: {
    readonly routeVisible: boolean
    readonly routeUnlocked: boolean
    readonly unlockProgress: {
      readonly currentInfinityPoints: bigint
      readonly requiredInfinityPoints: bigint
      readonly fraction: number
    }
  }
}

export type FrontendTinkerRuntimeFacts =
  | {
      readonly status: 'ready'
      readonly value: CanonicalTinkerUiFacts
      readonly solidProgressThresholdPerSecond?: number
    }
  | {
      readonly status: 'unavailable'
      readonly issues: readonly DysonDerivationIssue[]
    }

export interface FrontendRuntimeFacts {
  readonly tinker: FrontendTinkerRuntimeFacts
  readonly storedTimeCheater: boolean
  readonly selectedSkillPresetSlot:
    CanonicalRuntimeState['selectedSkillPresetSlot']
  readonly lastSkillPresetApplication:
    CanonicalRuntimeState['lastSkillPresetApplication']
  readonly presentationEvents:
    CanonicalRuntimeState['presentationEvents']
}

export interface FrontendGameplayPreviews {
  readonly dyson: {
    readonly facilities: readonly CanonicalFacilityPurchasePreview[]
  }
  readonly research: FrontendResearchCatalogPreview
  readonly skills: CanonicalSkillCatalogPreview
  readonly dream: {
    readonly foundational:
      readonly FrontendDreamPurchasePreview<DreamPurchaseCommand>[]
    readonly spaceAge:
      readonly FrontendDreamPurchasePreview<DreamSpaceAgePurchase>[]
    readonly upgrades: readonly FrontendDreamUpgradePreview[]
    readonly education: readonly FrontendDreamEducationPreview[]
    readonly automaticReset: FrontendDreamResetPreview
    readonly blackHoleReset: FrontendDreamResetPreview
  }
  readonly reality: {
    readonly upgrades: readonly FrontendRealityUpgradePreview[]
    readonly gatherInfluence: {
      readonly eligible: boolean
      readonly amount: number
      readonly code: string
    }
  }
  readonly quantum: {
    readonly upgrades: readonly FrontendQuantumUpgradePreview[]
    readonly sections: readonly QuantumUpgradeSectionPreview[]
    readonly leap: FrontendQuantumLeapPreview
  }
  readonly infinity: {
    readonly shop: readonly FrontendInfinityShopPreview[]
    readonly breakTarget: BreakInfinityPresentationControl
  }
  readonly avocado: {
    readonly overflow: { readonly eligible: boolean; readonly threshold: number }
    readonly feeds: readonly FrontendAvocadoFeedPreview[]
    readonly meditation: {
      readonly eligible: boolean
      readonly requiredStepIndex: number | null
      readonly code: string
      readonly skillPointReward: bigint
    }
  }
  readonly time: {
    readonly storedCapacity: FrontendStoredCapacityPreview
    readonly storedSpend: {
      readonly maximumSeconds: number
      readonly commitFirstRequired: true
    }
  }
}

/**
 * Identifies the active gameplay destination. Preview and derived selectors
 * use it to rebuild only facts the visible route can consume. `all` preserves
 * the complete stateless selector contract for non-UI callers, while `none`
 * lets callers intentionally reuse all destination-only projections.
 */
export type FrontendGameplayPreviewDemand =
  | 'all'
  | 'none'
  | 'bots'
  | 'research'
  | 'skills'
  | 'infinity'
  | 'reality'
  | 'simulations'
  | 'quantum'
  | 'avocato'
  | 'offline-time'
  | 'story'
  | 'wiki'
  | 'statistics'
  | 'store'
  | 'debug'
  | 'settings'

export interface FrontendGameplaySnapshot {
  readonly version: typeof FRONTEND_GAMEPLAY_SNAPSHOT_VERSION
  readonly modelVersion: CanonicalGameStateV1['modelVersion']
  readonly resources: DeepReadonly<FrontendCanonicalResources>
  readonly progression: DeepReadonly<FrontendCanonicalProgression>
  readonly derived: DeepReadonly<FrontendGameplayDerivedFacts>
  readonly visibility: DeepReadonly<FrontendGameplayVisibility>
  readonly runtime: DeepReadonly<FrontendRuntimeFacts>
  readonly commands: DeepReadonly<FrontendCommandAvailabilityIndex>
  readonly previews: DeepReadonly<FrontendGameplayPreviews>
  readonly definitionCoverage: DeepReadonly<FrontendDefinitionCoverage>
}

export type FrontendApplicationSnapshot =
  | {
      readonly version: typeof FRONTEND_GAMEPLAY_SNAPSHOT_VERSION
      readonly phase: 'idle' | 'starting'
    }
  | {
      readonly version: typeof FRONTEND_GAMEPLAY_SNAPSHOT_VERSION
      readonly phase: 'blocked'
      readonly outcome: BlockingStartupOutcome
      readonly error: string
    }
  | {
      readonly version: typeof FRONTEND_GAMEPLAY_SNAPSHOT_VERSION
      readonly phase: 'ready'
      readonly source: ReadySource
      readonly revision: ApplicationRevision
      readonly checkpoint: CheckpointState
      readonly operation: ExclusiveOperation
      readonly gameplay: FrontendGameplaySnapshot
    }

/**
 * Projects the complete application lifecycle envelope. A frontend receives
 * session, state, and durable revisions from this same read boundary as its
 * gameplay facts, so dispatch envelopes cannot be assembled from stale state.
 */
export function selectFrontendApplicationSnapshot(
  application: ApplicationSnapshot<CanonicalRuntimeState>,
  context: Readonly<FrontendApplicationSnapshotContext>,
  sourceOwnership: 'borrowed' | 'detached-frozen' = 'borrowed',
): DeepReadonly<FrontendApplicationSnapshot> {
  switch (application.phase) {
    case 'idle':
    case 'starting':
      return freezeFrontendProjection({
        version: FRONTEND_GAMEPLAY_SNAPSHOT_VERSION,
        phase: application.phase,
      }, sourceOwnership)
    case 'blocked':
      return freezeFrontendProjection({
        version: FRONTEND_GAMEPLAY_SNAPSHOT_VERSION,
        phase: application.phase,
        outcome: application.outcome,
        error: application.error,
      }, sourceOwnership)
    case 'ready':
      return freezeFrontendProjection({
        version: FRONTEND_GAMEPLAY_SNAPSHOT_VERSION,
        phase: 'ready',
        source: application.source,
        revision: Object.freeze({ ...application.revision }),
        checkpoint: Object.freeze({ ...application.checkpoint }),
        operation: application.operation,
        gameplay: selectFrontendGameplaySnapshot(
          application.state.gameState as unknown as Readonly<CanonicalGameStateV1>,
          {
            unlockAllTabs: application.state.unlockAllTabs,
            runtimeRequirements: context.runtimeRequirements,
            compatibilityTuning:
              application.state.compatibilityTuning,
            evaluationSnapshot:
              application.state.evaluationSnapshot,
            entitlements: application.state.entitlements,
            tinker: application.state.tinker,
            realityWorkerTuning: context.realityWorkerTuning,
            dysonPresentationTuning:
              context.dysonPresentationTuning,
            quantumLeap: context.quantumLeap,
            storedTimeCheater:
              application.state.storedTimeCheater,
            selectedSkillPresetSlot:
              application.state.selectedSkillPresetSlot,
            lastSkillPresetApplication:
              application.state.lastSkillPresetApplication,
            presentationEvents:
              application.state.presentationEvents,
            previewDemand: context.previewDemand,
            previousPreviews: context.previousPreviews,
            previousGameplay: context.previousGameplay,
          },
          sourceOwnership,
        ),
      }, sourceOwnership)
  }
}

/**
 * Produces the presentation-neutral read model consumed by a future frontend.
 * The projection is detached and recursively frozen. It contains no labels,
 * formatted values, layout state, or inferred gameplay rules.
 */
export function selectFrontendGameplaySnapshot(
  source: Readonly<CanonicalGameStateV1>,
  context: Readonly<FrontendSnapshotContext>,
  sourceOwnership: 'borrowed' | 'detached-frozen' = 'borrowed',
): DeepReadonly<FrontendGameplaySnapshot> {
  const state =
    sourceOwnership === 'detached-frozen'
      ? source as CanonicalGameStateV1
      : structuredClone(source)
  const previous = context.previousGameplay
  const definitionCoverage = inspectFrontendDefinitionCoverage()
  const derived = selectDerivedFacts(
    state,
    context,
    previous?.derived,
    context.previewDemand ?? 'all',
  )
  const resources = selectResources(state, derived, previous?.resources)
  const progression = selectProgression(state, previous?.progression)
  const visibility = selectGameplayVisibility(state, context.unlockAllTabs)
  const runtime = selectRuntimeFacts(state, context, derived)
  const requirements = {
    ...context.runtimeRequirements,
    'compatibility-tuning': true,
    'infinity-reset-port': true,
    'quantum-leap-port': true,
    'stored-time-cheater-carrier': true,
  }
  const commands =
    previous?.commands ??
    selectFrontendCommandAvailability(requirements, definitionCoverage)
  const previews = selectGameplayPreviews(
    state,
    context,
    context.previousPreviews,
    context.previewDemand ?? 'all',
    derived,
  )

  return freezeFrontendProjection({
    version: FRONTEND_GAMEPLAY_SNAPSHOT_VERSION,
    modelVersion: state.modelVersion,
    resources,
    progression,
    derived,
    visibility,
    runtime,
    commands,
    previews,
    definitionCoverage,
  }, sourceOwnership)
}

export function selectGameplayVisibility(
  state: CanonicalGameStateV1,
  unlockAllTabs = false,
): FrontendGameplayVisibility {
  const total = (facilityId: CanonicalFacilityId) => {
    const owned = state.dyson.facilities[facilityId]
    return owned[0] + owned[1]
  }
  const facilities = state.dyson.facilities
  const basicVisible = Object.fromEntries(
    BASIC_DYSON_FACILITY_IDS.map((facilityId) => {
      const prerequisite =
        DYSON_FACILITY_DEFINITIONS[facilityId].prerequisite
      const prerequisiteOwned = prerequisite === undefined
        ? 0
        : prerequisite.manualOnly
          ? facilities[prerequisite.facilityId][1]
          : total(prerequisite.facilityId)
      return [
        facilityId,
        state.meta.firstInfinityComplete ||
          total(facilityId) > 0 ||
          (facilityId === 'assembly_lines'
            ? state.dyson.bots >= 10
            : prerequisite !== undefined &&
              prerequisiteOwned >= prerequisite.owned),
      ]
    }),
  ) as Readonly<Record<BasicDysonFacilityId, boolean>>
  const hasDataCenters = total('data_centers') >= 1
  const manualLabourOwned =
    state.skills.byId.manualLabour?.owned === true
  const earlyTinkerVisible =
    total('assembly_lines') < 10 ||
    facilities.ai_managers[1] < 1
  const visibleMegaStructureIds = MEGA_STRUCTURE_FACILITY_IDS.filter(
    (facilityId) =>
      isCanonicalFacilityVisible(state, facilityId),
  )
  const visibleBasicFacilityIds = BASIC_DYSON_FACILITY_IDS.filter(
    (facilityId) => basicVisible[facilityId],
  )
  const realityUnlocked = unlockAllTabs ||
    state.quantum.pointsEarned > 0n ||
    state.infinity.secretsOfTheUniverse >=
      QUANTUM_CONSTANTS.maximumSecrets
  const skillPointEarned = unlockAllTabs ||
    infinityChallenges(state).hasEarnedGalvanizer ||
    state.skills.points > 0n ||
    state.infinity.permanentSkillPoints > 0n ||
    state.dyson.goalStage > 0n ||
    state.meta.firstInfinityComplete ||
    Object.values(state.skills.byId).some((skill) => skill.owned)
  const infinityRequiredBots = ordinaryInfinityBotThreshold(
    effectiveDivisions(state),
  )
  const infinityUnlocked = unlockAllTabs ||
    infinityChallenges(state).unlocked ||
    state.meta.firstInfinityComplete ||
    state.infinity.points > 0n ||
    state.quantum.pointsEarned > 0n ||
    state.dyson.bots >= infinityRequiredBots
  const quantumRequiredInfinityPoints =
    QUANTUM_CONSTANTS.infinityPointsPerQuantumPoint
  const quantumUnlocked = unlockAllTabs ||
    state.infinity.points >= quantumRequiredInfinityPoints ||
    state.quantum.pointsEarned > 0n
  const realitySecretsFraction = Math.min(
    1,
    divideContinuous(
      Number(state.infinity.secretsOfTheUniverse),
      Number(QUANTUM_CONSTANTS.maximumSecrets),
    ),
  )
  const realityUnlockProgress = {
    currentSecrets: state.infinity.secretsOfTheUniverse,
    requiredSecrets: QUANTUM_CONSTANTS.maximumSecrets,
    fraction: realitySecretsFraction,
  }
  const realityRouteVisible =
    realityUnlocked ||
    state.infinity.secretsOfTheUniverse >= 1n
  const hasExistingSimulationProgress =
    state.dream.resetCount > 0n ||
    state.dream.strangeMatter > 0 ||
    Object.values(state.dream.upgrades).some(Boolean) ||
    Object.values(state.dream.education).some(
      (education) =>
        education.active ||
        education.complete ||
        education.progress > 0,
    ) ||
    Object.values(state.dream.purchaseBatches ?? {}).some(
      (batches) => batches > 0n,
    ) ||
    state.dream.resources.hunters > 0n ||
    state.dream.resources.gatherers > 0n
  const simulationsRequiredInfluence = 128
  const simulationsUnlocked = unlockAllTabs ||
    (realityUnlocked && state.statistics.lifetime.manualInfluence >= simulationsRequiredInfluence) ||
    hasExistingSimulationProgress
  const realityVisited = realityInfluenceGenerationStarted(state)
  const simulationsPendingWorkers = Number(
    state.reality.workersReady < BigInt(simulationsRequiredInfluence)
      ? state.reality.workersReady
      : BigInt(simulationsRequiredInfluence),
  )
  const simulationsCurrentInfluence = simulationsUnlocked
    ? simulationsRequiredInfluence
    : simulationsPendingWorkers
  const simulationsProgressFraction = simulationsUnlocked
    ? 1
    : Math.min(
        1,
        Math.max(
          0,
          (simulationsPendingWorkers +
            state.reality.workerGenerationProgress) /
            simulationsRequiredInfluence,
        ),
      )

  return {
    allTabsUnlocked: unlockAllTabs,
    dyson: {
      showTinker:
        challengeAllowsTinker(state) &&
        ((earlyTinkerVisible && !hasDataCenters) || manualLabourOwned),
      visibleFacilityIds: [
        ...visibleBasicFacilityIds,
        ...visibleMegaStructureIds,
      ],
      showNextFacilityTeaser:
        !visibleBasicFacilityIds.includes('planets'),
    },
    research: {
      routeUnlocked: unlockAllTabs ||
        visibleBasicFacilityIds.length > 0 ||
        visibleMegaStructureIds.length > 0 ||
        state.meta.firstInfinityComplete ||
        Object.values(state.research.levelsById).some(
          (level) => level > 0,
        ),
    },
    skills: {
      routeVisible: skillPointEarned,
      routeUnlocked: skillPointEarned,
    },
    infinity: {
      routeVisible: basicVisible.planets || infinityUnlocked,
      routeUnlocked: infinityUnlocked,
      unlockProgress: {
        currentBots: state.dyson.bots,
        requiredBots: infinityRequiredBots,
        fraction: Math.min(
          1,
          divideContinuous(state.dyson.bots, infinityRequiredBots),
        ),
      },
    },
    reality: {
      routeVisible: !state.realityTranscendence && realityRouteVisible,
      routeUnlocked: !state.realityTranscendence && realityUnlocked,
      unlockProgress: realityUnlockProgress,
    },
    simulations: {
      routeVisible: !state.realityTranscendence && ((realityUnlocked && realityVisited) || simulationsUnlocked),
      routeUnlocked: !state.realityTranscendence && simulationsUnlocked,
      unlockProgress: {
        currentInfluence: simulationsCurrentInfluence,
        requiredInfluence: simulationsRequiredInfluence,
        fraction: simulationsProgressFraction,
      },
    },
    quantum: {
      routeVisible: unlockAllTabs ||
        state.meta.firstInfinityComplete ||
        state.infinity.points > 0n ||
        state.infinity.spentPoints > 0n ||
        state.quantum.pointsEarned > 0n,
      routeUnlocked: quantumUnlocked,
      unlockProgress: {
        currentInfinityPoints: state.infinity.points,
        requiredInfinityPoints: quantumRequiredInfinityPoints,
        fraction: Math.min(
          1,
          divideContinuous(
            Number(state.infinity.points),
            Number(quantumRequiredInfinityPoints),
          ),
        ),
      },
    },
  }
}

/**
 * Captures revisions and a detached command in the application envelope used
 * for optimistic concurrency. Durable revision is intentionally not part of a
 * dispatch request.
 */
export function createFrontendCommandEnvelope(
  revision: Readonly<ApplicationRevision>,
  command: Readonly<CanonicalPlayerCommand>,
): DeepReadonly<ApplicationCommandEnvelope<CanonicalPlayerCommand>> {
  assertRevision('session', revision.session)
  assertRevision('state', revision.state)
  if (!hasCommandKind(command.kind)) {
    throw new Error(`Unknown canonical command kind '${command.kind}'.`)
  }
  return deepFreezePlainGraph({
    sessionRevision: revision.session,
    expectedStateRevision: revision.state,
    command: structuredClone(command),
  })
}

/**
 * Reads definition coverage without allowing a malformed catalog to produce
 * optimistic frontend availability.
 */
export function inspectFrontendDefinitionCoverage():
  DeepReadonly<FrontendDefinitionCoverage> {
  cachedDefinitionCoverage ??= inspectFrontendDefinitionCoverageOnce()
  return cachedDefinitionCoverage
}

let cachedDefinitionCoverage:
  | DeepReadonly<FrontendDefinitionCoverage>
  | undefined

function inspectFrontendDefinitionCoverageOnce():
  DeepReadonly<FrontendDefinitionCoverage> {
  const domains = {
    'dream-upgrades': inspectDefinitionDomain(
      findSimulationUpgradeCanonicalGaps,
    ),
    'quantum-upgrades': inspectDefinitionDomain(
      findQuantumUpgradeCanonicalGaps,
    ),
    'reality-upgrades': inspectDefinitionDomain(
      findRealityUpgradeCanonicalGaps,
    ),
  }
  return deepFreezePlainGraph({
    complete: Object.values(domains).every(
      (coverage) => coverage.complete,
    ),
    domains,
  })
}

function selectResources(
  state: CanonicalGameStateV1,
  derived: Readonly<FrontendGameplayDerivedFacts>,
  previous?: DeepReadonly<FrontendCanonicalResources>,
): FrontendCanonicalResources {
  const allocation =
    derived.dyson.status === 'ready'
      ? derived.dyson.value.allocation
      : state.dyson
  return {
    dyson: reuseShallowDomain(previous?.dyson, {
      money: state.dyson.money,
      science: state.dyson.science,
      bots: state.dyson.bots,
      workers: allocation.workers,
      researchers: allocation.researchers,
    }),
    infinity: reuseShallowDomain(previous?.infinity, {
      points: state.infinity.points,
      spentPoints: state.infinity.spentPoints,
      availablePoints: availableCanonicalInfinityShopPoints(state),
      secretsOfTheUniverse: state.infinity.secretsOfTheUniverse,
      permanentSkillPoints: state.infinity.permanentSkillPoints,
    }),
    skills: reuseShallowDomain(previous?.skills, {
      points: state.skills.points,
      fragments: state.skills.fragments,
    }),
    reality: reuseShallowDomain(previous?.reality, {
      universeDesignationCount:
        state.reality.universeDesignationCount,
      workersReady: state.reality.workersReady,
      workerGenerationProgress:
        state.reality.workerGenerationProgress,
      influence: state.reality.influence,
    }),
    quantum: reuseShallowDomain(previous?.quantum, {
      pointsEarned: state.quantum.pointsEarned,
      pointsSpent: state.quantum.pointsSpent,
      availablePoints: availableQuantumPoints(state),
      permanentSecrets: state.quantum.permanentSecrets,
      influenceSpeedBonus: state.quantum.influenceSpeedBonus,
      cashBonusLevels: state.quantum.cashBonusLevels,
      scienceBonusLevels: state.quantum.scienceBonusLevels,
      timeBonusLevel: state.quantum.timeBonusLevel ?? 0,
    }),
    avocado: reuseShallowDomain(previous?.avocado, {
      infinityPoints: state.avocado.infinityPoints,
      influence: state.avocado.influence,
      strangeMatter: state.avocado.strangeMatter,
      overflowMultiplier: state.avocado.overflowMultiplier,
      overflowPoints: state.avocado.overflowPoints ?? 0n,
    }),
    dream: reuseShallowDomain(previous?.dream, {
      ...state.dream.resources,
      strangeMatter: state.dream.strangeMatter,
    }),
    time: reuseShallowDomain(previous?.time, {
      storedTimeAvailableSeconds:
        state.timeline.storedTimeAvailableSeconds,
      storedTimeCapacitySeconds:
        state.timeline.storedTimeCapacitySeconds,
      offlineBoost: state.timeline.offlineBoost,
      maximumOfflineBoostMultiplier: MAXIMUM_OFFLINE_BOOST_MULTIPLIER,
      ...(state.timeline.offlineBoostAutoResume === undefined ? {} : { offlineBoostAutoResume: state.timeline.offlineBoostAutoResume }),
    }),
  }
}

function selectProgression(
  state: CanonicalGameStateV1,
  previous?: DeepReadonly<FrontendCanonicalProgression>,
): FrontendCanonicalProgression {
  return {
    challenges: reuseShallowDomain(previous?.challenges, infinityChallenges(state)),
    meta: reuseShallowDomain(previous?.meta, state.meta),
    dyson: reuseShallowDomain(previous?.dyson, {
      facilities: state.dyson.facilities,
      manualCreationIntervalSeconds:
        state.dyson.manualCreationIntervalSeconds,
      totalPanelsDecayed: state.dyson.totalPanelsDecayed,
      goalStage: state.dyson.goalStage,
      botDistribution: state.dyson.botDistribution,
      automation: state.dyson.automation,
    }),
    infinity: reuseShallowDomain(previous?.infinity, {
      automaticResetEnabled:
        state.infinity.automaticResetEnabled,
      automaticResetMode: state.infinity.automaticResetMode ?? 'ip',
      resetAfterSeconds: state.infinity.resetAfterSeconds ?? 60,
      breakTarget: state.infinity.breakTarget,
      inProgress: state.infinity.inProgress,
      botCapTransitionPending:
        state.infinity.botCapTransitionPending,
      botCapRewardsGranted: state.infinity.botCapRewardsGranted,
      lastCycleDurationSeconds:
        state.infinity.lastCycleDurationSeconds,
      lastPointsGained: state.infinity.lastPointsGained,
      storedTimeUsedThisCycleSeconds:
        state.infinity.storedTimeUsedThisCycleSeconds,
      storedTimeUsedPreviousCycleSeconds:
        state.infinity.storedTimeUsedPreviousCycleSeconds,
      retainedFacilities: state.infinity.retainedFacilities,
      automationUnlocked: state.infinity.automationUnlocked,
    }),
    skills: reuseShallowDomain(previous?.skills, {
      byId: state.skills.byId,
      activeAutoAssignment: state.skills.activeAutoAssignment,
      presets: state.skills.presets,
      autoAssignNonRefundable:
        state.skills.autoAssignNonRefundable,
      tabPresetAutomation:
        state.skills.tabPresetAutomation,
    }),
    realityTranscendence: state.realityTranscendence,
    discovery: reuseShallowDomain(previous?.discovery, state.discovery ?? EMPTY_DISCOVERY),
    research: reuseShallowDomain(previous?.research, state.research),
    reality: reuseShallowDomain(previous?.reality, {
      autoGather: state.reality.autoGather,
    }),
    quantum: reuseShallowDomain(previous?.quantum, {
      divisionsPurchased: state.quantum.divisionsPurchased,
      buyMode: state.quantum.buyMode ?? 'buy-1',
      unlocks: state.quantum.unlocks,
    }),
    avocado: reuseShallowDomain(previous?.avocado, {
      unlocked: state.avocado.unlocked,
    }),
    timeline: reuseShallowDomain(previous?.timeline, {
      infinityCycleSeconds: state.timeline.infinityCycleSeconds,
      processing: state.timeline.processing,
      doubleTime: {
        unlocked: state.timeline.doubleTime.unlocked,
      },
    }),
    secretProgress: reuseShallowDomain(
      previous?.secretProgress,
      state.secretProgress,
    ),
    dream: reuseShallowDomain(previous?.dream, {
      parameters: state.dream.parameters,
      education: state.dream.education,
      timers: state.dream.timers,
      railgun: state.dream.railgun,
      resetCount: state.dream.resetCount,
      disasterStage: state.dream.disasterStage,
      upgrades: state.dream.upgrades,
      huntersPerPurchase: state.dream.huntersPerPurchase,
      gatherersPerPurchase: state.dream.gatherersPerPurchase,
      ...(state.dream.buyMode === undefined ? {} : { buyMode: state.dream.buyMode }),
      purchaseBatches: state.dream.purchaseBatches ?? {
        hunters: 0n,
        gatherers: 0n,
        solar: 0n,
        fusion: 0n,
      },
    }),
    statistics: reuseShallowDomain(
      previous?.statistics,
      state.statistics,
    ),
  }
}

function selectDerivedFacts(
  state: CanonicalGameStateV1,
  context: Readonly<FrontendSnapshotContext>,
  previous: DeepReadonly<FrontendGameplayDerivedFacts> | undefined,
  demand: FrontendGameplayPreviewDemand,
): FrontendGameplayDerivedFacts {
  const synchronizedState = withCanonicalBotAllocation(state)
  const dyson = deriveBasicDysonState(
    synchronizedState,
    context.compatibilityTuning,
    context.entitlements,
    context.evaluationSnapshot,
    context.dysonPresentationTuning,
  )
  const deriveReality =
    previous === undefined || demand === 'all' || demand === 'reality'
  const deriveSimulations =
    previous === undefined ||
    demand === 'all' ||
    demand === 'simulations' ||
    demand === 'reality'
  const reality = deriveReality
    ? advanceRealityWorkers(state, 0, context.realityWorkerTuning)
    : null
  const dream = deriveSimulations
    ? deriveCanonicalDreamDerivedFacts(state, {
        effectiveDoubleTimeMultiplier: 1,
        doubleTimeActive: false,
        doubleTimeRate: 0,
      })
    : null
  const simulations = dream === null
    ? previous!.simulations
    : selectFrontendSimulationsDerivedFacts(state, dream)
  const infinityProgressInput = {
    bots: state.dyson.bots,
    totalInfinityPoints: state.infinity.points,
    startingInfinityPoints: state.timeline.infinityCycleStartingPoints,
    rewardAgeSeconds: state.timeline.infinityCycleAutomationSeconds ?? state.timeline.infinityCycleSeconds,
    timeBonusLevel: state.quantum.timeBonusLevel ?? 0,
    peakBots: state.infinity.peakBots,
    divisionsPurchased: effectiveDivisions(state),
    breakTheLoop: isBreakInfinityEnabled(state),
    breakTarget: state.infinity.breakTarget,
    permanentDoubleIp: context.entitlements.permanentDoubleIp,
    quantumDoubleIp: quantumDoubleIpEnabled(state),
  }
  const infinityProgress = projectInfinityProgress(infinityProgressInput)
  const minimumInfinityRateSeconds =
    state.timeline.processing.activeIntervalMilliseconds / 1000
  const liveInfinityRate = infinityPointsPerMinute(
    infinityProgress.currentReward,
    Math.max(
      state.timeline.infinityCycleSeconds,
      minimumInfinityRateSeconds,
    ),
  )
  const automaticInfinityRate = recentAutomaticInfinityRate(
    state.statistics.recentActiveAutomaticInfinityCycles ?? [],
    state.infinity.breakTarget,
    state.timeline.processing.activeIntervalMilliseconds,
  )
  const automaticResetEnabled = state.infinity.automaticResetEnabled

  return {
    dyson: dyson.ok
      ? {
          status: 'ready',
          value: projectDysonDerivedFacts(
            dyson.value,
            state.dyson.goalStage,
            effectiveDivisions(state),
            builtByHandTinkerGoal(state),
          ),
        }
        : {
          status: 'unavailable',
          issues: dyson.issues,
        },
    dysonBotDistribution:
      state.discovery?.unlocked ? { workersFraction: 1, scientistsFraction: 0 } : state.quantum.unlocks.botMultitasking
        ? {
            workersFraction: 1,
            scientistsFraction: 1,
          }
        : {
            workersFraction: 1 - state.dyson.botDistribution,
            scientistsFraction: state.dyson.botDistribution,
          },
    infinity: {
      ...infinityProgress,
      elapsedSeconds: state.timeline.infinityCycleSeconds,
      timeBonusSeconds: infinityProgressInput.rewardAgeSeconds,
      timeBonusBaseReward: (state.quantum.timeBonusLevel ?? 0) > 0
        ? projectInfinityProgress({ ...infinityProgressInput, timeBonusLevel: 0 }).currentReward
        : infinityProgress.currentReward,
      timeBonus: infinityProgress.mode === 'break' && (state.quantum.timeBonusLevel ?? 0) > 0
        ? projectInfinityTimeBonus(state.quantum.timeBonusLevel ?? 0, state.timeline.infinityCycleAutomationSeconds ?? state.timeline.infinityCycleSeconds)
        : undefined,
      resetSpeedMultiplier: state.timeline.storedTimeAvailableSeconds > 0 ? state.timeline.offlineBoost?.multiplier ?? 1 : 1,
      currentRunIpPerMinute: liveInfinityRate,
      currentRunPeakReward: state.infinity.runPeak?.reward ?? 0n,
      currentRunPeakSeconds: state.infinity.runPeak?.seconds,
      currentRunPeakIpPerMinute: state.infinity.runPeak?.rate ?? 0,
      currentIpPerMinute: automaticResetEnabled
        ? automaticInfinityRate
        : liveInfinityRate,
      peakIpPerMinute:
        automaticResetEnabled
          ? state.infinity.manualPeakIpPerMinute ?? 0
          : state.infinity.currentCyclePeakIpPerMinute ?? 0,
      peakReward: automaticResetEnabled
        ? state.infinity.manualPeakReward ?? 0n
        : state.infinity.currentCyclePeakReward ?? 0n,
    },
    dream:
      dream === null
        ? previous!.dream
        : {
            productionBasis: 'current-rate',
            effectiveDoubleTimeMultiplier: 1,
            result: dream,
          },
    simulations,
    reality:
      reality === null
        ? previous!.reality
        : {
            status: reality.status,
            generationPerSecond: reality.generationPerSecond,
            workerGenerationFillFraction:
              reality.status === 'success'
                ? reality.generationPerSecond >= 10
                  ? 1
                  : Math.min(
                      1,
                      Math.max(
                        0,
                        reality.state.reality.workerGenerationProgress,
                      ),
                    )
                : 0,
            workerBatchSize: context.realityWorkerTuning.workerBatchSize,
            nextUniverseDesignation: advanceUniverseDesignation(
              state.reality.universeDesignationCount,
              1n,
            ),
            workerBatchFillFraction:
              reality.status === 'success'
                ? Math.min(
                    1,
                    divideContinuous(
                      Number(reality.state.reality.workersReady),
                      Number(context.realityWorkerTuning.workerBatchSize),
                    ),
                  )
                : 0,
            consumptionStatus:
              reality.status === 'success' &&
              !state.reality.autoGather &&
              reality.state.reality.workersReady >=
                context.realityWorkerTuning.workerBatchSize
                ? 'halted'
                : 'running',
            autoGatherEnabled: state.reality.autoGather,
            artifact: projectRealityArtifact(state.dream.upgrades),
          },
    story:
      previous !== undefined && demand !== 'all' && demand !== 'story'
        ? previous.story
        : projectFrontendStoryDerivedFacts(
            state,
            dyson.ok
              ? multiplyContinuous(
                  dyson.value.globals.panelsPerSecond,
                  dyson.value.globals.panelLifetimeSeconds,
                )
              : 0,
          ),
    realityTranscendence: state.realityTranscendence ? realitySpeedSources(state) : undefined,
    discovery: state.discovery?.unlocked ? deriveDiscoveryEffects(state, context.evaluationSnapshot) : undefined,
    avocado:
      previous !== undefined && demand !== 'all' && demand !== 'avocato'
        ? previous.avocado
        : deriveAvocadoMultiplier(state),
  }
}

export function recentAutomaticInfinityRate(
  history: readonly Readonly<InfinityCycleHistoryEntry>[],
  configuredTarget: bigint,
  activeIntervalMilliseconds: number,
): number {
  let reward = 0n
  let durationSeconds = 0
  let included = 0
  for (const cycle of history) {
    if (
      included >= 10 ||
      !cycle.automatic ||
      !cycle.breakInfinity ||
      cycle.configuredTarget !== configuredTarget ||
      cycle.processingSource !== 'active' ||
      cycle.activeIntervalMilliseconds !== activeIntervalMilliseconds ||
      cycle.reward <= 0n ||
      !Number.isFinite(cycle.durationSeconds) ||
      cycle.durationSeconds <= 0
    ) continue
    reward += cycle.reward
    durationSeconds += cycle.durationSeconds
    included += 1
  }
  return infinityPointsPerMinute(reward, durationSeconds)
}

function reuseShallowDomain<T extends object>(
  previous: DeepReadonly<T> | undefined,
  next: T,
): T {
  if (previous === undefined) return next
  const previousRecord = previous as Readonly<Record<string, unknown>>
  const nextRecord = next as Readonly<Record<string, unknown>>
  const keys = Object.keys(next)
  if (
    keys.length === Object.keys(previous).length &&
    keys.every((key) => Object.is(previousRecord[key], nextRecord[key]))
  ) {
    return previous as T
  }
  return next
}

/**
 * Mirrors StoryManager.Update. Passage order stays Unity-authored while the
 * Web Story surface owns only grouping, copy and disclosure preferences.
 */
export function projectFrontendStoryDerivedFacts(
  state: Readonly<CanonicalGameStateV1>,
  activePanels: number,
): FrontendStoryDerivedFacts {
  const infinityPoints = state.infinity.points
  const quantumLeapComplete = state.quantum.pointsEarned >= 1n
  const infinityComplete = infinityPoints >= 1n
  const eitherResetComplete =
    infinityComplete || quantumLeapComplete
  const realityUnlocked =
    quantumLeapComplete ||
    state.infinity.secretsOfTheUniverse >=
      QUANTUM_CONSTANTS.maximumSecrets
  const starsSurrounded =
    activePanels / PANELS_PER_SURROUNDED_STAR
  const galaxiesEngulfed =
    starsSurrounded / STARS_PER_ENGULFED_GALAXY
  const hasManualManager =
    state.dyson.facilities.ai_managers[1] >= 1
  const hasManualServer =
    state.dyson.facilities.servers[1] >= 1
  const chapter2Visible =
    hasManualManager || eitherResetComplete
  const chapter3Visible =
    galaxiesEngulfed >= 1 || eitherResetComplete
  const chapter4Visible = eitherResetComplete
  const translationComplete =
    state.dream.upgrades.translation8
  const speedComplete = state.dream.upgrades.speed8
  const visibleChapterIds: FrontendStoryChapterId[] = [
    'chapter-1',
  ]
  const visiblePassageIds: FrontendStoryPassageId[] = [
    'chapter-1-intro',
  ]

  if (state.dyson.goalStage >= 1n || eitherResetComplete) {
    visiblePassageIds.push(
      'chapter-1-part-2',
      'chapter-1-part-3',
    )
  }
  if (chapter2Visible) {
    visibleChapterIds.push('chapter-2')
    visiblePassageIds.push('chapter-2-intro')
  }
  if (hasManualServer || eitherResetComplete) {
    visiblePassageIds.push('chapter-2-part-2')
  }
  if (starsSurrounded >= 1 || eitherResetComplete) {
    visiblePassageIds.push('chapter-2-part-3')
  }
  if (chapter3Visible) {
    visibleChapterIds.push('chapter-3')
    visiblePassageIds.push('chapter-3-intro')
  }
  if (eitherResetComplete) {
    visiblePassageIds.push('chapter-3-part-2')
  }
  if (chapter4Visible) {
    visibleChapterIds.push('chapter-4')
    visiblePassageIds.push(
      'chapter-4-intro',
      'chapter-4-part-2',
    )
  }
  const chapter4ThresholdPassages = [
    'chapter-4-part-3',
    'chapter-4-part-4',
    'chapter-4-part-5',
    'chapter-4-part-6',
    'chapter-4-part-7',
    'chapter-4-part-8',
    'chapter-4-part-9',
    'chapter-4-part-10',
  ] as const
  chapter4ThresholdPassages.forEach((passageId, index) => {
    if (infinityPoints >= BigInt(index + 2) || quantumLeapComplete) {
      visiblePassageIds.push(passageId)
    }
  })
  if (realityUnlocked) {
    visibleChapterIds.push('chapter-5')
    visiblePassageIds.push(
      'chapter-5-part-1',
      'chapter-5-part-2',
      'chapter-5-part-3',
      'chapter-5-part-4',
      'chapter-5-part-5',
    )
  }
  if (translationComplete) {
    visibleChapterIds.push('chapter-6')
    visiblePassageIds.push('chapter-6-translation')
  }
  if (speedComplete) {
    visiblePassageIds.push('chapter-6-speed')
  }
  if (translationComplete && speedComplete) {
    visiblePassageIds.push('chapter-6-complete')
  }

  return {
    visibleChapterIds,
    visiblePassageIds,
    avocatoEntryVisible:
      infinityPoints >= 2n || quantumLeapComplete,
  }
}

function projectDysonDerivedFacts(
  source: Readonly<DerivedBasicDysonState>,
  goalStage: bigint,
  divisionsPurchased: bigint,
  tinkerGoalTarget: number | null,
): Omit<
  DerivedBasicDysonState,
  'nextEvaluationSnapshot' | 'megaRates'
> & {
  readonly presentation: FrontendDysonPresentationFacts
} {
  const activePanels = multiplyContinuous(
    source.globals.panelsPerSecond,
    source.globals.panelLifetimeSeconds,
  )
  const swarmScale = projectDysonSwarmScale(activePanels)
  const swarmVisualization =
    projectDysonSwarmVisualization(activePanels)
  const activePanelMetric =
    activePanels < PANELS_PER_SURROUNDED_STAR
      ? {
          kind: 'active-panels' as const,
          value: activePanels,
        }
      : activePanels / PANELS_PER_SURROUNDED_STAR <
          STARS_PER_ENGULFED_GALAXY
        ? {
            kind: 'stars-surrounded' as const,
            value: activePanels / PANELS_PER_SURROUNDED_STAR,
          }
        : {
            kind: 'galaxies-engulfed' as const,
            value:
              activePanels /
              PANELS_PER_SURROUNDED_STAR /
              STARS_PER_ENGULFED_GALAXY,
          }
  return {
    allocation: source.allocation,
    botBoostMultiplier: source.botBoostMultiplier,
    globals: source.globals,
    auxiliary: source.auxiliary,
    facilityModifiers: source.facilityModifiers,
    planetPricingModifier: source.planetPricingModifier,
    facilityFacts: source.facilityFacts,
    rates: source.rates,
    productionArrivalRates: source.productionArrivalRates,
    presentation: {
      swarmScale,
      activePanelMetric,
      swarmVisualization,
      currentGoal: projectDysonGoal(
        goalStage,
        divisionsPurchased,
        tinkerGoalTarget,
      ),
      facilities: source.facilityFacts,
    },
    entitlements: source.entitlements,
  }
}

export function projectDysonSwarmScale(
  activePanels: number,
): FrontendDysonPresentationFacts['swarmScale'] {
  const starsSurrounded =
    activePanels / PANELS_PER_SURROUNDED_STAR
  return {
    activePanels,
    starsSurrounded,
    galaxiesEngulfed:
      starsSurrounded / STARS_PER_ENGULFED_GALAXY,
  }
}

function projectRealityArtifact(
  upgrades: Readonly<DreamState['upgrades']>,
): FrontendRealityDerivedFacts['artifact'] {
  const replacements: Array<{
    readonly source: string
    readonly replacement: string
  }> = []
  if (!upgrades.translation1) replacements.push({ source: 'i', replacement: '|' })
  if (!upgrades.translation2) replacements.push({ source: 'r', replacement: '}' })
  if (!upgrades.translation3) replacements.push({ source: 'e', replacement: '%' })
  if (!upgrades.translation4) replacements.push({ source: 'f', replacement: '$' })
  if (!upgrades.translation5) replacements.push({ source: 'c', replacement: '{' })
  if (!upgrades.translation6) replacements.push({ source: 'h', replacement: '*' })
  if (!upgrades.translation7) {
    replacements.push(
      { source: 'a', replacement: '@' },
      { source: 'A', replacement: '#' },
    )
  }
  if (!upgrades.translation8) {
    replacements.push(
      { source: 't', replacement: '^' },
      { source: 'T', replacement: '&' },
    )
  }
  const scrambleTicksPerSecond = upgrades.speed8
    ? null
    : upgrades.speed7
      ? 6
      : upgrades.speed6
        ? 15
        : upgrades.speed5
          ? 30
          : upgrades.speed4
            ? 42
            : upgrades.speed3
              ? 48
              : upgrades.speed2
                ? 54
                : upgrades.speed1
                  ? 57
                  : 60
  return {
    replacements,
    progressLabel: upgrades.speed8 ? 'cpu-time' : 'undefined',
    scrambleIntervalSeconds:
      scrambleTicksPerSecond === null
        ? null
        : 1 / scrambleTicksPerSecond,
  }
}

function selectFrontendSimulationsDerivedFacts(
  state: CanonicalGameStateV1,
  production: CanonicalDreamDerivedFactsResult,
): FrontendSimulationsDerivedFacts {
  const resources = state.dream.resources
  const education = state.dream.education
  const informationVisible = resources.cities >= 1
  const spaceAgeVisible = resources.spaceFactories >= 1

  const foundationalPanels =
    FRONTEND_SIMULATION_FOUNDATIONAL_PANEL_IDS.filter((panelId) => {
      switch (panelId) {
        case 'hunters':
        case 'gatherers':
          return true
        case 'community':
          return resources.hunters >= 1n || resources.gatherers >= 1n
        case 'housing':
          return (
            resources.housing >= 1 ||
            resources.villages >= 1 ||
            resources.cities >= 1
          )
        case 'villages':
          return resources.villages >= 1 || resources.cities >= 1
        case 'workers':
          return resources.workers >= 1
        case 'cities':
          return resources.cities >= 1
      }
    })

  const informationPanels = informationVisible
    ? FRONTEND_SIMULATION_INFORMATION_PANEL_IDS.filter((panelId) => {
        switch (panelId) {
          case 'engineering':
            return true
          case 'shipping':
            return education.engineering.complete
          case 'world-trade':
            return education.shipping.complete
          case 'world-peace':
            return education.worldTrade.complete
          case 'mathematics':
            return (
              resources.rockets >= 1 ||
              resources.spaceFactories >= 1
            )
          case 'advanced-physics':
            return (
              education.mathematics.complete &&
              resources.spaceFactories >= 1
            )
          case 'factories':
            return education.engineering.complete
          case 'bots':
            return resources.bots >= 1
          case 'rockets':
            return (
              resources.rockets >= 1 ||
              resources.spaceFactories >= 1
            )
        }
      })
    : []

  const spaceAgePanels = spaceAgeVisible
    ? FRONTEND_SIMULATION_SPACE_AGE_PANEL_IDS.filter((panelId) => {
        switch (panelId) {
          case 'solar':
          case 'space-factories':
            return true
          case 'fusion':
            return education.advancedPhysics.complete
          case 'railguns':
            return (
              education.mathematics.complete ||
              resources.dysonPanels >= 1n
            )
          case 'swarm-stats':
            return resources.swarmPanels >= 1n
        }
      })
    : []

  const visibleSimulationUpgrades = (
    upgradeIds: readonly DreamUpgradeFlag[],
  ) =>
    upgradeIds.filter((upgradeId) =>
      isSimulationUpgradePanelVisible(state, upgradeId),
    )
  const simulationUpgradeSections = {
    countermeasures: visibleSimulationUpgrades(
      SIMULATION_UPGRADE_SECTIONS.countermeasures,
    ),
    education: visibleSimulationUpgrades(
      SIMULATION_UPGRADE_SECTIONS.education,
    ),
    foundational: visibleSimulationUpgrades(
      SIMULATION_UPGRADE_SECTIONS.foundational,
    ),
    information: visibleSimulationUpgrades(
      SIMULATION_UPGRADE_SECTIONS.information,
    ),
    spaceAge: visibleSimulationUpgrades(
      SIMULATION_UPGRADE_SECTIONS.spaceAge,
    ),
  }

  const visibleRealityUpgrades = (
    upgradeIds: readonly RealityUpgradeId[],
  ) =>
    upgradeIds.filter((upgradeId) =>
      isRealityUpgradePanelVisible(state, upgradeId),
    )
  const realityUpgradeSections = {
    translation: visibleRealityUpgrades(
      REALITY_UPGRADE_SECTIONS.translation,
    ),
    speed: visibleRealityUpgrades(REALITY_UPGRADE_SECTIONS.speed),
    qualityOfLife: visibleRealityUpgrades(
      REALITY_UPGRADE_SECTIONS.qualityOfLife,
    ),
  }

  const simulationCategoryVisible = Object.values(
    simulationUpgradeSections,
  ).some((upgradeIds) => upgradeIds.length > 0)
  const translationVisible =
    realityUpgradeSections.translation.length > 0
  const speedVisible = realityUpgradeSections.speed.length > 0
  const qualityOfLifeVisible =
    realityUpgradeSections.qualityOfLife.length > 0

  return {
    currentEra: spaceAgeVisible
      ? 'space-age'
      : informationVisible
        ? 'information'
        : 'foundational',
    eras: {
      foundational: {
        visible: true,
        visiblePanelIds: foundationalPanels,
      },
      information: {
        visible: informationVisible,
        visiblePanelIds: informationPanels,
      },
      spaceAge: {
        visible: spaceAgeVisible,
        visiblePanelIds: spaceAgePanels,
      },
    },
    live: {
      resources,
      education,
      timers: state.dream.timers,
      railgun: state.dream.railgun,
      production,
    },
    resets: {
      count: state.dream.resetCount,
      disasterStage: state.dream.disasterStage,
      automatic: previewDreamReset(
        applyCanonicalDreamReset(state, { kind: 'automatic' }),
      ),
      blackHole: previewDreamReset(
        applyCanonicalBlackHoleReset(state),
      ),
    },
    permanentUpgrades: {
      simulationCategoryVisible,
      simulation: simulationUpgradeSections,
      realityCategoryVisible:
        translationVisible || speedVisible || qualityOfLifeVisible,
      anomalyCategoryVisible: translationVisible || speedVisible,
      reality: realityUpgradeSections,
    },
  }
}

function isSimulationUpgradePanelVisible(
  state: CanonicalGameStateV1,
  upgradeId: DreamUpgradeFlag,
): boolean {
  const code = purchaseSimulationUpgrade(state, upgradeId).code
  return (
    code !== 'unknown_upgrade' &&
    code !== 'already_owned' &&
    code !== 'prerequisites_not_met'
  )
}

function isRealityUpgradePanelVisible(
  state: CanonicalGameStateV1,
  upgradeId: RealityUpgradeId,
): boolean {
  const code = purchaseRealityUpgrade(state, upgradeId).code
  return (
    code !== 'unknown_upgrade' &&
    code !== 'missing_definition' &&
    code !== 'invalid_definition' &&
    code !== 'invalid_state' &&
    code !== 'already_owned' &&
    code !== 'prerequisites_not_met'
  )
}

const PANELS_PER_SURROUNDED_STAR = 20_000
const STARS_PER_ENGULFED_GALAXY = 100_000_000_000
const MAX_VISUAL_GALAXIES_AT_E308_BOTS = 5e291
const GALAXY_GROUP_FRONT_LOAD_POWER = 0.72

/**
 * Converts the canonical active-panel magnitude into bounded visual phases.
 * The renderer receives progress facts only and never owns scale thresholds.
 */
export function projectDysonSwarmVisualization(
  activePanels: number,
): FrontendDysonSwarmVisualizationFacts {
  const starsSurrounded =
    activePanels / PANELS_PER_SURROUNDED_STAR
  if (starsSurrounded < 1) {
    return {
      phase: 'stellar-swarm',
      activePanels,
      completion: clampUnitInterval(starsSurrounded),
    }
  }

  const galaxiesEngulfed =
    starsSurrounded / STARS_PER_ENGULFED_GALAXY
  if (galaxiesEngulfed < 1) {
    return {
      phase: 'galaxy',
      starsSurrounded,
      completion: clampUnitInterval(galaxiesEngulfed),
    }
  }

  return {
    phase: 'galaxy-group',
    galaxiesEngulfed,
    completion:
      projectGalaxyGroupVisualCompletion(galaxiesEngulfed),
  }
}

/**
 * Compresses the post-galaxy display across the baseline range from one
 * engulfed galaxy to the approximate count supported by 1e308 Worker Bots.
 * The exponent gently front-loads visible change while retaining progression
 * through extreme late-game magnitudes.
 */
function projectGalaxyGroupVisualCompletion(
  galaxiesEngulfed: number,
): number {
  if (!Number.isFinite(galaxiesEngulfed)) return 1
  if (galaxiesEngulfed <= 1) return 0
  const logarithmicProgress =
    Math.log10(galaxiesEngulfed) /
    Math.log10(MAX_VISUAL_GALAXIES_AT_E308_BOTS)
  return Math.pow(
    clampUnitInterval(logarithmicProgress),
    GALAXY_GROUP_FRONT_LOAD_POWER,
  )
}

function projectDysonGoal(
  goalStage: bigint,
  divisionsPurchased: bigint,
  tinkerGoalTarget: number | null,
): FrontendDysonPresentationFacts['currentGoal'] {
  if (tinkerGoalTarget !== null) return { kind: 'tinkers', target: tinkerGoalTarget }
  switch (goalStage) {
    case 0n:
      return { kind: 'create-bots', target: 10 }
    case 1n:
      return { kind: 'build-assembly-lines', target: 5 }
    case 2n:
      return { kind: 'have-active-panels', target: 20_000 }
    case 3n:
      return { kind: 'own-planets', target: 20 }
    case 4n:
      return { kind: 'decay-panels', target: 1_000_000_000_000 }
    case 5n:
      return { kind: 'surround-stars', target: 1_000_000_000 }
    case 6n:
      return { kind: 'surround-stars', target: 10_000_000_000 }
    case 7n:
      return { kind: 'engulf-galaxies', target: 1 }
    case 8n:
      return { kind: 'engulf-galaxies', target: 10 }
    case 9n:
      return { kind: 'engulf-galaxies', target: 100 }
    default:
      return {
        kind: 'reach-bots',
        target: ordinaryInfinityBotThreshold(divisionsPurchased),
      }
  }
}

function selectRuntimeFacts(
  state: CanonicalGameStateV1,
  context: Readonly<FrontendSnapshotContext>,
  derived: Readonly<FrontendGameplayDerivedFacts>,
): FrontendRuntimeFacts {
  return {
    storedTimeCheater: context.storedTimeCheater,
    selectedSkillPresetSlot: context.selectedSkillPresetSlot,
    lastSkillPresetApplication:
      context.lastSkillPresetApplication,
    presentationEvents: context.presentationEvents,
    tinker:
      derived.dyson.status === 'ready'
        ? {
            status: 'ready',
            solidProgressThresholdPerSecond:
              context.dysonPresentationTuning?.solidProgressThresholdPerSecond,
            value: selectCanonicalTinkerUiFacts(
              state,
              context.tinker,
              derived.dyson.value.auxiliary.tinkerAssemblyYield,
              botBoostMultiplier(state, context.entitlements),
              derived.dyson.value.auxiliary.tinkerAdditionalFacilityYields,
            ),
          }
        : {
            status: 'unavailable',
            issues: derived.dyson.issues,
          },
  }
}

function selectGameplayPreviews(
  state: CanonicalGameStateV1,
  context: Readonly<FrontendSnapshotContext>,
  previous: DeepReadonly<FrontendGameplayPreviews> | undefined,
  demand: FrontendGameplayPreviewDemand,
  derived: Readonly<FrontendGameplayDerivedFacts>,
): FrontendGameplayPreviews {
  return {
    dyson:
      previous === undefined || demand === 'all' || demand === 'bots'
        ? selectDysonPreviews(state, derived)
        : previous.dyson,
    research:
      previous === undefined ||
      demand === 'all' ||
      demand === 'research'
        ? previewResearchCatalog(state, context.compatibilityTuning)
        : previous.research,
    skills:
      previous === undefined || demand === 'all' || demand === 'skills'
        ? selectStableFrontendSkillPreview(state, previous?.skills)
        : previous.skills,
    dream:
      previous === undefined ||
      demand === 'all' ||
      demand === 'simulations' ||
      demand === 'reality'
        ? selectDreamPreviews(state)
        : previous.dream,
    reality:
      previous === undefined ||
      demand === 'all' ||
      demand === 'reality'
        ? selectRealityPreviews(state, context.realityWorkerTuning)
        : previous.reality,
    quantum:
      previous === undefined ||
      demand === 'all' ||
      demand === 'quantum'
        ? selectQuantumPreviews(state, context.quantumLeap)
        : previous.quantum,
    infinity:
      previous === undefined ||
      demand === 'all' ||
      demand === 'infinity'
        ? selectInfinityPreviews(state)
        : previous.infinity,
    avocado:
      previous === undefined ||
      demand === 'all' ||
      demand === 'avocato' ||
      demand === 'quantum'
        ? selectAvocadoPreviews(state)
        : previous.avocado,
    time:
      previous === undefined ||
      demand === 'all' ||
      demand === 'offline-time'
        ? selectStoredTimePreviews(state, context.storedTimeCheater)
        : previous.time,
  }
}

function selectDysonPreviews(
  state: CanonicalGameStateV1,
  derived: Readonly<FrontendGameplayDerivedFacts>,
): FrontendGameplayPreviews['dyson'] {
  const planetModifier = derived.dyson.status === 'ready'
    ? derived.dyson.value.planetPricingModifier
    : 1
  return {
    facilities: DYSON_FACILITY_IDS.map((facilityId) =>
      previewCanonicalFacilityPurchase(
        state,
        facilityId,
        planetModifier,
      ),
    ),
  }
}

function selectDreamPreviews(
  state: CanonicalGameStateV1,
): FrontendGameplayPreviews['dream'] {
  return {
    foundational: DREAM_FOUNDATIONAL_PURCHASES.map((purchase) => {
      const result = purchaseDreamFoundationalInformation(state, purchase)
      return {
        purchase,
        eligible: result.purchased,
        cost: result.cost,
        code: result.status,
      }
    }),
    spaceAge: DREAM_SPACE_AGE_PURCHASES.map((purchase) => {
      const result = purchaseDreamSpaceAge(state, purchase)
      return {
        purchase,
        eligible: result.purchased,
        cost: result.cost,
        code: result.status,
      }
    }),
    upgrades: [...SIMULATION_UPGRADE_DEFINITIONS].map(
      ([upgradeId, definition]) => {
        const result = purchaseSimulationUpgrade(state, upgradeId)
        return {
          upgradeId,
          eligible: result.accepted && result.changed,
          cost: definition.cost,
          code: result.code,
          definitionGap: result.unsupportedEffect,
        }
      },
    ),
    education: DREAM_EDUCATION_IDS.map((educationId) => {
      const result = startDreamEducation(state, educationId)
      return {
        educationId,
        eligible: result.accepted && result.changed,
        cost: state.dream.education[educationId].cost,
        code: result.code,
      }
    }),
    automaticReset: previewDreamReset(
      applyCanonicalDreamReset(state, { kind: 'automatic' }),
    ),
    blackHoleReset: previewDreamReset(
      applyCanonicalBlackHoleReset(state),
    ),
  }
}

function selectRealityPreviews(
  state: CanonicalGameStateV1,
  tuning: Readonly<RealityWorkerTuning>,
): FrontendGameplayPreviews['reality'] {
  const gather = gatherRealityInfluence(state, tuning)
  return {
    upgrades: REALITY_UPGRADE_IDS.map((upgradeId) => {
      const result = purchaseRealityUpgrade(state, upgradeId)
      const definition = REALITY_UPGRADE_DEFINITIONS.get(upgradeId)
      return {
        upgradeId,
        eligible: result.accepted && result.changed,
        cost: definition?.cost ?? 0,
        code: result.code,
        definitionGap:
          result.definitionGap ??
          (definition === undefined
            ? `missing_definition:${upgradeId}`
            : null),
      }
    }),
    gatherInfluence: {
      eligible: gather.gathered,
      amount: gather.amount,
      code: gather.status,
    },
  }
}

function selectQuantumPreviews(
  state: CanonicalGameStateV1,
  leap: Readonly<FrontendQuantumLeapPreview>,
): FrontendGameplayPreviews['quantum'] {
  return {
    upgrades: QUANTUM_UPGRADE_IDS.map((upgradeId) => {
      const result = purchaseQuantumUpgrade(state, upgradeId)
      return {
        upgradeId,
        eligible: result.accepted && result.changed,
        cost: quantumUpgradeCost(state, upgradeId),
        maximumQuantity: maximumQuantumUpgradeQuantity(state, upgradeId),
        code: result.code,
        definitionGap: QUANTUM_UPGRADE_DEFINITIONS.has(upgradeId)
          ? null
          : `missing_definition:${upgradeId}`,
      }
    }),
    sections: previewQuantumUpgradeSections(state),
    leap: structuredClone(leap),
  }
}

function selectInfinityPreviews(
  state: CanonicalGameStateV1,
): FrontendGameplayPreviews['infinity'] {
  return {
    shop: CANONICAL_INFINITY_SHOP_ITEM_IDS.filter(itemId => !state.discovery?.unlocked || itemId !== 'unlock-research-automation').map((itemId) => {
      const result = purchaseCanonicalInfinityShopItem(state, itemId)
      return {
        itemId,
        eligible: result.accepted && result.changed,
        cost: result.cost,
        code: result.code,
        definitionGap:
          result.code === 'definition-gap' ? result.issue : null,
      }
    }),
    breakTarget: projectBreakInfinityPresentationControl(
      state.infinity.breakTarget,
    ),
  }
}

function selectAvocadoPreviews(
  state: CanonicalGameStateV1,
): FrontendGameplayPreviews['avocado'] {
  const meditation = completeCanonicalAvocadoMeditationStep(
    state,
    state.secretProgress.step,
  )
  return {
    overflow: { eligible: hasReachedOverflow(state), threshold: OVERFLOW_BOT_CAP },
    feeds: AVOCADO_FEED_SOURCES.map((source) => {
      const result = feedAllToAvocado(state, source)
      return {
        source,
        eligible: result.accepted && result.changed,
        amount: result.amount,
        code: result.code,
      }
    }),
    meditation: {
      eligible: meditation.accepted && meditation.changed,
      requiredStepIndex: state.secretProgress.completed
        ? null
        : state.secretProgress.step,
      code: meditation.code,
      skillPointReward: AVOCADO_MEDITATION_SKILL_POINT_REWARD,
    },
  }
}

function selectStoredTimePreviews(
  state: CanonicalGameStateV1,
  cheater: boolean,
): FrontendGameplayPreviews['time'] {
  const storedCapacity = upgradeStoredTimeCapacity({
    bankSeconds: state.timeline.storedTimeAvailableSeconds,
    capacitySeconds: state.timeline.storedTimeCapacitySeconds,
    cheater,
  })
  return {
    storedCapacity: {
      eligible: storedCapacity.upgraded,
      code: storedCapacity.upgraded
        ? 'upgradable'
        : storedCapacity.maximumReached
          ? 'maximum-reached'
          : 'stored-time-bank-not-full',
      currentCapacitySeconds: state.timeline.storedTimeCapacitySeconds,
      nextCapacitySeconds: Math.min(STORED_TIME_MAXIMUM_SECONDS, state.timeline.storedTimeCapacitySeconds * 2),
      consumesStoredSeconds: storedCapacity.upgraded
        ? state.timeline.storedTimeAvailableSeconds
        : 0,
    },
    storedSpend: {
      maximumSeconds: Math.max(
        0,
        state.timeline.storedTimeAvailableSeconds,
      ),
      commitFirstRequired: true,
    },
  }
}

function previewResearchCatalog(
  state: CanonicalGameStateV1,
  tuning: Readonly<DysonCompatibilityTuning>,
): FrontendResearchCatalogPreview {
  const coefficientOverrides = deriveSecretBuffs(
    state.infinity.secretsOfTheUniverse,
  ).researchCoefficientOverrides
  const purchases = UNITY_RESEARCH_PRESENTATION_ORDER
    .map((researchId) =>
      previewCanonicalResearchPurchase(
        state,
        tuning,
        researchId,
        coefficientOverrides,
      ),
    )
  const dysonVisibility = selectGameplayVisibility(state).dyson
  const visibleFacilities = new Set<CanonicalFacilityId>([
    ...dysonVisibility.visibleFacilityIds,
  ])
  const cards = purchases.flatMap((purchase) => {
    const presentation =
      selectCanonicalResearchPresentationFacts(
        state,
        tuning,
        purchase.researchId,
        purchase.selectedQuantity,
        coefficientOverrides,
      )
    const facilityId = RESEARCH_FACILITY_BY_ID[purchase.researchId]
    return presentation === undefined
      ? []
      : [{
          ...purchase,
          ...presentation,
          visible:
            facilityId === undefined
              ? presentation.visible
              : visibleFacilities.has(facilityId) ||
                purchase.currentLevel > 0,
        }]
  })
  const gap = purchases.find(
    (preview) =>
      preview.code === 'definition-gap' ||
      preview.code === 'unknown-research',
  )
  return {
    complete: gap === undefined,
    issue:
      gap?.issue ??
      (gap === undefined
        ? null
        : `Research definition '${gap.researchId}' is unavailable.`),
    purchases,
    cards,
  }
}

const RESEARCH_FACILITY_BY_ID: Readonly<
  Partial<Record<string, CanonicalFacilityId>>
> = Object.freeze({
  'research.assembly_line_upgrade': 'assembly_lines',
  'research.ai_manager_upgrade': 'ai_managers',
  'research.server_upgrade': 'servers',
  'research.data_center_upgrade': 'data_centers',
  'research.planet_upgrade': 'planets',
  'research.matrioshka_brains_upgrade': 'matrioshka_brains',
  'research.birch_planets_upgrade': 'birch_planets',
  'research.galactic_brains_upgrade': 'galactic_brains',
})

function previewDreamReset(
  result:
    | ReturnType<typeof applyCanonicalDreamReset>
    | ReturnType<typeof applyCanonicalBlackHoleReset>,
): FrontendDreamResetPreview {
  if (!result.ok) {
    return {
      eligible: false,
      code: result.issues[0]?.code ?? 'invalid',
      cause: null,
      requestedReward: 0,
      definitionGaps: result.issues.map(
        (issue) => `${issue.path}:${issue.detail}`,
      ),
    }
  }
  if (!result.applied) {
    return {
      eligible: false,
      code: result.reason,
      cause: null,
      requestedReward: 0,
      definitionGaps: [],
    }
  }
  return {
    eligible: true,
    code: 'applied',
    cause: result.cause,
    requestedReward: result.requestedReward,
    rewardCapped: result.rewardGranted < result.requestedReward,
    definitionGaps: [],
  }
}

/**
 * Builds exhaustive route-readiness facts from authoritative command support,
 * runtime composition readiness, and a previously inspected definition set.
 */
export function selectFrontendCommandAvailability(
  requirements: FrontendCommandRequirementReadiness,
  definitionCoverage: Readonly<FrontendDefinitionCoverage>,
): FrontendCommandAvailabilityIndex {
  const byKindEntries = CANONICAL_PLAYER_COMMAND_KINDS.map((kind) => {
    const support = CANONICAL_PLAYER_COMMAND_SUPPORT[kind]
    const required =
      'requires' in support
        ? [...support.requires] as FrontendCommandRequirement[]
        : []
    const missingRequirements = required.filter(
      (requirement) => requirements[requirement] !== true,
    )
    const definitionGaps = definitionGapsForCommand(
      kind,
      definitionCoverage,
    )
    const routeAvailable =
      support.supported &&
      missingRequirements.length === 0 &&
      definitionGaps.length === 0
    const status: FrontendCommandRouteStatus = !support.supported
      ? 'unsupported'
      : definitionGaps.length > 0
        ? 'definition-gap'
        : missingRequirements.length > 0
          ? 'missing-runtime-requirement'
          : 'available'

    const availability: FrontendCommandAvailability = {
      kind,
      family: commandFamily(kind),
      supported: support.supported,
      routeAvailable,
      status,
      authority: support.authority,
      blocker:
        'blocker' in support &&
        typeof support.blocker === 'string'
          ? support.blocker
          : null,
      requirements: required,
      missingRequirements,
      definitionGaps,
    }
    return [kind, availability] as const
  })
  const byKind = Object.fromEntries(byKindEntries) as Record<
    CanonicalPlayerCommandKind,
    FrontendCommandAvailability
  >

  const byFamily = Object.fromEntries(
    FRONTEND_COMMAND_FAMILIES.map((family) => {
      const commands = CANONICAL_PLAYER_COMMAND_KINDS.filter(
        (kind) => commandFamily(kind) === family,
      )
      return [
        family,
        {
          family,
          commandKinds: commands,
          supportedCount: commands.filter(
            (kind) => byKind[kind].supported,
          ).length,
          routeAvailableCount: commands.filter(
            (kind) => byKind[kind].routeAvailable,
          ).length,
        },
      ] as const
    }),
  ) as unknown as Record<
    FrontendCommandFamily,
    FrontendCommandFamilyAvailability
  >

  return { byKind, byFamily }
}

function definitionGapsForCommand(
  kind: CanonicalPlayerCommandKind,
  coverage: Readonly<FrontendDefinitionCoverage>,
): readonly string[] {
  switch (kind) {
    case 'dream.purchase-upgrade':
    case 'dream.request-reset':
    case 'dream.request-black-hole-reset':
      return coverage.domains['dream-upgrades'].gaps
    case 'reality.purchase-upgrade':
      return coverage.domains['reality-upgrades'].gaps
    case 'quantum.purchase-upgrade':
      return coverage.domains['quantum-upgrades'].gaps
    default:
      return []
  }
}

function inspectDefinitionDomain(
  inspect: () => readonly (string | number | bigint)[],
): FrontendDefinitionDomainCoverage {
  try {
    const gaps = inspect().map(String)
    return { complete: gaps.length === 0, gaps }
  } catch (error) {
    return {
      complete: false,
      gaps: [
        `definition-inspection-failed:${
          error instanceof Error ? error.message : String(error)
        }`,
      ],
    }
  }
}

function commandFamily(
  kind: CanonicalPlayerCommandKind,
): FrontendCommandFamily {
  const family = kind.slice(0, kind.indexOf('.'))
  if (
    FRONTEND_COMMAND_FAMILIES.some(
      (candidate) => candidate === family,
    )
  ) {
    return family as FrontendCommandFamily
  }
  throw new Error(`Unknown canonical command family '${family}'.`)
}

function hasCommandKind(kind: string): kind is CanonicalPlayerCommandKind {
  return Object.prototype.hasOwnProperty.call(
    CANONICAL_PLAYER_COMMAND_SUPPORT,
    kind,
  )
}

function assertRevision(name: string, value: number): void {
  if (!isSafeNonNegativeInteger(value)) {
    throw new Error(
      `${name} revision must be a non-negative safe integer.`,
    )
  }
}

function freezeFrontendProjection<T>(
  value: T,
  sourceOwnership: 'borrowed' | 'detached-frozen',
): DeepReadonly<T> {
  return sourceOwnership === 'detached-frozen' && import.meta.env?.PROD === true
    ? Object.freeze(value) as DeepReadonly<T>
    : deepFreezePlainGraph(value)
}

interface SkillPreviewDependencies {
  readonly points: bigint
  readonly fragments: bigint
  readonly ownedSkillIds: string
  readonly queuedSkillIds: string
  readonly firstInfinityComplete: boolean
  readonly quantumUnlockMask: number
  readonly manualFacilityCounts: string
  readonly challengeSignature: string
}

const skillPreviewDependenciesByCatalog = new WeakMap<
  object,
  SkillPreviewDependencies
>()

/**
 * Avoids rebuilding the authored 104-skill transaction preview when none of
 * the canonical inputs read by that projector changed. The optional projector
 * keeps the dependency boundary directly testable without runtime probes.
 */
export function selectStableFrontendSkillPreview(
  state: Readonly<CanonicalGameStateV1>,
  previous: DeepReadonly<CanonicalSkillCatalogPreview> | undefined,
  project: (
    source: CanonicalGameStateV1,
  ) => CanonicalSkillCatalogPreview = previewCanonicalSkillCatalog,
): CanonicalSkillCatalogPreview {
  const dependencies = selectSkillPreviewDependencies(state)
  if (
    previous !== undefined &&
    sameSkillPreviewDependencies(
      skillPreviewDependenciesByCatalog.get(previous),
      dependencies,
    )
  ) {
    return previous as CanonicalSkillCatalogPreview
  }
  const next = reuseSkillCatalogPreview(
    previous,
    project(state as CanonicalGameStateV1),
  )
  skillPreviewDependenciesByCatalog.set(next, dependencies)
  return next
}

function selectSkillPreviewDependencies(
  state: Readonly<CanonicalGameStateV1>,
): SkillPreviewDependencies {
  const unlocks = state.quantum.unlocks
  return {
    points: state.skills.points,
    fragments: state.skills.fragments,
    ownedSkillIds: Object.entries(state.skills.byId)
      .filter(([, runtime]) => runtime.owned)
      .map(([skillId]) => skillId)
      .sort()
      .join('\u0000'),
    queuedSkillIds: [...state.skills.activeAutoAssignment]
      .sort()
      .join('\u0000'),
    challengeSignature: [
      state.challenges?.active ?? '',
      state.challenges?.galvanizers ?? 0n,
      state.challenges?.blankSlateCompleted,
      state.challenges?.trialAndErrorCompleted,
      state.challenges?.presentDayCompleted,
      state.challenges?.minimalistCompleted,
      state.challenges?.noScienceCompleted,
      ...(state.challenges?.completedQuantumChallenges ?? []),
      ...(state.challenges?.galvanizedSkillIds ?? []),
    ].join('\u0000'),
    manualFacilityCounts: BASIC_DYSON_FACILITY_IDS.map(
      (facilityId) => state.dyson.facilities[facilityId][1],
    ).join('\u0000'),
    firstInfinityComplete: state.meta.firstInfinityComplete,
    quantumUnlockMask:
      Number(unlocks.fragments) |
      (Number(unlocks.purity) << 1) |
      (Number(unlocks.terra) << 2) |
      (Number(unlocks.power) << 3) |
      (Number(unlocks.paragade) << 4) |
      (Number(unlocks.stellar) << 5),
  }
}

function sameSkillPreviewDependencies(
  before: SkillPreviewDependencies | undefined,
  after: SkillPreviewDependencies,
): boolean {
  return (
    before !== undefined &&
    before.points === after.points &&
    before.fragments === after.fragments &&
    before.ownedSkillIds === after.ownedSkillIds &&
    before.queuedSkillIds === after.queuedSkillIds &&
    before.manualFacilityCounts === after.manualFacilityCounts &&
    before.challengeSignature === after.challengeSignature &&
    before.firstInfinityComplete === after.firstInfinityComplete &&
    before.quantumUnlockMask === after.quantumUnlockMask
  )
}

function reuseSkillCatalogPreview(
  previous: DeepReadonly<CanonicalSkillCatalogPreview> | undefined,
  next: CanonicalSkillCatalogPreview,
): CanonicalSkillCatalogPreview {
  if (previous === undefined) return next
  if (
    previous.complete !== next.complete ||
    previous.definitionGap !== next.definitionGap ||
    !sameOrderedStrings(
      previous.reset.refundableSkillIds,
      next.reset.refundableSkillIds,
    ) ||
    !sameOrderedStrings(
      previous.reset.retainedSkillIds,
      next.reset.retainedSkillIds,
    ) ||
    !sameOrderedStrings(
      previous.reset.queuedSkillIds,
      next.reset.queuedSkillIds,
    ) ||
    previous.skills.length !== next.skills.length
  ) {
    return next
  }
  for (let index = 0; index < next.skills.length; index += 1) {
    const before = previous.skills[index]
    const after = next.skills[index]
    if (before === undefined || after === undefined) return next
    if (
      before.skillId !== after.skillId ||
      before.cost !== after.cost ||
      before.owned !== after.owned ||
      before.galvanized !== after.galvanized ||
      before.galvanizationUnlocked !== after.galvanizationUnlocked ||
      before.canGalvanize !== after.canGalvanize ||
      before.visible !== after.visible ||
      before.unlocked !== after.unlocked ||
      before.queued !== after.queued ||
      before.visualState !== after.visualState ||
      before.fragment !== after.fragment ||
      before.intrinsicallyRefundable !== after.intrinsicallyRefundable ||
      !sameOrderedStrings(before.requiredSkillIds, after.requiredSkillIds) ||
      !sameOrderedStrings(
        before.shadowRequiredSkillIds,
        after.shadowRequiredSkillIds,
      ) ||
      !sameOrderedStrings(
        before.exclusiveWithSkillIds,
        after.exclusiveWithSkillIds,
      ) ||
      !sameSkillActionPreview(before.purchase, after.purchase) ||
      before.purchase.pointsRequired !== after.purchase.pointsRequired ||
      !sameSkillActionPreview(before.refund, after.refund) ||
      before.refund.pointsReturned !== after.refund.pointsReturned ||
      before.refund.fragmentsRemoved !== after.refund.fragmentsRemoved
    ) {
      return next
    }
  }
  return previous as CanonicalSkillCatalogPreview
}

function sameSkillActionPreview(
  before: Readonly<{
    readonly eligible: boolean
    readonly code: string
    readonly affectedSkillIds: readonly string[]
  }>,
  after: Readonly<{
    readonly eligible: boolean
    readonly code: string
    readonly affectedSkillIds: readonly string[]
  }>,
): boolean {
  return (
    before.eligible === after.eligible &&
    before.code === after.code &&
    sameOrderedStrings(before.affectedSkillIds, after.affectedSkillIds)
  )
}
