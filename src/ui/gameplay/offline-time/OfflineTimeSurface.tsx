import { type CSSProperties, useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import type { FrontendCanonicalResources, FrontendGameplayPreviews } from '../../../application/frontendSnapshot'
import type { CanonicalPlayerCommand } from '../../../application/canonicalPlayerCommands'
import type { UiRuntimePlayerCommandResult } from '../../runtime'
import { DEFAULT_OFFLINE_BOOST } from '../../../simulation/offlineBoost'
import offlineTimeIcon from '../../assets/nav-offline-time.png'
import { Button } from '../../components'
import { formatGameCountdown, formatGameDuration } from '../../i18n/formatters'
import type { EnabledLocale } from '../../i18n/localeRegistry'
import { offlineTimeMessages as messages } from './messages'
import './offlineTime.css'

type OfflineTimeCommand = Extract<CanonicalPlayerCommand, { readonly kind: 'time.upgrade-stored-capacity' | 'time.set-offline-boost-multiplier' | 'time.set-offline-auto-resume' }>
export interface OfflineTimeCommandAvailability { readonly upgradeStoredCapacity: boolean; readonly setOfflineBoost: boolean; readonly setAutoResume: boolean }
export interface OfflineTimeSurfaceProps {
  readonly locale: EnabledLocale
  readonly resources: FrontendCanonicalResources['time']
  readonly previews: FrontendGameplayPreviews['time']
  readonly onOpenPresentDay?: () => void
  readonly storedTimeCheater: boolean
  readonly commandAvailability: OfflineTimeCommandAvailability
  readonly dispatchPlayer: (command: OfflineTimeCommand) => Promise<UiRuntimePlayerCommandResult>
}

export function OfflineTimeSurface({ locale, resources, previews, onOpenPresentDay, storedTimeCheater, commandAvailability, dispatchPlayer }: OfflineTimeSurfaceProps) {
  const intl = useIntl()
  const boost = resources.offlineBoost ?? DEFAULT_OFFLINE_BOOST
  const bank = resources.storedTimeAvailableSeconds
  const capacity = resources.storedTimeCapacitySeconds
  const fill = capacity > 0 ? Math.max(0, Math.min(1, bank / capacity)) : 0
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const [ratePending, setRatePending] = useState(false)
  const rateRequest = useRef(0)
  const disabled = pending || bank <= 0 || storedTimeCheater || !commandAvailability.setOfflineBoost
  const act = async (command: OfflineTimeCommand) => {
    if (pending) return
    setPending(true); setFailed(false)
    try { const result = await dispatchPlayer(command); setFailed(result.status !== 'accepted') }
    catch { setFailed(true) }
    finally { setPending(false) }
  }
  const select = async (multiplier: number) => {
    const request = ++rateRequest.current
    setRatePending(true); setFailed(false)
    try {
      const result = await dispatchPlayer({ kind: 'time.set-offline-boost-multiplier', multiplier })
      if (request === rateRequest.current) setFailed(result.status !== 'accepted')
    } catch { if (request === rateRequest.current) setFailed(true) }
    finally { if (request === rateRequest.current) setRatePending(false) }
  }
  const speed = boost.multiplier
  const maximum = resources.maximumOfflineBoostMultiplier
  const drain = Math.max(0, speed - 1)
  const position = drain / (maximum - 1)
  const duration = drain > 0
    ? formatGameCountdown(locale, bank / drain)
    : intl.formatMessage(onOpenPresentDay ? messages.unavailable : bank > 0 ? messages.boostPaused : messages.empty)
  const maxed = previews.storedCapacity.code === 'maximum-reached'

  return <div className="offline-time-surface">
    <header className="offline-time-surface__header">
      <h1><img src={offlineTimeIcon} alt="" />{intl.formatMessage(messages.region)}</h1>
      {onOpenPresentDay && <button type="button" onClick={onOpenPresentDay}>
        {intl.formatMessage(messages.presentDayActive)}
      </button>}
    </header>
    <div className="offline-time-surface__scroll-region">
      {storedTimeCheater && <p className="offline-time-surface__warning">{intl.formatMessage(messages.disabled)}</p>}
      <article className="offline-time-card">
        <div className="offline-time-card__heading">
          <h2 id="offline-speed-label">{intl.formatMessage(messages.boostSpeed)}</h2>
          <output htmlFor="offline-boost-speed">{speed}×</output>
        </div>
        <div className="offline-time-boost-control">
          <input id="offline-boost-speed" type="range" min={1} max={maximum} step={1}
            value={speed} disabled={disabled} aria-labelledby="offline-speed-label" aria-valuetext={speed + '×'}
            style={{ '--position': `calc(${position * 100}% + ${0.5 - position} * var(--grip))` } as CSSProperties}
            onChange={event => void select(event.currentTarget.valueAsNumber)} />
          <div className="offline-time-endpoints" aria-hidden="true"><span>1×</span><span>{maximum}×</span></div>
        </div>
        <div className="offline-time-speeds" role="group" aria-labelledby="offline-speed-label">
          {[1, 5, 10, 20, maximum].map(value => <button type="button" key={value}
            className="offline-time-auto-resume__option" aria-pressed={value === speed}
            disabled={disabled} onClick={() => void select(value)}>{value}×</button>)}
        </div>
        <dl className="offline-time-boost-facts">
          <div><dt>{intl.formatMessage(messages.boostDrainLabel)}</dt><dd>{intl.formatMessage(messages.boostDrain, { seconds: drain })}</dd></div>
          <div><dt>{intl.formatMessage(messages.boostDurationLabel)}</dt><dd>{duration}</dd></div>
        </dl>
      </article>
      <article className="offline-time-card">
        <div className="offline-time-card__heading">
          <h2>{intl.formatMessage(messages.boostStored)}</h2>
          <strong>{formatGameDuration(locale, bank)} <span>/ {formatGameDuration(locale, capacity)}</span></strong>
        </div>
        <div className="offline-time-storage-progress" role="progressbar" aria-label={intl.formatMessage(messages.storageProgress)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fill * 100)}>
          <span aria-hidden="true" style={{ transform: `scaleX(${fill})` }} />
        </div>
        <div className="offline-time-capacity-upgrade">
          {maxed ? <p>{intl.formatMessage(messages.maximumStorage)}</p>
            : <dl className="offline-time-capacity-facts">
                <div><dt>{intl.formatMessage(messages.capacityCost)}</dt><dd>{formatGameDuration(locale, capacity)}</dd></div>
                <div><dt>{intl.formatMessage(messages.capacityResult)}</dt><dd>{formatGameDuration(locale, previews.storedCapacity.nextCapacitySeconds)}</dd></div>
              </dl>}
          <Button variant="primary" disabled={pending || ratePending || speed > 1 || !previews.storedCapacity.eligible || storedTimeCheater || !commandAvailability.upgradeStoredCapacity}
            onClick={() => void act({ kind: 'time.upgrade-stored-capacity' })}>{intl.formatMessage(maxed ? messages.capacityMaxed : messages.doubleStorage)}</Button>
        </div>
      </article>
      <article className="offline-time-card">
        <h2 id="offline-auto-resume-label">{intl.formatMessage(messages.autoResume)}</h2>
        <div className="offline-time-auto-resume__options" role="group" aria-labelledby="offline-auto-resume-label">
          {(['off', 'last', 'max'] as const).map(mode => <button type="button" className="offline-time-auto-resume__option" key={mode}
            aria-pressed={(resources.offlineBoostAutoResume ?? 'off') === mode}
            disabled={pending || !commandAvailability.setAutoResume}
            onClick={() => void act({ kind: 'time.set-offline-auto-resume', mode })}>
            {intl.formatMessage(mode === 'off' ? messages.autoResumeOff : mode === 'last' ? messages.autoResumeLast : messages.autoResumeMax)}
          </button>)}
        </div>
      </article>
      {failed && <p className="offline-time-feedback offline-time-feedback--failure" role="alert">{intl.formatMessage(messages.actionFailed)}</p>}
    </div>
  </div>
}
