import { useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import type { RealityTranscendenceState } from '../../../game-state/types'
import { permanentGameSpeed, REALITY_TRANSCENDENCE_TUNING as T, realityPurchaseCost, type RealityPurchase } from '../../../simulation/realityTranscendence'
import { Button, InlineImageSymbol } from '../../components'
import { formatGameNumber, formatWholeGameNumber } from '../../i18n/formatters'
import type { EnabledLocale } from '../../i18n/localeRegistry'
import { navigationAssets } from '../shell/navigationAssets'
import { SkillDetailsDialog } from '../skills/SkillDetailsDialog'
import { discoveryMessages as d } from './messages'
import { realityTranscendenceMessages as m } from './realityMessages'
import './discovery.css'

export function RealityTranscendencePurchases({ state, balance, available, purchase, locale }: {
  readonly state?: RealityTranscendenceState
  readonly balance: bigint
  readonly available: boolean
  readonly purchase: (kind: RealityPurchase) => Promise<boolean>
  readonly locale: EnabledLocale
}) {
  const { formatMessage: format } = useIntl()
  const number = (value: number) => formatGameNumber(locale, value)
  const whole = (value: bigint) => formatWholeGameNumber(locale, value)
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const busy = useRef(false)
  const buy = async (kind: RealityPurchase) => {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setFailed(false)
    try {
      if (await purchase(kind)) setConfirming(false)
      else setFailed(true)
    } catch {
      setFailed(true)
    } finally {
      busy.current = false
      setPending(false)
    }
  }
  const max = permanentGameSpeed({ realityTranscendence: { timeDilation: T.dilationCap } })
  const benefits = format(m.benefits, { speed: number(T.baseGameSpeed), points: whole(T.baseSkillPoints) })
  const definitions = {
    unlock: { title: m.unlock, effect: benefits },
    parallel: { title: m.parallel, effect: format(m.parallelEffect) },
    resonance: { title: m.resonance, effect: format(m.resonanceEffect) },
    speed: { title: m.speed, effect: format(m.speedEffect, { value: number(T.speedPerLevel * 100) }), owned: state?.speedUpgrades },
    dilation: { title: m.dilation, effect: format(m.dilationEffect, { step: number(T.speedPerLevel), max: number(max) }), owned: state?.timeDilation },
  }
  const nextTier = !state ? 'unlock' : state.tier === 1 ? 'parallel' : state.tier === 2 ? 'resonance' : null
  const card = (kind: RealityPurchase) => {
    const cost = realityPurchaseCost(state, kind)
    const definition = definitions[kind]
    return <article key={kind} className="quantum-leap-card discovery-purchase">
      <h2>{kind === nextTier && <InlineImageSymbol src={navigationAssets.reality} tint />}{format(definition.title)}</h2>
      {'owned' in definition && definition.owned !== undefined && <span>{format(d.owned, { value: whole(definition.owned) })}</span>}
      <p>{definition.effect}</p>
      <Button disabled={pending || !available || cost === null || balance < cost}
        onClick={() => kind === 'unlock' ? setConfirming(true) : void buy(kind)}>
        {cost === null ? format(m.maximum) : format(d.buy, { cost: whole(cost) })}
      </Button>
    </article>
  }
  return <>
    <div className="avocato-feed-grid">
      {nextTier && card(nextTier)}
      {state && [card('speed'), card('dilation')]}
    </div>
    {failed && !confirming && <p role="alert">{format(d.purchaseFailed)}</p>}
    {confirming && <SkillDetailsDialog className="discovery-confirmation" title={format(m.unlock)}
      closeLabel={format(d.cancel)} palette="normal" onClose={() => { if (!pending) setConfirming(false) }}>
      <p>{format(m.warning)}</p>
      <p>{benefits}</p>
      {failed && <p role="alert">{format(d.purchaseFailed)}</p>}
      <div className="discovery-purchase-actions">
        <Button disabled={pending} onClick={() => setConfirming(false)}>{format(d.cancel)}</Button>
        <Button disabled={pending || !available || balance < T.unlock || !!state} onClick={() => void buy('unlock')}>
          {format(d.buy, { cost: whole(T.unlock) })}
        </Button>
      </div>
    </SkillDetailsDialog>}
  </>
}
