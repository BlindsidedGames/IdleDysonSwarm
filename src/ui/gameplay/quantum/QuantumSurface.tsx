import { realityInfluenceBoosterBonus } from '../../../simulation/realityTranscendence'
import { realityTranscendenceMessages as realityMessages } from '../discovery/realityMessages'
import { infinityTimeBonusMultiplier, INFINITY_TIME_BONUS_MAX_LEVEL } from '../../../simulation/infinityTimeBonus'
import { TimeBonusDetailsDialog } from './TimeBonusDetailsDialog'
import { usePressAndHoldRepeat } from '../usePressAndHoldRepeat'
import { isQuantumChallengeActive } from '../../../simulation/infinityChallenges'
import { discoveryMessages } from '../discovery/messages'
import {
  useRef,
  useState,
} from 'react'
import {
  useIntl,
  type IntlShape,
  type MessageDescriptor,
} from 'react-intl'
import type {
  FrontendCanonicalProgression,
  FrontendCanonicalResources,
  FrontendGameplayPreviews,
} from '../../../application/frontendSnapshot'
import type { CanonicalPlayerCommand } from '../../../application/canonicalPlayerCommands'
import {
  QUANTUM_BULK_UPGRADE_IDS,
  QUANTUM_CONSTANTS,
  type QuantumUpgradeId,
} from '../../../simulation/quantumUpgrades'
import {
  Button,
  InlineResourceAmount,
  ProgressControlsPanel,
  QuantumShardSymbol,
  PurchaseQuantityLabel,
} from '../../components'
import {
  InfinityPointSymbol,
} from '../../components/InfinityPointAmount'
import { formatInfinityPointAmount } from '../../components/infinityPointFormatting'
import { formatGameNumber } from '../../i18n/formatters'
import type { EnabledLocale } from '../../i18n/localeRegistry'
import type { UiRuntimePlayerCommandResult } from '../../runtime'
import { AvotationProgress } from './AvotationProgress'
import {
  quantumMessages as messages,
  quantumUpgradeMessages as upgradeMessages,
} from './messages'
import {
  QUANTUM_PURCHASE_QUANTITIES,
  quantumQuantityBuyMode,
  type QuantumPurchaseQuantity,
} from './quantumPurchaseQuantities'
import { usePlayerSettingsCommands } from '../usePlayerSettingsCommands'
import './quantum.css'

type QuantumCommand = Extract<CanonicalPlayerCommand, { readonly kind: 'quantum.purchase-upgrade' | 'quantum.request-leap' | 'avocado.complete-meditation-step' }>

export interface QuantumCommandAvailability {
  readonly purchaseUpgrade: boolean
  readonly requestLeap: boolean
  readonly completeMeditationStep: boolean
}

export interface QuantumSurfaceProps {
  readonly locale: EnabledLocale
  readonly infinityRunSeconds: number
  readonly resources: FrontendCanonicalResources['quantum']
  /** Retained for compatibility; leap progress is rendered by QuantumControlPanel. */
  readonly infinityPoints?: bigint
  /** Quantum Entanglement converts only unspent IP. */
  readonly availableInfinityPoints: bigint
  readonly progression: Pick<FrontendCanonicalProgression, 'quantum' | 'avocado' | 'discovery' | 'realityTranscendence' | 'secretProgress' | 'challenges'>
  readonly previews: FrontendGameplayPreviews['quantum']
  readonly meditationPreview: FrontendGameplayPreviews['avocado']['meditation']
  readonly commandAvailability: QuantumCommandAvailability
  readonly dispatchPlayer: (command: QuantumCommand) => Promise<UiRuntimePlayerCommandResult>
  readonly onOpenAvocato?: () => void
  readonly purchaseQuantity?: QuantumPurchaseQuantity
  readonly hideMaxed?: boolean
}

const HOLD_TO_PURCHASE_IDS = new Set<QuantumUpgradeId>(
  QUANTUM_BULK_UPGRADE_IDS,
)
const QUANTUM_AMOUNT_MARKER = '__QUANTUM_SHARD_AMOUNT__'
const WHOLE_CURRENCY_FORMAT = { wholeBelowHundred: true } as const

export function QuantumSurface({
  locale,
  resources,
  infinityRunSeconds,
  availableInfinityPoints,
  progression,
  previews,
  meditationPreview,
  commandAvailability,
  dispatchPlayer,
  onOpenAvocato,
  purchaseQuantity = 1,
  hideMaxed = false,
}: QuantumSurfaceProps) {
  const intl = useIntl()

  return (
    <div className="quantum-surface">
      <header className="quantum-surface__summary">
        <div className="quantum-surface__balance">
          <strong className="ui-visually-hidden">
            {intl.formatMessage(messages.shards)}
          </strong>
          <QuantumShardAmount
            locale={locale}
            value={resources.availablePoints}
          />
          <small>{intl.formatMessage(messages.spent, { value: formatGameNumber(locale, resources.pointsSpent, WHOLE_CURRENCY_FORMAT) })}</small>
        </div>
      </header>

      <div className="quantum-surface__content">
        <AvotationProgress
          preview={meditationPreview}
          routeAvailable={commandAvailability.completeMeditationStep}
          dispatchPlayer={dispatchPlayer}
        />

        <QuantumLeapCard
          locale={locale}
          availableInfinityPoints={availableInfinityPoints}
          preview={previews.leap}
          entangled={progression.quantum.unlocks.quantumEntanglement && !isQuantumChallengeActive(progression)}
          routeAvailable={commandAvailability.requestLeap}
          dispatchPlayer={dispatchPlayer}
        />

        <section className="quantum-surface__catalog" aria-labelledby="quantum-upgrades-heading">
          <h2 id="quantum-upgrades-heading">{intl.formatMessage(messages.upgrades)}</h2>
          <div className="quantum-surface__sections">
            {previews.sections.map((section) => (
              <QuantumUpgradeSection
                key={section.sectionId}
                locale={locale}
                section={section}
                previews={previews.upgrades}
                resources={resources}
                infinityRunSeconds={infinityRunSeconds}
                progression={progression}
                routeAvailable={commandAvailability.purchaseUpgrade}
                dispatchPlayer={dispatchPlayer}
                onOpenAvocato={onOpenAvocato}
                purchaseQuantity={purchaseQuantity}
                hideMaxed={hideMaxed}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

interface QuantumUpgradeSectionProps {
  readonly locale: EnabledLocale
  readonly section: FrontendGameplayPreviews['quantum']['sections'][number]
  readonly previews: FrontendGameplayPreviews['quantum']['upgrades']
  readonly infinityRunSeconds: number
  readonly resources: FrontendCanonicalResources['quantum']
  readonly progression: Pick<FrontendCanonicalProgression, 'quantum' | 'avocado' | 'discovery' | 'realityTranscendence' | 'challenges'>
  readonly routeAvailable: boolean
  readonly dispatchPlayer: QuantumSurfaceProps['dispatchPlayer']
  readonly onOpenAvocato?: () => void
  readonly purchaseQuantity: QuantumPurchaseQuantity
  readonly hideMaxed: boolean
}

function QuantumUpgradeSection({
  locale,
  section,
  previews,
  resources,
  infinityRunSeconds,
  progression,
  routeAvailable,
  dispatchPlayer,
  onOpenAvocato,
  purchaseQuantity,
  hideMaxed,
}: QuantumUpgradeSectionProps) {
  const intl = useIntl()
  const headingId = `quantum-section-${section.sectionId}`
  const heading = section.revealed
    ? intl.formatMessage(sectionMessage(section.sectionId))
    : intl.formatMessage(messages.mystery)

  if (!section.revealed) {
    return (
      <section className="quantum-upgrade-section" aria-labelledby={headingId}>
        <h3 id={headingId}>{heading}</h3>
        <ul className="quantum-surface__grid">
          <li>
            <article
              className="quantum-upgrade-card quantum-upgrade-card--mystery"
              aria-labelledby={headingId}
            >
              <div>
                <p>{revealRequirementMessage(intl, locale, section.revealRequirement)}</p>
              </div>
            </article>
          </li>
        </ul>
      </section>
    )
  }

  const sectionPreviews = section.upgradeIds.flatMap((upgradeId) => {
    const preview = previews.find((item) => item.upgradeId === upgradeId)
    return preview === undefined ? [] : [preview]
  })
  const isCosmic = section.sectionId === 'cosmic-structures'
  const nextMega = isCosmic ? nextMegaPreview(sectionPreviews) : null
  const visiblePreviews = isCosmic
    ? nextMega === null ? [] : [nextMega]
    : sectionPreviews.filter((preview) =>
        !hideMaxed || preview.code !== 'already-maxed',
      )

  if (hideMaxed && isCosmic && nextMega === null) return null
  if (hideMaxed && !isCosmic && visiblePreviews.length === 0) return null

  return (
    <section className="quantum-upgrade-section" aria-labelledby={headingId}>
      <h3 id={headingId}>{heading}</h3>
      <ul className="quantum-surface__grid">
        {isCosmic && visiblePreviews.length === 0 ? (
          <li>
            <article className="quantum-upgrade-card quantum-upgrade-card--complete">
              <div>
                <h4>{intl.formatMessage(messages.allMegaStructures)}</h4>
                <p>{intl.formatMessage(messages.allMegaStructuresDescription)}</p>
              </div>
              <Button disabled>{intl.formatMessage(messages.maxed)}</Button>
            </article>
          </li>
        ) : (
          visiblePreviews.map((preview) => (
            <li key={preview.upgradeId}>
              <QuantumUpgradeCard
                locale={locale}
                preview={preview}
                resources={resources}
                infinityRunSeconds={infinityRunSeconds}
                progression={progression}
                routeAvailable={routeAvailable}
                dispatchPlayer={dispatchPlayer}
                onOpenAvocato={onOpenAvocato}
                purchaseQuantity={purchaseQuantity}
              />
            </li>
          ))
        )}
      </ul>
    </section>
  )
}

interface QuantumUpgradeCardProps {
  readonly locale: EnabledLocale
  readonly preview: FrontendGameplayPreviews['quantum']['upgrades'][number]
  readonly infinityRunSeconds: number
  readonly resources: FrontendCanonicalResources['quantum']
  readonly progression: Pick<FrontendCanonicalProgression, 'quantum' | 'avocado' | 'discovery' | 'realityTranscendence' | 'challenges'>
  readonly routeAvailable: boolean
  readonly dispatchPlayer: QuantumSurfaceProps['dispatchPlayer']
  readonly onOpenAvocato?: () => void
  readonly purchaseQuantity: QuantumPurchaseQuantity
}

function QuantumUpgradeCard({ locale, preview, resources, infinityRunSeconds, progression, routeAvailable, dispatchPlayer, onOpenAvocato, purchaseQuantity }: QuantumUpgradeCardProps) {
  const intl = useIntl()
  const pendingRef = useRef(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const name = intl.formatMessage(progression.discovery?.unlocked && preview.upgradeId === 'ScienceBonus' ? discoveryMessages.booster : upgradeMessage(preview.upgradeId, 'Title'))
  const completed = preview.code === 'already-maxed'
  const inactive = isQuantumChallengeActive(progression) && ['Division', 'DoubleIP', 'QuantumEntanglement'].includes(preview.upgradeId)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const timeBonusLevel = Math.min(INFINITY_TIME_BONUS_MAX_LEVEL, resources.timeBonusLevel + 1)
  const isAvocato = preview.upgradeId === 'Avocado'
  const isFreeClaim = preview.upgradeId === 'DoubleIP' && preview.cost === 0n
  const repeatable = HOLD_TO_PURCHASE_IDS.has(preview.upgradeId)
  const resolvedQuantity = repeatable
    ? purchaseQuantity === 'max'
      ? preview.maximumQuantity ?? 0n
      : BigInt(purchaseQuantity)
    : 1n
  const totalCost = preview.cost * resolvedQuantity
  const bulkAffordable = !repeatable || (
    resolvedQuantity > 0n && resolvedQuantity <= (preview.maximumQuantity ?? 0n)
  )
  const unavailable = completed || !preview.eligible || !routeAvailable || !bulkAffordable
  const disabled = pending || unavailable
  const level = upgradeLevel(locale, preview.upgradeId, resources, progression)

  const purchase = async () => {
    if (unavailable || pendingRef.current) return false
    pendingRef.current = true
    setPending(true)
    setFailed(false)
    try {
      const result = await dispatchPlayer({
        kind: 'quantum.purchase-upgrade',
        upgradeId: preview.upgradeId,
        ...(repeatable && purchaseQuantity !== 1 ? {
          quantity: purchaseQuantity === 'max'
            ? 'max' as const
            : BigInt(purchaseQuantity),
        } : {}),
      })
      setFailed(result.status !== 'accepted')
      return result.status === 'accepted'
    } catch {
      setFailed(true)
      return false
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }
  const holdHandlers = usePressAndHoldRepeat(
    repeatable && purchaseQuantity !== 'max' && !unavailable,
    purchase,
    purchaseQuantity,
  )

  return (
    <article
      className={`quantum-upgrade-card${completed ? ' quantum-upgrade-card--complete' : ''}`}
      data-quantum-upgrade-id={preview.upgradeId}
    >
      {preview.upgradeId === 'TimeBonus' ? <button type="button" className="quantum-time-bonus__details" aria-haspopup="dialog" onClick={() => setDetailsOpen(true)}>
        <span className="quantum-time-bonus__title">{name} <span aria-hidden="true">â“˜</span></span>
        <span className="quantum-upgrade-card__level">{intl.formatMessage(messages.level, { value: level })}</span>
        <span>{intl.formatMessage(completed ? upgradeMessages.TimeBonusMaximumDescription : upgradeMessages.TimeBonusDescription, {
          current: formatGameNumber(locale, infinityTimeBonusMultiplier(resources.timeBonusLevel, infinityRunSeconds)),
          next: formatGameNumber(locale, infinityTimeBonusMultiplier(timeBonusLevel, infinityRunSeconds)),
        })}</span>
      </button> : <div>
        <h4>{name}</h4>
        {inactive && <p>{intl.formatMessage(messages.inactiveChallenge)}</p>}
        {level !== null && <p className="quantum-upgrade-card__level">{intl.formatMessage(messages.level, { value: level })}</p>}
        <p>{progression.realityTranscendence && preview.upgradeId === 'InfluenceSpeed'
          ? intl.formatMessage(realityMessages.quantumEffect, { value: formatGameNumber(locale, realityInfluenceBoosterBonus(resources.influenceSpeedBonus) * 100) })
          : intl.formatMessage(progression.discovery?.unlocked && preview.upgradeId === 'ScienceBonus' ? discoveryMessages.boosterEffect : progression.discovery?.unlocked && preview.upgradeId === 'Automation' ? discoveryMessages.automationEffect : progression.discovery?.unlocked && preview.upgradeId === 'Power' ? discoveryMessages.powerSkillsEffect : upgradeMessage(preview.upgradeId, 'Description'))}</p>
      </div>}
      {detailsOpen && <TimeBonusDetailsDialog locale={locale} level={resources.timeBonusLevel} seconds={infinityRunSeconds} onClose={() => setDetailsOpen(false)} />}
      {isAvocato && completed && onOpenAvocato ? (
        <Button variant="primary" onClick={onOpenAvocato}>{intl.formatMessage(messages.openAvocato)}</Button>
      ) : (
        <Button
          variant="primary"
          state={pending ? 'pending' : failed ? 'failure' : 'idle'}
          disabled={disabled}
          aria-label={completed
            ? intl.formatMessage(messages.maxedUpgrade, { name })
            : isFreeClaim
              ? intl.formatMessage(messages.claimUpgrade, { name })
            : intl.formatMessage(
                repeatable && resolvedQuantity !== 1n
                  ? messages.purchaseBulk
                  : messages.purchase,
                {
                  name,
                  quantity: formatGameNumber(locale, resolvedQuantity, WHOLE_CURRENCY_FORMAT),
                  cost: formatGameNumber(locale, totalCost, WHOLE_CURRENCY_FORMAT),
                },
              )}
          onClick={holdHandlers.onClick}
          onPointerDown={holdHandlers.onPointerDown}
          onPointerUp={holdHandlers.onPointerUp}
          onPointerCancel={holdHandlers.onPointerCancel}
          onPointerLeave={holdHandlers.onPointerLeave}
          onKeyDown={holdHandlers.onKeyDown}
          onKeyUp={holdHandlers.onKeyUp}
        >
          <span>{completed
            ? intl.formatMessage(messages.maxed)
            : isFreeClaim
              ? intl.formatMessage(messages.claim)
            : repeatable
              ? intl.formatMessage(messages.purchaseQuantity, { quantity: formatGameNumber(locale, resolvedQuantity, WHOLE_CURRENCY_FORMAT) })
              : preview.eligible || preview.code === 'insufficient-points'
                ? null
                : intl.formatMessage(messages.unavailable)}</span>
          {!completed && !isFreeClaim && (
            <small>
              <QuantumShardAmount locale={locale} value={totalCost} />
            </small>
          )}
        </Button>
      )}
      {failed && <p className="quantum-upgrade-card__feedback" role="alert">{intl.formatMessage(messages.failed)}</p>}
    </article>
  )
}

export interface QuantumControlPanelProps {
  readonly locale: EnabledLocale
  readonly infinityPoints: bigint
  readonly purchaseSettingsOpen: boolean
  readonly purchaseQuantity: QuantumPurchaseQuantity
  readonly hideMaxed: boolean
  readonly onPurchaseSettingsOpenChange: (open: boolean) => void
  readonly dispatchPlayer: (command: Extract<CanonicalPlayerCommand, { kind: 'quantum.set-buy-mode' }>) => Promise<UiRuntimePlayerCommandResult>
  readonly buyModeRouteAvailable: boolean
  readonly onHideMaxedChange: (hideMaxed: boolean) => void
}

export function QuantumControlPanel({
  locale,
  infinityPoints,
  purchaseSettingsOpen,
  purchaseQuantity,
  hideMaxed,
  onPurchaseSettingsOpenChange,
  dispatchPlayer,
  buyModeRouteAvailable,
  onHideMaxedChange,
}: QuantumControlPanelProps) {
  const intl = useIntl()
  const { settingPending, settingFailed, applySetting } = usePlayerSettingsCommands(dispatchPlayer)
  const required = QUANTUM_CONSTANTS.infinityPointsPerQuantumPoint
  const current = infinityPoints < required ? infinityPoints : required
  const progress = Number(current) / Number(required)
  const available = infinityPoints >= required

  return (
    <ProgressControlsPanel
      ariaLabel={intl.formatMessage(messages.progress)}
      className="quantum-control-panel"
      expanded={purchaseSettingsOpen}
      controlsId="quantum-purchase-settings"
      settingsLabel={intl.formatMessage(messages.purchaseSettings)}
      onExpandedChange={onPurchaseSettingsOpenChange}
      summary={(
        <div className="quantum-control-panel__progress-copy">
          <div className="quantum-control-panel__progress-heading">
            <strong>{intl.formatMessage(messages.progress)}</strong>
            {!available ? (
              <span>
                <span className="ui-visually-hidden">
                  {intl.formatMessage(messages.progressValue, {
                    current: formatInfinityPointAmount(
                      locale,
                      infinityPoints,
                    ),
                    required: formatInfinityPointAmount(locale, required),
                  })}
                </span>
                <InlineResourceAmount
                  className="quantum-control-panel__infinity-progress"
                  ariaHidden
                  leadingSymbol={<InfinityPointSymbol />}
                  value={`${formatInfinityPointAmount(locale, infinityPoints)} / ${formatInfinityPointAmount(locale, required)}`}
                />
              </span>
            ) : null}
          </div>
          <span className="quantum-surface__track" role="progressbar" aria-label={intl.formatMessage(messages.progress)} aria-valuemin={0} aria-valuemax={42} aria-valuenow={Number(current)}>
            <span style={{ inlineSize: `${Math.max(0, Math.min(1, progress)) * 100}%` }} />
          </span>
        </div>
      )}
    >
        <label className="quantum-control-panel__hide-maxed">
          <input
            type="checkbox"
            checked={hideMaxed}
            onChange={(event) => onHideMaxedChange(event.currentTarget.checked)}
          />
          <span>{intl.formatMessage(messages.hideMaxed)}</span>
        </label>
        <div className="quantum-control-panel__purchase-settings" role="group" aria-label={intl.formatMessage(messages.purchaseAmount)}>
          {QUANTUM_PURCHASE_QUANTITIES.map((quantity) => (
            <button
              key={quantity}
              type="button"
              aria-pressed={purchaseQuantity === quantity}
              disabled={settingPending || !buyModeRouteAvailable}
              onClick={() => void applySetting({ kind: 'quantum.set-buy-mode', buyMode: quantumQuantityBuyMode(quantity) })}
            >
              <PurchaseQuantityLabel
                label={quantity === 'max'
                  ? intl.formatMessage(messages.buyMax)
                  : intl.formatMessage(messages.buyQuantity, { quantity })}
                referenceLabels={[
                  intl.formatMessage(messages.buyQuantity, { quantity: 100 }),
                  intl.formatMessage(messages.buyMax),
                ]}
              />
            </button>
          ))}
        </div>
        {settingFailed && <p role="alert">{intl.formatMessage(messages.failed)}</p>}
    </ProgressControlsPanel>
  )
}


interface QuantumLeapCardProps {
  readonly locale: EnabledLocale
  readonly availableInfinityPoints: bigint
  readonly preview: FrontendGameplayPreviews['quantum']['leap']
  readonly entangled: boolean
  readonly routeAvailable: boolean
  readonly dispatchPlayer: QuantumSurfaceProps['dispatchPlayer']
}

function QuantumLeapCard({ locale, availableInfinityPoints, preview, entangled, routeAvailable, dispatchPlayer }: QuantumLeapCardProps) {
  const intl = useIntl()
  const pendingRef = useRef(false)
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const reward = availableInfinityPoints / QUANTUM_CONSTANTS.infinityPointsPerQuantumPoint
  const disabled = pending || !preview.eligible || !routeAvailable

  const leap = async () => {
    if (disabled || pendingRef.current) return
    pendingRef.current = true
    setPending(true)
    setFailed(false)
    try {
      const result = await dispatchPlayer({ kind: 'quantum.request-leap' })
      setFailed(result.status !== 'accepted')
      if (result.status === 'accepted') setConfirming(false)
    } catch {
      setFailed(true)
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  return (
    <article className="quantum-leap-card">
      <div>
        <h2>{intl.formatMessage(messages.leap)}</h2>
        <p>{intl.formatMessage(entangled ? messages.leapEntanglementDescription : messages.leapResetDescription)}</p>
      </div>
      {confirming && !entangled ? (
        <div className="quantum-leap-card__confirm">
          <Button variant="primary" state={pending ? 'pending' : failed ? 'failure' : 'idle'} disabled={disabled} onClick={() => void leap()}>{intl.formatMessage(messages.confirmLeap)}</Button>
          <Button disabled={pending} onClick={() => setConfirming(false)}>{intl.formatMessage(messages.cancel)}</Button>
        </div>
      ) : (
        <Button
          variant="primary"
          disabled={disabled}
          aria-label={entangled
            ? intl.formatMessage(messages.leapFor, { value: formatGameNumber(locale, reward, WHOLE_CURRENCY_FORMAT) })
            : undefined}
          onClick={() => entangled ? void leap() : setConfirming(true)}
        >
          {entangled ? (
            <QuantumShardSentence
              locale={locale}
              value={reward}
              template={intl.formatMessage(messages.leapFor, { value: QUANTUM_AMOUNT_MARKER })}
            />
          ) : intl.formatMessage(messages.engageLeap)}
        </Button>
      )}
      {failed && <p className="quantum-leap-card__feedback" role="alert">{intl.formatMessage(messages.failed)}</p>}
    </article>
  )
}

function QuantumShardAmount({ locale, value }: { readonly locale: EnabledLocale; readonly value: bigint }) {
  return (
    <InlineResourceAmount
      className="quantum-shard-amount"
      leadingSymbol={<QuantumShardSymbol />}
      value={formatGameNumber(locale, value, WHOLE_CURRENCY_FORMAT)}
    />
  )
}

function QuantumShardSentence({ locale, value, template }: {
  readonly locale: EnabledLocale
  readonly value: bigint
  readonly template: string
}) {
  const [before = '', rawAfter = ''] = template.split(QUANTUM_AMOUNT_MARKER)
  const after = rawAfter.replace(/^\s*QS\b/, '')

  return (
    <span className="quantum-shard-sentence">
      {before}
      <QuantumShardAmount locale={locale} value={value} />
      {after}
    </span>
  )
}

function nextMegaPreview(upgrades: FrontendGameplayPreviews['quantum']['upgrades']) {
  for (const id of ['MatrioshkaBrains', 'BirchPlanets', 'GalacticBrains'] as const) {
    const preview = upgrades.find((item) => item.upgradeId === id)
    if (preview && preview.code !== 'already-maxed') return preview
  }
  return null
}

function sectionMessage(
  sectionId: FrontendGameplayPreviews['quantum']['sections'][number]['sectionId'],
): MessageDescriptor {
  switch (sectionId) {
    case 'core':
      return messages.coreSection
    case 'skill-paths':
      return messages.skillPathsSection
    case 'boosters':
      return messages.boostersSection
    case 'cosmic-structures':
      return messages.cosmicStructuresSection
    case 'avocato':
      return messages.avocatoSection
  }
}

function revealRequirementMessage(
  intl: IntlShape,
  locale: EnabledLocale,
  requirement: FrontendGameplayPreviews['quantum']['sections'][number]['revealRequirement'],
): string {
  if (requirement === null) return ''
  if (requirement.kind === 'points-earned') {
    return intl.formatMessage(messages.revealPoints, {
      value: formatGameNumber(locale, requirement.value, WHOLE_CURRENCY_FORMAT),
    })
  }
  return intl.formatMessage(messages.revealUpgrade, {
    name: intl.formatMessage(upgradeMessage(requirement.upgradeId, 'Title')),
  })
}

function upgradeMessage(id: QuantumUpgradeId, suffix: 'Title' | 'Description'): MessageDescriptor {
  return upgradeMessages[`${id}${suffix}` as keyof typeof upgradeMessages]
}

function upgradeLevel(locale: EnabledLocale, id: QuantumUpgradeId, resources: FrontendCanonicalResources['quantum'], progression: Pick<FrontendCanonicalProgression, 'quantum' | 'avocado' | 'discovery' | 'realityTranscendence' | 'challenges'>): string | null {
  let value: bigint | null = null
  if (id === 'Secrets') value = resources.permanentSecrets / QUANTUM_CONSTANTS.secretsPerPurchase
  else if (id === 'Division') value = progression.quantum.divisionsPurchased
  else if (id === 'InfluenceSpeed') value = resources.influenceSpeedBonus / QUANTUM_CONSTANTS.influenceSpeedPerPurchase
  else if (id === 'TimeBonus') value = BigInt(resources.timeBonusLevel)
  else if (id === 'CashBonus') value = resources.cashBonusLevels
  else if (id === 'ScienceBonus') value = resources.scienceBonusLevels
  return value === null
    ? null
    : formatGameNumber(locale, value, WHOLE_CURRENCY_FORMAT)
}
