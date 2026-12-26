import { grantTinkerFacilities, canTinkerAssemblyLines, resolveTinkerFacilityYields, type TinkerFacilityYields } from './manualFacilityAugments'
import { hasManualLabourAugment, MANUAL_LABOUR_AUGMENTS } from './skillSubskills'
import { manualBotYield, activateManualLabour, completeManualLabour, completedManualLabourWork, handAssemblyCooldown, MANUAL_LABOUR_TUNING } from './manualLabourAugments'
import { recordCompletedTinkers } from './tinkerGoalProgress'
import { challengeAllowsTinker, effectiveDivisions, isBreakInfinityEnabled } from './infinityChallenges'
import { recordBotBoostUsage } from './botBoost'
import {
  isFiniteNonNegativeNumber,
  isSafeNonNegativeInteger,
} from '../core/finiteNonNegativeNumber'
import type { CanonicalGameStateV1 } from '../game-state/types'
import { clampPreBreakInfinityBots } from './infinityCycle'
import { addContinuous, multiplyContinuous } from './numeric'

const MINIMUM_TINKER_COOLDOWN_SECONDS = 0.01
const STARTING_PROGRESS_SECONDS = 0.1
const MANUAL_LABOUR_COOLDOWN_SECONDS = 0.2
const BOT_MINIMUM_COOLDOWN_SECONDS = 0.5
const TINKER_TIME_EPSILON_SECONDS = 1e-12

export interface CanonicalTinkerStats {
  readonly botYield: number
  readonly assemblyYield: number
  readonly facilityYields?: TinkerFacilityYields
  readonly cooldownSeconds: number
}

/**
 * Transient interaction state. Unity does not persist the running button
 * coroutine/progress, so a fresh runtime session starts idle.
 */
export interface CanonicalTinkerRuntimeState {
  readonly running: boolean
  readonly repeat: boolean
  /** Transient identity of the active visual cycle. */
  readonly cycleId: number
  readonly elapsedSeconds: number
  readonly effectiveManualLabour: boolean
  readonly cooldownSeconds: number
}

export interface CanonicalTinkerAdvanceResult {
  readonly state: CanonicalGameStateV1
  readonly runtime: CanonicalTinkerRuntimeState
  readonly botsGranted: number
  readonly assemblyLinesGranted: number
  readonly completions: number
  /** Unused active interval after a nonrepeat completion stops Tinker. */
  readonly unusedIdleSeconds: number
}

export type CanonicalTinkerStartEligibility =
  | 'available'
  | 'already-running'
  | 'challenge-disabled'

export type CanonicalTinkerPresentationMode =
  | 'hand-assembly'
  | 'default'
  | 'manual-labour-blocked'
  | 'manual-labour'

/**
 * Presentation-neutral Tinker facts derived from the same synchronization,
 * stat, and horizon authorities used by runtime commands.
 */
export interface CanonicalTinkerUiFacts {
  readonly runtime: Readonly<CanonicalTinkerRuntimeState>
  readonly stats: Readonly<CanonicalTinkerStats>
  readonly presentationMode: CanonicalTinkerPresentationMode
  readonly facilitiesDisabled: boolean
  readonly canStart: boolean
  readonly eligibility: CanonicalTinkerStartEligibility
  readonly timeToCompletionSeconds: number | null
}

export function createCanonicalTinkerRuntimeState():
  CanonicalTinkerRuntimeState {
  return Object.freeze({
    running: false,
    repeat: false,
    cycleId: 0,
    elapsedSeconds: 0,
    effectiveManualLabour: false,
    cooldownSeconds: BOT_MINIMUM_COOLDOWN_SECONDS,
  })
}

/**
 * Repairs only transient visual identity from an older live module instance.
 * The cycle id does not affect completion, rewards, or durable save state.
 */
export function normalizeCanonicalTinkerRuntimeState(
  runtime: Readonly<CanonicalTinkerRuntimeState>,
): CanonicalTinkerRuntimeState {
  if (
    isSafeNonNegativeInteger(runtime.cycleId)
  ) {
    return runtime
  }
  return Object.freeze({
    ...runtime,
    cycleId: runtime.running ? 1 : 0,
  })
}

/**
 * Selects synchronized transient Tinker facts without advancing time or
 * mutating the supplied canonical/runtime state.
 */
export function selectCanonicalTinkerUiFacts(
  state: Readonly<CanonicalGameStateV1>,
  runtime: Readonly<CanonicalTinkerRuntimeState>,
  assemblyYield: number,
  botMultiplier: 1 | 2 = 1,
  additionalFacilityYields: TinkerFacilityYields = {},
): CanonicalTinkerUiFacts {
  const initialStats = deriveCanonicalTinkerStats(
    state,
    assemblyYield,
    additionalFacilityYields,
  )
  const initial = synchronizeRuntime(
    state,
    runtime,
    initialStats,
  )
  const stats = deriveCanonicalTinkerStats(
    initial.state,
    assemblyYield,
    additionalFacilityYields,
  )
  const synchronized = synchronizeRuntime(
    initial.state,
    initial.runtime,
    stats,
  )
  const allowed = challengeAllowsTinker(state)
  const canStart = allowed && !synchronized.runtime.running
  return Object.freeze({
    runtime: Object.freeze({ ...synchronized.runtime }),
    stats: Object.freeze({ ...stats, botYield: multiplyContinuous(synchronized.runtime.running && hasManualLabourAugment(state, 'handAssembly') ? manualBotYield(state, state.skills.byId[MANUAL_LABOUR_AUGMENTS.patientHands]?.secondaryTimerSeconds ?? 0) : stats.botYield, botMultiplier) }),
    presentationMode: hasManualLabourAugment(state, 'handAssembly') ? 'hand-assembly' : synchronized.runtime.effectiveManualLabour
      ? 'manual-labour'
      : synchronized.state.skills.byId.manualLabour?.owned === true
        ? 'manual-labour-blocked'
        : 'default',
    facilitiesDisabled: state.challenges?.active === 'built-by-hand',
    canStart,
    eligibility: !allowed ? 'challenge-disabled' : canStart ? 'available' : 'already-running',
    timeToCompletionSeconds: synchronized.runtime.running
      ? timeToCanonicalTinkerCompletion(
          synchronized.runtime,
          Number.MAX_VALUE,
        )
      : null,
  })
}

/**
 * Derives Unity's current Tinker stats from canonical durable state and the
 * already-materialized assembly yield.
 */
export function deriveCanonicalTinkerStats(
  state: Readonly<CanonicalGameStateV1>,
  assemblyYield: number,
  additionalFacilityYields: TinkerFacilityYields = {},
): CanonicalTinkerStats {
  return Object.freeze({
    facilityYields: resolveTinkerFacilityYields(state, assemblyYield, additionalFacilityYields),
    botYield: manualBotYield(state),
    assemblyYield: requireFiniteNonNegative(
      challengeAllowsTinker(state) ? assemblyYield : 0,
      'assemblyYield',
    ),
    cooldownSeconds: hasManualLabourAugment(state, 'handAssembly') ? handAssemblyCooldown(state) : Math.max(
      MINIMUM_TINKER_COOLDOWN_SECONDS,
      requireFiniteNonNegative(
        state.dyson.manualCreationIntervalSeconds,
        'manualCreationIntervalSeconds',
      ),
    ),
  })
}

/**
 * Keeps Unity's initial progress seed for original Tinker; Hand Assembly always
 * pays its full cooldown so restarting cannot outperform held repeat.
 */
export function startCanonicalTinker(
  state: Readonly<CanonicalGameStateV1>,
  runtime: Readonly<CanonicalTinkerRuntimeState>,
  stats: Readonly<CanonicalTinkerStats>,
  repeat: boolean,
): CanonicalTinkerAdvanceResult {
  const synchronized = synchronizeRuntime(state, runtime, stats)
  if (!challengeAllowsTinker(state)) return unchanged(synchronized.state, synchronized.runtime)
  if (synchronized.runtime.running) {
    return unchanged(
      synchronized.state,
      repeat && !synchronized.runtime.repeat
        ? { ...synchronized.runtime, repeat: true }
        : synchronized.runtime,
    )
  }
  return unchanged(activateManualLabour(synchronized.state), {
    ...synchronized.runtime,
    running: true,
    repeat,
    cycleId: nextCycleId(synchronized.runtime.cycleId),
    elapsedSeconds: hasManualLabourAugment(state, 'handAssembly') ? 0 : Math.min(
      STARTING_PROGRESS_SECONDS,
      synchronized.runtime.cooldownSeconds,
    ),
  })
}

export function setCanonicalTinkerRepeat(
  state: Readonly<CanonicalGameStateV1>,
  runtime: Readonly<CanonicalTinkerRuntimeState>,
  enabled: boolean,
): CanonicalTinkerAdvanceResult {
  if (!challengeAllowsTinker(state)) return unchanged(state, createCanonicalTinkerRuntimeState())
  if (enabled && !runtime.running) return unchanged(state, runtime)
  if (runtime.repeat === enabled) return unchanged(state, runtime)
  return unchanged(state, { ...runtime, repeat: enabled })
}

/**
 * Returns the exact next completion horizon for event-time scheduling.
 */
export function timeToCanonicalTinkerCompletion(
  runtime: Readonly<CanonicalTinkerRuntimeState>,
  maximumSeconds: number,
): number {
  if (!isFiniteNonNegativeNumber(maximumSeconds)) {
    throw new RangeError('maximumSeconds must be finite and non-negative.')
  }
  if (!runtime.running) return maximumSeconds
  const remainingSeconds = Math.max(
    0,
    runtime.cooldownSeconds - runtime.elapsedSeconds,
  )
  return Math.min(
    maximumSeconds,
    remainingSeconds <= TINKER_TIME_EPSILON_SECONDS
      ? 0
      : remainingSeconds,
  )
}

/**
 * Advances transient progress and applies every completion admitted by the
 * explicit interval. Repeat mode remains backend-owned; non-repeat mode stops
 * after the first completion.
 */
export function advanceCanonicalTinker(
  state: Readonly<CanonicalGameStateV1>,
  runtime: Readonly<CanonicalTinkerRuntimeState>,
  stats: Readonly<CanonicalTinkerStats>,
  seconds: number,
  botMultiplier: 1 | 2 = 1,
): CanonicalTinkerAdvanceResult {
  if (!isFiniteNonNegativeNumber(seconds)) {
    throw new RangeError('Tinker advance seconds must be finite and non-negative.')
  }
  const startingBots = state.dyson.bots
  let synchronized = synchronizeRuntime(state, runtime, stats)
  if (!synchronized.runtime.running) {
    return unchanged(synchronized.state, synchronized.runtime)
  }

  let candidate = synchronized.state
  let active = synchronized.runtime
  let remaining = seconds
  let botsGranted = 0
  let assemblyLinesGranted = 0
  let completions = 0

  while (active.running && remaining >= 0) {
    const stableRepeatCooldown = active.repeat && !hasManualLabourAugment(candidate, 'handAssembly')
      ? stableRepeatTinkerCooldown(candidate, active)
      : null
    if (stableRepeatCooldown !== null) {
      const available = addContinuous(active.elapsedSeconds, remaining)
      const bulkCompletions = Math.min(
        Number.MAX_SAFE_INTEGER,
        Math.floor(
          (available + TINKER_TIME_EPSILON_SECONDS) /
            stableRepeatCooldown,
        ),
      )
      if (bulkCompletions > 0) {
        const manual = active.effectiveManualLabour
        if (manual) {
          const granted = multiplyContinuous(
            stats.assemblyYield,
            bulkCompletions,
          )
          candidate = grantTinkerFacilities(candidate,
            stats.facilityYields ?? { assembly_lines: stats.assemblyYield }, bulkCompletions)
          candidate = { ...candidate, dyson: { ...candidate.dyson,
            manualCreationIntervalSeconds: MANUAL_LABOUR_COOLDOWN_SECONDS } }
          assemblyLinesGranted = addContinuous(
            assemblyLinesGranted,
            granted,
          )
        } else {
          candidate = {
            ...candidate,
            dyson: {
              ...candidate.dyson,
              bots: addContinuous(candidate.dyson.bots, multiplyContinuous(bulkCompletions, botMultiplier)),
              manualCreationIntervalSeconds: BOT_MINIMUM_COOLDOWN_SECONDS,
            },
          }
          botsGranted = addContinuous(botsGranted, bulkCompletions * botMultiplier)
        }
        if (!manual) candidate = grantTinkerFacilities(candidate, stats.facilityYields ?? {}, bulkCompletions)
        candidate = recordCompletedTinkers(candidate, bulkCompletions)
        completions = Math.min(
          Number.MAX_SAFE_INTEGER,
          completions + bulkCompletions,
        )
        active = {
          ...active,
          cycleId: nextCycleId(active.cycleId),
          elapsedSeconds: Math.max(
            0,
            available - bulkCompletions * stableRepeatCooldown,
          ),
          cooldownSeconds: stableRepeatCooldown,
        }
        remaining = 0
        break
      }
    }
    const rawUntilCompletion = Math.max(
      0,
      active.cooldownSeconds - active.elapsedSeconds,
    )
    const untilCompletion =
      rawUntilCompletion <= TINKER_TIME_EPSILON_SECONDS
        ? 0
        : rawUntilCompletion
    if (
      remaining < untilCompletion &&
      untilCompletion - remaining > TINKER_TIME_EPSILON_SECONDS
    ) {
      active = {
        ...active,
        elapsedSeconds: addContinuous(active.elapsedSeconds, remaining),
      }
      remaining = 0
      break
    }
    remaining = Math.max(0, remaining - untilCompletion)
    const handAssembly = hasManualLabourAugment(candidate, 'handAssembly')
    const botYield = handAssembly ? manualBotYield(candidate, candidate.skills.byId[MANUAL_LABOUR_AUGMENTS.patientHands]?.secondaryTimerSeconds ?? 0) : stats.botYield
    const manual = canTinkerAssemblyLines(candidate)
    if (manual) {
      candidate = grantTinkerFacilities(candidate,
        stats.facilityYields ?? { assembly_lines: stats.assemblyYield }, 1)
      candidate = { ...candidate, dyson: { ...candidate.dyson,
        manualCreationIntervalSeconds: MANUAL_LABOUR_COOLDOWN_SECONDS } }
      assemblyLinesGranted = addContinuous(
        assemblyLinesGranted,
        stats.assemblyYield,
      )
    } else {
      candidate = grantTinkerFacilities(candidate, stats.facilityYields ?? {}, 1)
    }
    if (!manual || handAssembly) {
      // This is the ordinary Tinker interval after a refund. Augment speed stays in runtime stats.
      const nextCreationTime = handAssembly ? MANUAL_LABOUR_TUNING.cooldownSeconds :
        candidate.dyson.manualCreationIntervalSeconds >= 1
          ? Math.max(
              0,
              candidate.dyson.manualCreationIntervalSeconds - 1,
            )
          : BOT_MINIMUM_COOLDOWN_SECONDS
      candidate = {
        ...candidate,
        dyson: {
          ...candidate.dyson,
          bots: addContinuous(candidate.dyson.bots, multiplyContinuous(botYield, botMultiplier)),
          manualCreationIntervalSeconds: nextCreationTime,
        },
      }
      botsGranted = addContinuous(botsGranted, multiplyContinuous(botYield, botMultiplier))
    }
    candidate = recordCompletedTinkers(candidate, completedManualLabourWork(candidate))
    candidate = completeManualLabour(candidate)
    completions += 1
    if (!active.repeat) {
      active = {
        ...active,
        running: false,
        cycleId: 0,
        elapsedSeconds: 0,
      }
      break
    }

    const nextStats = deriveCanonicalTinkerStats(
      candidate,
      stats.assemblyYield,
      stats.facilityYields,
    )
    active = {
      ...active,
      cycleId: nextCycleId(active.cycleId),
      elapsedSeconds: 0,
      effectiveManualLabour: canTinkerAssemblyLines(candidate),
      cooldownSeconds: nextStats.cooldownSeconds,
    }
    if (remaining === 0) break
  }

  const cappedBots = clampPreBreakInfinityBots(
    candidate.dyson.bots,
    isBreakInfinityEnabled(candidate),
    effectiveDivisions(candidate),
  )
  if (cappedBots !== candidate.dyson.bots) {
    candidate = {
      ...candidate,
      dyson: { ...candidate.dyson, bots: cappedBots },
    }
  }
  botsGranted = Math.max(0, cappedBots - startingBots)
  if (botMultiplier === 2 && botsGranted > 0) candidate = recordBotBoostUsage(candidate)

  return {
    state: candidate,
    runtime: Object.freeze(active),
    botsGranted,
    assemblyLinesGranted,
    completions,
    unusedIdleSeconds: active.running ? 0 : remaining,
  }
}

function stableRepeatTinkerCooldown(
  state: Readonly<CanonicalGameStateV1>,
  runtime: Readonly<CanonicalTinkerRuntimeState>,
): number | null {
  if (!runtime.repeat || !runtime.running) return null
  if (runtime.effectiveManualLabour) {
    return MANUAL_LABOUR_COOLDOWN_SECONDS
  }
  return state.dyson.manualCreationIntervalSeconds <=
    BOT_MINIMUM_COOLDOWN_SECONDS
    ? BOT_MINIMUM_COOLDOWN_SECONDS
    : null
}

function synchronizeRuntime(
  state: Readonly<CanonicalGameStateV1>,
  runtime: Readonly<CanonicalTinkerRuntimeState>,
  stats: Readonly<CanonicalTinkerStats>,
): {
  readonly state: CanonicalGameStateV1
  readonly runtime: CanonicalTinkerRuntimeState
} {
  if (!challengeAllowsTinker(state)) return { state, runtime: createCanonicalTinkerRuntimeState() }
  const manual = canTinkerAssemblyLines(state)
  const modeChanged = runtime.effectiveManualLabour !== manual
  const creationTime = modeChanged
    ? manual
      ? MANUAL_LABOUR_COOLDOWN_SECONDS
      : state.dyson.manualCreationIntervalSeconds <
          BOT_MINIMUM_COOLDOWN_SECONDS
        ? BOT_MINIMUM_COOLDOWN_SECONDS
        : state.dyson.manualCreationIntervalSeconds
    : state.dyson.manualCreationIntervalSeconds
  const candidate =
    creationTime === state.dyson.manualCreationIntervalSeconds
      ? state
      : {
          ...state,
          dyson: {
            ...state.dyson,
            manualCreationIntervalSeconds: creationTime,
          },
        }
  const changed =
    modeChanged ||
    runtime.cooldownSeconds !== stats.cooldownSeconds
  const cooldownSeconds = modeChanged && !hasManualLabourAugment(state, 'handAssembly')
    ? Math.max(MINIMUM_TINKER_COOLDOWN_SECONDS, creationTime)
    : stats.cooldownSeconds
  return {
    state: candidate as CanonicalGameStateV1,
    runtime: Object.freeze({
      ...runtime,
      cycleId:
        changed && runtime.running
          ? nextCycleId(runtime.cycleId)
          : runtime.cycleId,
      elapsedSeconds: changed ? 0 : runtime.elapsedSeconds,
      effectiveManualLabour: manual,
      cooldownSeconds,
    }),
  }
}

function nextCycleId(current: number): number {
  if (!isSafeNonNegativeInteger(current)) return 1
  return current >= Number.MAX_SAFE_INTEGER ? 1 : current + 1
}

function requireFiniteNonNegative(value: number, field: string): number {
  if (isFiniteNonNegativeNumber(value)) return value
  throw new RangeError(`${field} must be finite and non-negative.`)
}

function unchanged(
  state: Readonly<CanonicalGameStateV1>,
  runtime: Readonly<CanonicalTinkerRuntimeState>,
): CanonicalTinkerAdvanceResult {
  return {
    state: state as CanonicalGameStateV1,
    runtime: Object.freeze({ ...runtime }),
    botsGranted: 0,
    assemblyLinesGranted: 0,
    completions: 0,
    unusedIdleSeconds: 0,
  }
}
