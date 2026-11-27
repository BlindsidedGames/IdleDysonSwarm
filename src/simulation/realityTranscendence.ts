import type { CanonicalGameStateV1, RealityTranscendenceState, RealityTranscendenceBar } from '../game-state/types'
import { hasSwarmAugment } from './skillSubskills'
import { addContinuous, addDiscrete, clampContinuous, CONTINUOUS_MAXIMUM, DISCRETE_MAXIMUM, isDiscreteResource, multiplyContinuous } from './numeric'

export const REALITY_CHANNELS = ['harvest', 'collapse', 'comprehend'] as const
export type RealityChannel = typeof REALITY_CHANNELS[number]
export type RealityPurchase = 'unlock' | 'parallel' | 'resonance' | 'speed' | 'dilation'

export const REALITY_TRANSCENDENCE_TUNING = Object.freeze({
  unlock: 1n, parallel: 3n, resonance: 5n,
  baseSkillPoints: 16n,
  baseGameSpeed: 2, speedPerLevel: 0.25, dilationCap: 8n,
  boosterUnitsPerPurchase: 4, secretBonus: 0.05, secretCap: 27,
  augmentGrowth: 0.1, quantumGrowth: 0.1, logBonusCap: 2,
  priorityMultiplier: 2, rewardGrowth: 10,
  bars: Object.freeze({
    harvest: Object.freeze({ base: 60, growth: 1.5, reward: 100 }),
    collapse: Object.freeze({ base: 120, growth: 1.5, reward: 10 }),
    comprehend: Object.freeze({ base: 3600, growth: 2.5, reward: 1 }),
  }),
})
const T = REALITY_TRANSCENDENCE_TUNING
const EMPTY_BAR = Object.freeze({ completions: 0n, progress: 0 })
const EMPTY_BARS = Object.freeze({ harvest: EMPTY_BAR, collapse: EMPTY_BAR, comprehend: EMPTY_BAR })

export function permanentGameSpeed(
  state: { readonly realityTranscendence?: Pick<RealityTranscendenceState, 'timeDilation'>; readonly timeline?: { readonly doubleTime: { readonly unlocked: boolean } } },
): number {
  return state.realityTranscendence
    ? T.baseGameSpeed + Number(state.realityTranscendence.timeDilation) * T.speedPerLevel
    : state.timeline?.doubleTime.unlocked ? T.baseGameSpeed : 1
}

export function realitySpeedSources(state: Readonly<CanonicalGameStateV1>) {
  return {
    purchased: Number(state.realityTranscendence?.speedUpgrades ?? 0n) * T.speedPerLevel,
    quantum: realityInfluenceBoosterBonus(state.quantum.influenceSpeedBonus),
    secrets: Math.min(T.secretCap, Number(state.infinity.secretsOfTheUniverse)) * T.secretBonus,
    workers: hasSwarmAugment(state, 'selfReplicatingWorkers')
      ? Math.min(T.logBonusCap, T.augmentGrowth * Math.log10(1 + state.dyson.bots))
      : 0,
  }
}

export function realityInfluenceBoosterBonus(value: bigint): number {
  return Math.min(T.logBonusCap, T.quantumGrowth * Math.log10(1 + Number(value) / T.boosterUnitsPerPurchase))
}

export function realitySpeed(sources: ReturnType<typeof realitySpeedSources>): number {
  return 1 + sources.purchased + sources.quantum + sources.secrets + sources.workers
}

export function realityChannelMultiplier(reality: RealityTranscendenceState, channel: RealityChannel): number {
  if (reality.tier === 3) return reality.priority === channel ? T.priorityMultiplier : 1
  return reality.active.includes(channel) ? 1 : 0
}

export function realityRequirement(channel: RealityChannel, completions: bigint): number {
  const { base, growth } = T.bars[channel]
  return base * Math.pow(growth, Number(completions))
}

export function realityReward(channel: RealityChannel, completions: bigint): number {
  return channel === 'comprehend' ? 1
    : clampContinuous(T.bars[channel].reward * Math.pow(T.rewardGrowth, Number(completions)))
}

export function realitySkillPoints(reality: RealityTranscendenceState): bigint {
  return addDiscrete(T.baseSkillPoints, reality.bars.comprehend.completions)
}

/** Binary search the cumulative cost of geometric cycles in units of the first cycle. */
function advanceBar(channel: RealityChannel, bar: RealityTranscendenceBar, elapsed: number): RealityTranscendenceBar {
  if (elapsed <= 0) return bar
  const first = realityRequirement(channel, bar.completions)
  if (!Number.isFinite(first)) return { ...bar, progress: addContinuous(bar.progress, elapsed) }
  const available = addContinuous(bar.progress, elapsed)
  const units = bar.progress / first + elapsed / first
  const tolerance = units * 1e-12
  if (1 - units > tolerance) return { ...bar, progress: available }
  const growth = T.bars[channel].growth
  const logGrowth = Math.log(growth)
  const cost = (count: number) => Math.expm1(count * logGrowth) / (growth - 1)
  let low = 0
  let high = Math.ceil(Math.log1p(units * (growth - 1)) / logGrowth) + 2
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2)
    const required = cost(middle)
    if (Number.isFinite(required) && required - units <= tolerance) low = middle
    else high = middle
  }
  if (low === 0) return { ...bar, progress: available }
  const completions = addDiscrete(bar.completions, BigInt(low))
  const remainder = clampContinuous(Math.max(0, units - cost(low)) * first)
  const next = realityRequirement(channel, completions)
  return { completions, progress: remainder < next ? remainder : Math.max(0, next * (1 - Number.EPSILON)) }
}

/** Sum only newly completed cycles. A reward at or beyond the continuous cap makes the sum saturate. */
function batchReward(channel: 'harvest' | 'collapse', previous: bigint, completed: bigint): number {
  if (completed === 0n) return 0
  if (realityReward(channel, previous + completed - 1n) === CONTINUOUS_MAXIMUM) return CONTINUOUS_MAXIMUM
  return clampContinuous(realityReward(channel, previous) *
    (Math.expm1(Number(completed) * Math.log(T.rewardGrowth)) / (T.rewardGrowth - 1)))
}

export function advanceRealityTranscendence(candidate: CanonicalGameStateV1, start: CanonicalGameStateV1, seconds: number): CanonicalGameStateV1 {
  const reality = start.realityTranscendence
  if (!reality || seconds <= 0 || !Number.isFinite(seconds)) return candidate
  const speed = realitySpeed(realitySpeedSources(start))
  const advance = (channel: RealityChannel) => advanceBar(channel, reality.bars[channel],
    multiplyContinuous(seconds, multiplyContinuous(speed, realityChannelMultiplier(reality, channel))))
  const bars = { harvest: advance('harvest'), collapse: advance('collapse'), comprehend: advance('comprehend') }
  const harvests = bars.harvest.completions - reality.bars.harvest.completions
  const collapses = bars.collapse.completions - reality.bars.collapse.completions
  const skillPoints = bars.comprehend.completions - reality.bars.comprehend.completions
  return {
    ...candidate,
    realityTranscendence: { ...reality, bars },
    reality: { ...candidate.reality,
      influence: addContinuous(candidate.reality.influence, batchReward('harvest', reality.bars.harvest.completions, harvests)),
      universeDesignationCount: addDiscrete(candidate.reality.universeDesignationCount, harvests),
    },
    dream: { ...candidate.dream, strangeMatter: addContinuous(candidate.dream.strangeMatter, batchReward('collapse', reality.bars.collapse.completions, collapses)) },
    skills: { ...candidate.skills, points: addDiscrete(candidate.skills.points, skillPoints) },
  }
}

export function resetRealityTranscendence(reality: RealityTranscendenceState): RealityTranscendenceState {
  return { ...reality, bars: EMPTY_BARS }
}

export function realityPurchaseCost(reality: RealityTranscendenceState | undefined, purchase: RealityPurchase): bigint | null {
  switch (purchase) {
    case 'unlock': return reality ? null : T.unlock
    case 'parallel': return reality?.tier === 1 ? T.parallel : null
    case 'resonance': return reality?.tier === 2 ? T.resonance : null
    case 'speed': return reality && reality.speedUpgrades < DISCRETE_MAXIMUM ? reality.speedUpgrades + 1n : null
    case 'dilation': return reality && reality.timeDilation < T.dilationCap ? reality.timeDilation + 1n : null
    default: return null
  }
}

export function selectRealityFocus(reality: RealityTranscendenceState, channel: RealityChannel): RealityTranscendenceState {
  if (!REALITY_CHANNELS.includes(channel)) return reality
  if (reality.tier === 3) return reality.priority === channel ? reality : { ...reality, priority: channel }
  if (reality.active.includes(channel)) return reality
  return { ...reality, active: [...reality.active.slice(1), channel] }
}

export function validateRealityTranscendence(reality: RealityTranscendenceState | undefined): string | null {
  if (reality === undefined) return null
  if (!reality || ![1, 2, 3].includes(reality.tier) || !isDiscreteResource(reality.speedUpgrades) ||
    !isDiscreteResource(reality.timeDilation) || reality.timeDilation > T.dilationCap ||
    !REALITY_CHANNELS.includes(reality.priority) || !Array.isArray(reality.active) ||
    reality.active.length !== reality.tier || new Set(reality.active).size !== reality.tier ||
    !reality.active.every(channel => REALITY_CHANNELS.includes(channel))) return 'Invalid Reality Transcendence state.'
  for (const channel of REALITY_CHANNELS) {
    const bar = reality.bars?.[channel]
    if (!bar || !isDiscreteResource(bar.completions) || !Number.isFinite(bar.progress) ||
      bar.progress < 0 || bar.progress >= realityRequirement(channel, bar.completions)) return 'Invalid Reality Transcendence bar.'
  }
  return null
}

export function createRealityTranscendence(): RealityTranscendenceState {
  return { tier: 1, active: ['harvest'], priority: 'harvest', bars: EMPTY_BARS, speedUpgrades: 0n, timeDilation: 0n }
}
