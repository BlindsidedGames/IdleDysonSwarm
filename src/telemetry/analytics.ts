import { Capacitor } from '@capacitor/core'
import type { FrontendGameplaySnapshot } from '../application/frontendSnapshot'
import type { CanonicalPlayerCommand } from '../application/canonicalPlayerCommands'
import type { ReleaseFooterPresentation } from '../platform/releaseFooter'
import { permanentFragmentCount } from '../simulation/galvanization'
import { SKILL_AUGMENTS } from '../simulation/skillSubskills'
import { SPEEDRUN_MILESTONES, type SpeedrunStatistics } from '../simulation/speedrunStatistics'
import { readPresentationPreference, writePresentationPreference } from '../ui/presentationPreferences'

export const ANALYTICS_ENDPOINT = 'https://www.blindsidedgames.com/api/ids/analytics'
export const ANALYTICS_ENABLED_KEY = 'idle-dyson-swarm.analytics.enabled.v1'
export const ANALYTICS_INSTALL_ID_KEY = 'idle-dyson-swarm.analytics.install-id.v1'
export const ANALYTICS_SENT_LEDGER_KEY = 'idle-dyson-swarm.analytics.sent.v1'
export const ANALYTICS_DEV_ENDPOINT_KEY = 'idle-dyson-swarm.analytics.dev-endpoint'

const SCHEMA_VERSION = 1
const FLUSH_DELAY_MS = 2_500
const MAX_BATCH_SIZE = 20
const TRACKED_GOALS = [1, 5, 10] as const

export type AnalyticsPlatform = 'android' | 'ios' | 'steam' | 'desktop' | 'web'

export interface AnalyticsEventPayload {
  readonly event:
    | 'session_start'
    | 'goal_reached'
    | 'milestone'
    | 'transcendence_purchase'
    | 'challenge_event'
    | 'skill_fracture'
  readonly subject: string
  readonly action: string
  readonly assist: string
  readonly durationSeconds: number
  readonly value: number
  readonly offlineSeconds: number
  readonly extra: number
}

interface SentLedger {
  sessionDay?: string
  goals?: number[]
  milestones?: string[]
  challenges?: string[]
  lastTranscendenceSeconds?: number
}

/** Enabled by default; players can opt out anytime in Settings. */
export function readAnalyticsEnabled(): boolean {
  return readPresentationPreference(ANALYTICS_ENABLED_KEY) !== 'false'
}

export function writeAnalyticsEnabled(enabled: boolean): void {
  writePresentationPreference(ANALYTICS_ENABLED_KEY, enabled ? 'true' : 'false')
}

function getOrCreateInstallId(): string {
  const existing = readPresentationPreference(ANALYTICS_INSTALL_ID_KEY)
  if (existing && /^[A-Za-z0-9-]{8,40}$/.test(existing)) return existing
  const generated = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `ids-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  writePresentationPreference(ANALYTICS_INSTALL_ID_KEY, generated)
  return generated
}

function readLedger(): SentLedger {
  const raw = readPresentationPreference(ANALYTICS_SENT_LEDGER_KEY)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed as SentLedger : {}
  } catch {
    return {}
  }
}

function writeLedger(ledger: SentLedger): void {
  try {
    writePresentationPreference(ANALYTICS_SENT_LEDGER_KEY, JSON.stringify(ledger))
  } catch {
    // Device-local deduplication must never block gameplay.
  }
}

export function resolveAnalyticsPlatform(releaseFooter?: Readonly<ReleaseFooterPresentation>): AnalyticsPlatform {
  const footerPlatform = releaseFooter?.platform
  if (footerPlatform === 'Android') return 'android'
  if (footerPlatform === 'iOS') return 'ios'
  if (footerPlatform === 'Steam') return 'steam'
  if (footerPlatform === 'Desktop') return 'desktop'
  const cap = Capacitor.getPlatform()
  if (cap === 'android') return 'android'
  if (cap === 'ios') return 'ios'
  return 'web'
}

function resolveEndpoint(): string | null {
  const devOverride = readPresentationPreference(ANALYTICS_DEV_ENDPOINT_KEY)
  if (devOverride && /^https?:\/\//.test(devOverride)) return devOverride
  if (import.meta.env.DEV) return null
  return ANALYTICS_ENDPOINT
}

function formatAssist(speedruns?: Readonly<SpeedrunStatistics>): string {
  if (!speedruns) return 'none'
  if (speedruns.debug === 'yes') return 'debug'
  const parts: string[] = []
  if (speedruns.storedTime === 'yes') parts.push('offline')
  if (speedruns.botBoostUsed) parts.push('boost')
  return parts.length > 0 ? parts.join('+') : 'none'
}

function runDurationSeconds(gameplay: FrontendGameplaySnapshot): { duration: number; offline: number } {
  const run = gameplay.progression.statistics.speedruns
  if (run) {
    const active = run.activeSeconds ?? 0
    const stored = run.storedTimeSeconds ?? 0
    if (active + stored > 0) return { duration: Math.round(active + stored), offline: Math.round(stored) }
  }
  return { duration: Math.round(gameplay.progression.statistics.trackedSimulatedSeconds ?? 0), offline: 0 }
}

/**
 * Lightweight, privacy-first gameplay analytics reporter.
 * Never throws, never touches save files, and silently drops when offline or disabled.
 */
export function createGameplayAnalyticsReporter(options: {
  readonly platform: AnalyticsPlatform
  readonly appVersion: string
}) {
  const queue: AnalyticsEventPayload[] = []
  const installId = getOrCreateInstallId()
  let ledger = readLedger()
  let flushTimer: ReturnType<typeof setTimeout> | null = null
  let disposed = false

  const flush = () => {
    if (flushTimer !== null) {
      clearTimeout(flushTimer)
      flushTimer = null
    }
    if (queue.length === 0 || !readAnalyticsEnabled()) {
      queue.length = 0
      return
    }
    const endpoint = resolveEndpoint()
    if (!endpoint || typeof fetch !== 'function') {
      queue.length = 0
      return
    }
    const batch = queue.splice(0, MAX_BATCH_SIZE)
    const body = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      platform: options.platform,
      appVersion: options.appVersion,
      installId,
      events: batch,
    })
    void fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      credentials: 'omit',
      keepalive: true,
    }).catch(() => undefined)
    if (queue.length > 0 && !disposed) scheduleFlush()
  }

  const scheduleFlush = () => {
    if (disposed || flushTimer !== null) return
    flushTimer = setTimeout(flush, FLUSH_DELAY_MS)
  }

  const enqueue = (event: AnalyticsEventPayload) => {
    if (disposed || !readAnalyticsEnabled()) return
    queue.push(event)
    if (queue.length >= MAX_BATCH_SIZE) flush()
    else scheduleFlush()
  }

  const handleHide = () => {
    if (typeof document === 'undefined' || document.visibilityState === 'hidden') flush()
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flush)
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleHide)
  }

  return {
    observeSnapshot(gameplay: FrontendGameplaySnapshot) {
      if (!readAnalyticsEnabled()) return
      let ledgerDirty = false
      const speedruns = gameplay.progression.statistics.speedruns
      const assist = formatAssist(speedruns)
      const today = new Date().toISOString().slice(0, 10)
      if (ledger.sessionDay !== today) {
        ledger = { ...ledger, sessionDay: today }
        ledgerDirty = true
        enqueue({
          event: 'session_start',
          subject: 'daily',
          action: 'open',
          assist,
          durationSeconds: 0,
          value: Number(gameplay.progression.statistics.lifetime.botCapOverflowRewards ?? 0n),
          offlineSeconds: 0,
          extra: gameplay.progression.challenges?.galvanizedSkillIds?.length ?? 0,
        })
      }

      const goalStage = Number(gameplay.progression.dyson.goalStage ?? 0n)
      const sentGoals = new Set(ledger.goals ?? [])
      const timing = runDurationSeconds(gameplay)
      for (const goal of TRACKED_GOALS) {
        if (goalStage >= goal && !sentGoals.has(goal)) {
          sentGoals.add(goal)
          ledgerDirty = true
          enqueue({
            event: 'goal_reached',
            subject: `goal_${goal}`,
            action: 'reached',
            assist,
            durationSeconds: timing.duration,
            value: goal,
            offlineSeconds: timing.offline,
            extra: 0,
          })
        }
      }
      if (ledgerDirty) ledger = { ...ledger, goals: [...sentGoals] }

      if (speedruns) {
        const sentMilestones = new Set(ledger.milestones ?? [])
        for (const id of SPEEDRUN_MILESTONES) {
          if (id === 'debugQualification') continue
          const record = speedruns.milestones[id]
          if (!record || sentMilestones.has(id)) continue
          sentMilestones.add(id)
          ledgerDirty = true
          const active = record.activeSeconds ?? 0
          const stored = record.storedTimeSeconds ?? 0
          const duration = active + stored > 0 ? active + stored : (record.elapsedSeconds ?? timing.duration)
          enqueue({
            event: 'milestone',
            subject: id,
            action: 'reached',
            assist: formatAssist({ ...speedruns, ...record }),
            durationSeconds: Math.round(Math.max(0, duration)),
            value: 1,
            offlineSeconds: Math.round(Math.max(0, stored)),
            extra: gameplay.progression.challenges?.galvanizedSkillIds?.length ?? 0,
          })
        }
        if (ledgerDirty) ledger = { ...ledger, milestones: [...sentMilestones] }
      }

      const challenges = gameplay.progression.challenges
      if (challenges?.completionSeconds) {
        const sentChallenges = new Set(ledger.challenges ?? [])
        for (const [challengeId, seconds] of Object.entries(challenges.completionSeconds)) {
          // A best time from an imported save has no trustworthy Shattered loadout.
          if (challengeId === 'shattered') continue
          if (typeof seconds !== 'number' || !Number.isFinite(seconds) || sentChallenges.has(challengeId)) continue
          sentChallenges.add(challengeId)
          ledgerDirty = true
          enqueue({
            event: 'challenge_event',
            subject: challengeId,
            action: 'complete',
            assist,
            durationSeconds: Math.round(Math.max(0, seconds)),
            value: 1,
            offlineSeconds: 0,
            extra: challenges.galvanizedSkillIds?.length ?? 0,
          })
        }
        if (ledgerDirty) ledger = { ...ledger, challenges: [...sentChallenges] }
      }

      if (ledgerDirty) writeLedger(ledger)
    },

    recordCommand(command: CanonicalPlayerCommand, before: FrontendGameplaySnapshot) {
      if (!readAnalyticsEnabled()) return
      const assist = formatAssist(before.progression.statistics.speedruns)
      const timing = runDurationSeconds(before)
      const fracturedCount = before.progression.challenges?.galvanizedSkillIds?.length ?? 0
      const startingShattered = command.kind === 'challenge.enter' && command.challengeId === 'shattered'
      const leavingShattered = before.progression.challenges?.active === 'shattered' &&
        (command.kind === 'challenge.abandon' || command.kind === 'quantum.request-leap' ||
          command.kind === 'avocado.request-overflow-reset')

      // These commands are accepted before we report. The pre-reset snapshot is the
      // last place to count the player's actual preparation or finishing loadout.
      if (startingShattered || leavingShattered) {
        enqueue({
          event: 'challenge_event',
          subject: 'shattered',
          action: startingShattered ? 'start' : command.kind === 'quantum.request-leap' ? 'complete' : 'abandon',
          assist,
          durationSeconds: startingShattered ? 0 : Math.round(before.progression.statistics.currentQuantumRun.simulatedSeconds),
          value: Number(permanentFragmentCount(before.progression)),
          offlineSeconds: 0,
          extra: SKILL_AUGMENTS.filter(augment => augment.fragment && before.progression.skills.byId[augment.id]?.owned).length,
        })
        if (command.kind !== 'avocado.request-overflow-reset') return
      }

      if (command.kind === 'avocado.request-overflow-reset') {
        const nextCount = Number(before.progression.statistics.lifetime.botCapOverflowRewards ?? 0n) + 1
        const prevMark = ledger.lastTranscendenceSeconds ?? 0
        const runSeconds = Math.max(0, timing.duration - prevMark)
        ledger = { ...ledger, lastTranscendenceSeconds: timing.duration }
        writeLedger(ledger)
        enqueue({
          event: 'milestone',
          subject: 'transcendence_repeat',
          action: 'complete',
          assist,
          durationSeconds: Math.round(runSeconds),
          value: nextCount,
          offlineSeconds: timing.offline,
          extra: fracturedCount,
        })
      } else if (command.kind === 'discovery.purchase') {
        const firstChoice = command.purchase === 'unlock' && !before.progression.realityTranscendence ? 1 : 0
        enqueue({
          event: 'transcendence_purchase',
          subject: 'discovery',
          action: command.purchase,
          assist,
          durationSeconds: timing.duration,
          value: firstChoice,
          offlineSeconds: 0,
          extra: Number(before.resources.avocado.overflowPoints ?? 0n),
        })
      } else if (command.kind === 'reality-transcendence.purchase') {
        const firstChoice = command.purchase === 'unlock' && !before.progression.discovery?.unlocked ? 1 : 0
        enqueue({
          event: 'transcendence_purchase',
          subject: 'reality',
          action: command.purchase,
          assist,
          durationSeconds: timing.duration,
          value: firstChoice,
          offlineSeconds: 0,
          extra: Number(before.resources.avocado.overflowPoints ?? 0n),
        })
      } else if (command.kind === 'challenge.enter') {
        enqueue({
          event: 'challenge_event',
          subject: command.challengeId,
          action: 'start',
          assist,
          durationSeconds: 0,
          value: 1,
          offlineSeconds: 0,
          extra: fracturedCount,
        })
      } else if (command.kind === 'challenge.enter-blank-slate' || command.kind === 'challenge.enter-trial-and-error' || command.kind === 'challenge.enter-no-science') {
        const id = command.kind === 'challenge.enter-blank-slate' ? 'blank-slate'
          : command.kind === 'challenge.enter-trial-and-error' ? 'trial-and-error' : 'no-science'
        enqueue({
          event: 'challenge_event',
          subject: id,
          action: 'start',
          assist,
          durationSeconds: 0,
          value: 1,
          offlineSeconds: 0,
          extra: fracturedCount,
        })
      } else if (command.kind === 'challenge.abandon' && before.progression.challenges?.active) {
        enqueue({
          event: 'challenge_event',
          subject: before.progression.challenges.active,
          action: 'abandon',
          assist,
          durationSeconds: 0,
          value: 1,
          offlineSeconds: 0,
          extra: fracturedCount,
        })
      } else if (command.kind === 'skill.galvanize') {
        const remaining = Math.max(0, Number(before.progression.challenges?.galvanizers ?? 0n) - 1)
        enqueue({
          event: 'skill_fracture',
          subject: command.skillId,
          action: 'fracture',
          assist,
          durationSeconds: timing.duration,
          value: remaining,
          offlineSeconds: 0,
          extra: fracturedCount + 1,
        })
      }
    },

    flush,
    dispose() {
      flush()
      disposed = true
      if (typeof window !== 'undefined') window.removeEventListener('pagehide', flush)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', handleHide)
    },
  }
}
