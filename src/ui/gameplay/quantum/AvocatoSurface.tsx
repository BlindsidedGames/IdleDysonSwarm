import { discoveryGrowingBonus } from '../../../simulation/discovery'
import { discoveryMessages } from '../discovery/messages'
import { DiscoveryPurchases } from '../discovery/DiscoveryPurchases'
import { EMPTY_DISCOVERY, discoveryPurchaseCost } from '../../../simulation/discovery'
import { RealityTranscendencePurchases } from '../discovery/RealityTranscendencePurchases'
import type { RealityTranscendenceState, DiscoveryState } from '../../../game-state/types'
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { defineMessages, useIntl, type MessageDescriptor } from 'react-intl'
import type {
  FrontendCanonicalResources,
  FrontendGameplayDerivedFacts,
  FrontendGameplayPreviews,
} from '../../../application/frontendSnapshot'
import type { CanonicalPlayerCommand } from '../../../application/canonicalPlayerCommands'
import type { AvocadoFeedSource } from '../../../simulation/avocadoDomain'
import avocatoIcon from '../../assets/nav-avocato.png'
import { navigationAssets } from '../shell/navigationAssets'
import { Button, InlineImageSymbol } from '../../components'
import { formatGameNumber, formatWholeGameNumber } from '../../i18n/formatters'
import type { EnabledLocale } from '../../i18n/localeRegistry'
import type { UiRuntimePlayerCommandResult } from '../../runtime'
import { avocatoMessages as messages } from './messages'
import { realityPurchaseCost } from '../../../simulation/realityTranscendence'
import { realityTranscendenceMessages } from '../discovery/realityMessages'
import { discoveryIcons } from '../discovery/icons'
import '../offline-time/offlineTime.css'
import './quantum.css'

const shopMessages = defineMessages({
  transcend: { id: 'avocato.shop.transcend', defaultMessage: 'Transcend' },
  systems: { id: 'avocato.shop.systems', defaultMessage: 'Systems' },
  feed: { id: 'avocato.shop.feed', defaultMessage: 'Feed' },
  back: { id: 'avocato.shop.back', defaultMessage: 'Back to Systems' },
  unlocked: { id: 'avocato.shop.unlocked', defaultMessage: 'Unlocked' },
  cost: { id: 'avocato.shop.cost', defaultMessage: '{value} TP' },
  spend: { id: 'avocato.shop.spend', defaultMessage: 'Spend TP on a system' },
  feedLocked: { id: 'avocato.shop.feedLocked', defaultMessage: 'Unlock Avocato in Quantum to start feeding.' },
})
const tabs = ['transcend', 'systems', 'feed'] as const
type ShopTab = typeof tabs[number]
type SystemId = 'discovery' | 'reality'

type AvocatoCommand = Extract<CanonicalPlayerCommand, { readonly kind: 'avocado.feed' | 'avocado.request-overflow-reset' | 'discovery.purchase' | 'reality-transcendence.purchase' }>

export interface AvocatoCommandAvailability {
  readonly feed: boolean
  readonly overflowReset: boolean
}

export interface AvocatoSurfaceProps {
  readonly realityTranscendence?: RealityTranscendenceState
  readonly realityPurchaseAvailable?: boolean
  readonly discovery?: DiscoveryState
  readonly discoveryAvailable?: boolean
  readonly onDiscoveryUnlocked?: () => void
  readonly locale: EnabledLocale
  /** The Quantum upgrade opens the feed economy. */
  readonly unlocked: boolean
  readonly resources: FrontendCanonicalResources['avocado']
  readonly spendable: {
    readonly infinityPoints: bigint
    readonly influence: number
    readonly strangeMatter: number
  }
  readonly derived: FrontendGameplayDerivedFacts['avocado']
  readonly previews: FrontendGameplayPreviews['avocado']
  readonly commandAvailability: AvocatoCommandAvailability
  readonly dispatchPlayer: (command: AvocatoCommand) => Promise<UiRuntimePlayerCommandResult>
}

const FEED_META: Readonly<Record<AvocadoFeedSource, { readonly title: MessageDescriptor; readonly resource: MessageDescriptor }>> = {
  'infinity-points': { title: messages.infinityMultiplier, resource: messages.resourceInfinityPoints },
  influence: { title: messages.influenceMultiplier, resource: messages.resourceInfluence },
  'strange-matter': { title: messages.strangeMatterMultiplier, resource: messages.resourceStrangeMatter },
}

export function AvocatoSurface({ locale, unlocked, resources, spendable, derived, previews, commandAvailability, dispatchPlayer, discovery = EMPTY_DISCOVERY, discoveryAvailable = false, onDiscoveryUnlocked, realityTranscendence, realityPurchaseAvailable = false }: AvocatoSurfaceProps) {
  const intl = useIntl()
  const format = intl.formatMessage
  const id = useId()
  const [tab, setTab] = useState<ShopTab>('transcend')
  const [system, setSystem] = useState<SystemId>('discovery')
  const [showSystem, setShowSystem] = useState(false)
  const backButton = useRef<HTMLButtonElement>(null)
  const systemList = useRef<HTMLUListElement>(null)
  const focusSystem = useRef<'detail' | 'list' | 'overview' | null>(null)
  useLayoutEffect(() => {
    const destination = focusSystem.current
    if ((destination === 'detail' || destination === 'overview') && backButton.current?.offsetHeight) {
      backButton.current.focus()
    } else if (destination === 'list' || destination === 'overview') {
      systemList.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')?.focus()
    }
    focusSystem.current = null
  }, [showSystem, system, tab])

  const systems = [
    { id: 'discovery', name: discoveryMessages.name, icon: discoveryIcons.discovery,
      cost: discoveryPurchaseCost(discovery, 'unlock'), warning: discoveryMessages.replacementWarning },
    { id: 'reality', name: realityTranscendenceMessages.name, icon: navigationAssets.reality,
      cost: realityPurchaseCost(realityTranscendence, 'unlock'), warning: realityTranscendenceMessages.warning },
  ] as const
  const selectedSystem = systems.find(item => item.id === system)!
  const unlockChoices = systems.filter(item => item.cost !== null && resources.overflowPoints >= item.cost)
  const selectTab = (item: ShopTab) => {
    setTab(item)
    setShowSystem(false)
  }
  const openSystem = (item: SystemId, fromOverview = false) => {
    focusSystem.current = fromOverview ? 'overview' : 'detail'
    setSystem(item)
    setShowSystem(true)
    if (fromOverview) setTab('systems')
  }
  const handleTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const direction = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
      : event.key === 'ArrowRight' ? (index + tabs.length + direction) % tabs.length
      : event.key === 'ArrowLeft' ? (index + tabs.length - direction) % tabs.length : null
    if (next === null) return
    event.preventDefault()
    selectTab(tabs[next])
    event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
  }
  const systemLabel = (item: typeof systems[number]) => <>
    <span><InlineImageSymbol src={item.icon} tint />{format(item.name)}</span>
    <span>{item.cost === null ? format(shopMessages.unlocked)
      : format(shopMessages.cost, { value: formatWholeGameNumber(locale, item.cost) })}</span>
  </>
  return (
    <div className="avocato-surface">
      <header className="avocato-surface__hero avocato-shop-heading">
        <InlineImageSymbol className="avocato-surface__portrait" src={avocatoIcon}
          label={format(messages.iconAlt)} tint maskMode="luminance" />
        <div className="avocato-surface__title" aria-hidden="true">{format(messages.region)}</div>
        <span className="avocato-overflow-card__balance" aria-label={format(messages.overflowPoints, {
          value: formatWholeGameNumber(locale, resources.overflowPoints),
        })}>
          <InlineImageSymbol src={navigationAssets.transcendence} tint />
          {formatWholeGameNumber(locale, resources.overflowPoints)}
        </span>
      </header>
      <div className="avocato-surface__content">
        <div className="offline-time-auto-resume__options avocato-shop-tabs" role="tablist" aria-label={format(messages.region)}>
          {tabs.map((item, index) => <button key={item} type="button" role="tab" id={`${id}-${item}`}
            className="offline-time-auto-resume__option" aria-selected={tab === item}
            aria-controls={`${id}-${item}-panel`} tabIndex={tab === item ? 0 : -1}
            onKeyDown={event => handleTabKey(event, index)} onClick={() => selectTab(item)}>
            {format(shopMessages[item])}
          </button>)}
        </div>
        <div role="tabpanel" className="avocato-shop-panel" id={`${id}-transcend-panel`} aria-labelledby={`${id}-transcend`} hidden={tab !== 'transcend'}>
          <OverflowCard locale={locale} resources={resources} preview={previews.overflow}
            routeAvailable={commandAvailability.overflowReset} dispatchPlayer={dispatchPlayer} />
          {unlockChoices.length > 0 && <section className="avocato-system-choices">
            <h2>{format(shopMessages.spend)}</h2>
            <div className="avocato-system-choices__rows">
              {unlockChoices.map(item => <button className="avocato-system-row" key={item.id} type="button"
                onClick={() => openSystem(item.id, true)}>{systemLabel(item)}</button>)}
            </div>
          </section>}
        </div>
        <div role="tabpanel" className="avocato-shop-panel" id={`${id}-systems-panel`} aria-labelledby={`${id}-systems`} hidden={tab !== 'systems'}>
          <div className="avocato-systems" data-detail={showSystem}>
            <ul ref={systemList} className="avocato-systems__list">
              {systems.map(item => <li key={item.id}><button type="button" className="avocato-system-row"
                aria-current={system === item.id ? 'true' : undefined} onClick={() => openSystem(item.id)}>
                {systemLabel(item)}
              </button></li>)}
            </ul>
            <section className="avocato-systems__detail" aria-label={format(selectedSystem.name)}>
              <button ref={backButton} className="avocato-systems__back" type="button" onClick={() => {
                focusSystem.current = 'list'
                setShowSystem(false)
              }}>{format(shopMessages.back)}</button>
              {selectedSystem.cost !== null && <p>{format(selectedSystem.warning)}</p>}
              {system === 'discovery'
                ? <DiscoveryPurchases state={discovery} balance={resources.overflowPoints} available={discoveryAvailable} locale={locale}
                    purchase={async purchase => {
                      const result = await dispatchPlayer({ kind: 'discovery.purchase', purchase })
                      if (result.status === 'accepted' && purchase === 'unlock') onDiscoveryUnlocked?.()
                      return result.status === 'accepted'
                    }} />
                : <RealityTranscendencePurchases state={realityTranscendence} balance={resources.overflowPoints}
                    available={realityPurchaseAvailable} locale={locale} purchase={async purchase => {
                      const result = await dispatchPlayer({ kind: 'reality-transcendence.purchase', purchase })
                      if (result.status === 'accepted' && purchase === 'unlock') onDiscoveryUnlocked?.()
                      return result.status === 'accepted'
                    }} />}
            </section>
          </div>
        </div>
        <div role="tabpanel" className="avocato-shop-panel" id={`${id}-feed-panel`} aria-labelledby={`${id}-feed`} hidden={tab !== 'feed'}>
          {unlocked ? (
            <div className="avocato-surface__feeding">
              <dl className="avocato-total">
                <div>
                  <dt>{intl.formatMessage(discovery.unlocked ? discoveryMessages.avocatoProduction : messages.totalBoost)}</dt>
                  <dd>{intl.formatMessage(messages.multiplier, { value: formatGameNumber(locale, derived.total) })}</dd>
                </div>
                {discovery.unlocked && <div>
                  <dt>{intl.formatMessage(discoveryMessages.speedSources)}</dt>
                  <dd>+{formatGameNumber(locale, discoveryGrowingBonus(derived.total - 1) * 100)}%</dd>
                </div>}
              </dl>

              <div className="avocato-feed-grid">
                {previews.feeds.map((preview) => (
                  <AvocatoFeedCard
                    key={preview.source}
                    locale={locale}
                    preview={preview}
                    invested={investedValue(resources, preview.source)}
                    multiplier={multiplierValue(derived, preview.source)}
                    resourceAvailable={spendableValue(spendable, preview.source)}
                    routeAvailable={commandAvailability.feed}
                    dispatchPlayer={dispatchPlayer}
                  />
                ))}

              </div>
            </div>
          ) : <p>{format(shopMessages.feedLocked)}</p>}
        </div>
      </div>
    </div>
  )
}

function OverflowCard({ locale, resources, preview, routeAvailable, dispatchPlayer }: {
  readonly locale: EnabledLocale
  readonly resources: AvocatoSurfaceProps['resources']
  readonly preview: AvocatoSurfaceProps['previews']['overflow']
  readonly routeAvailable: boolean
  readonly dispatchPlayer: AvocatoSurfaceProps['dispatchPlayer']
}) {
  const intl = useIntl()
  const pendingRef = useRef(false)
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const disabled = pending || !preview.eligible || !routeAvailable
  const reset = async () => {
    if (disabled || pendingRef.current) return
    pendingRef.current = true
    setPending(true)
    setFailed(false)
    try {
      const result = await dispatchPlayer({ kind: 'avocado.request-overflow-reset' })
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
    <article className="quantum-leap-card avocato-overflow-card">
      <div>
        <p>{intl.formatMessage(preview.eligible ? messages.overflowReached : messages.overflowThreshold,
          { value: formatGameNumber(locale, preview.threshold) })}</p>
        {confirming && <p>{intl.formatMessage(messages.overflowDescription)}</p>}

        {resources.overflowMultiplier > 0 && <p>{intl.formatMessage(messages.legacyOverflow,
          { value: formatGameNumber(locale, 1 + resources.overflowMultiplier) })}</p>}
      </div>
      {confirming ? (
        <div className="quantum-leap-card__confirm">
          <Button variant="primary" state={pending ? 'pending' : failed ? 'failure' : 'idle'}
            disabled={disabled} onClick={() => void reset()}>{intl.formatMessage(messages.overflowConfirm)}</Button>
          <Button disabled={pending} onClick={() => setConfirming(false)}>{intl.formatMessage(messages.overflowCancel)}</Button>
        </div>
      ) : (
        <Button variant="primary" disabled={disabled} aria-label={intl.formatMessage(messages.overflowReset)} onClick={() => setConfirming(true)}>
          {intl.formatMessage(messages.overflowResetReward, { reward: <span className="avocato-overflow-card__reward"><InlineImageSymbol src={navigationAssets.transcendence} tint />{formatWholeGameNumber(locale, 1n)}</span> })}
        </Button>
      )}
      {failed && <p className="quantum-leap-card__feedback" role="alert">{intl.formatMessage(messages.overflowFailed)}</p>}
    </article>
  )
}

interface FeedCardProps {
  readonly locale: EnabledLocale
  readonly preview: FrontendGameplayPreviews['avocado']['feeds'][number]
  readonly invested: number
  readonly multiplier: number
  readonly resourceAvailable: number | bigint
  readonly routeAvailable: boolean
  readonly dispatchPlayer: AvocatoSurfaceProps['dispatchPlayer']
}

function AvocatoFeedCard({ locale, preview, invested, multiplier, resourceAvailable, routeAvailable, dispatchPlayer }: FeedCardProps) {
  const intl = useIntl()
  const pendingRef = useRef(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const meta = FEED_META[preview.source]
  const disabled = pending || !preview.eligible || !routeAvailable

  const feed = async () => {
    if (disabled || pendingRef.current) return
    pendingRef.current = true
    setPending(true)
    setFailed(false)
    try {
      const result = await dispatchPlayer({ kind: 'avocado.feed', source: preview.source })
      setFailed(result.status !== 'accepted')
    } catch {
      setFailed(true)
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  return (
    <article className="avocato-feed-card">
      <div>
        <h2>{intl.formatMessage(meta.title)}</h2>
        <strong>{intl.formatMessage(messages.multiplier, { value: formatGameNumber(locale, multiplier) })}</strong>
        <p>{intl.formatMessage(messages.invested, { value: formatGameNumber(locale, invested) })}</p>
        <p>{intl.formatMessage(messages.available, { value: formatGameNumber(locale, resourceAvailable) })}</p>
      </div>
      <Button
        variant="primary"
        state={pending ? 'pending' : failed ? 'failure' : 'idle'}
        disabled={disabled}
        aria-label={intl.formatMessage(messages.feedAccessible, { resource: intl.formatMessage(meta.resource) })}
        onClick={() => void feed()}
      >
        {intl.formatMessage(messages.feed, { value: formatGameNumber(locale, preview.amount) })}
      </Button>
      {failed && <p className="avocato-feed-card__feedback" role="alert">{intl.formatMessage(messages.failed)}</p>}
    </article>
  )
}

function spendableValue(spendable: AvocatoSurfaceProps['spendable'], source: AvocadoFeedSource): number | bigint {
  if (source === 'infinity-points') return spendable.infinityPoints
  if (source === 'influence') return spendable.influence
  return spendable.strangeMatter
}

function investedValue(resources: FrontendCanonicalResources['avocado'], source: AvocadoFeedSource): number {
  if (source === 'infinity-points') return resources.infinityPoints
  if (source === 'influence') return resources.influence
  return resources.strangeMatter
}

function multiplierValue(derived: FrontendGameplayDerivedFacts['avocado'], source: AvocadoFeedSource): number {
  if (source === 'infinity-points') return derived.infinityPoints
  if (source === 'influence') return derived.influence
  return derived.strangeMatter
}
