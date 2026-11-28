import { useIntl } from 'react-intl'
import type { KeyboardEvent } from 'react'
import type { RealityTranscendenceState } from '../../../game-state/types'
import {
  permanentGameSpeed, REALITY_CHANNELS, REALITY_TRANSCENDENCE_TUNING,
  realityChannelMultiplier, realityRequirement, realityReward, realitySkillPoints, realitySpeed,
  type RealityChannel, type realitySpeedSources,
} from '../../../simulation/realityTranscendence'
import { InlineImageSymbol, Progress } from '../../components'
import { formatGameCountdown, formatGameNumber, formatWholeGameNumber } from '../../i18n/formatters'
import type { EnabledLocale } from '../../i18n/localeRegistry'
import influenceIcon from '../../assets/symbol-influence.png'
import matterIcon from '../../assets/symbol-strange-matter.png'
import skillIcon from '../../assets/nav-skills.png'
import { swarmMessages } from '../skills/swarmMessages'
import { discoveryMessages as d } from './messages'
import { realityTranscendenceMessages as m } from './realityMessages'
import '../offline-time/offlineTime.css'
import './discovery.css'

const icons = { harvest: influenceIcon, collapse: matterIcon, comprehend: skillIcon }
const resources = { harvest: m.influence, collapse: m.matter, comprehend: m.points }

export function RealityTranscendencePanel({ state, sources, influence, strangeMatter, designation, gameSpeed, locale, onSelect }: {
  readonly state: RealityTranscendenceState
  readonly sources: ReturnType<typeof realitySpeedSources>
  readonly influence: number
  readonly strangeMatter: number
  readonly designation: bigint
  readonly gameSpeed: number
  readonly locale: EnabledLocale
  readonly onSelect: (channel: RealityChannel) => void
}) {
  const intl = useIntl()
  const format = intl.formatMessage
  const number = (value: number) => formatGameNumber(locale, value)
  const whole = (value: bigint) => formatWholeGameNumber(locale, value)
  const duration = (value: number) => Number.isFinite(value) ? formatGameCountdown(locale, value) : '∞'
  const permanent = permanentGameSpeed({ realityTranscendence: state })
  const speed = realitySpeed(sources)
  const priorityMode = state.tier === 3
  const multiple = state.tier === 2
  const isSelected = (channel: RealityChannel) => priorityMode ? state.priority === channel : state.active.includes(channel)
  const focusLabel = format(priorityMode ? m.priority : m.focus)
  const handleKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const direction = event.currentTarget.closest('[dir]')?.getAttribute('dir') === 'rtl' ? -1 : 1
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2
      : event.key === 'ArrowRight' ? (index + 3 + direction) % 3
      : event.key === 'ArrowLeft' ? (index + 3 - direction) % 3 : null
    if (next === null) return
    event.preventDefault()
    event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
    if (!multiple) onSelect(REALITY_CHANNELS[next])
  }
  const bars = REALITY_CHANNELS.map(channel => {
    const bar = state.bars[channel]
    const maximum = realityRequirement(channel, bar.completions)
    const multiplier = realityChannelMultiplier(state, channel)
    const fullSpeed = (multiplier || 1) * speed * gameSpeed
    const remaining = duration((maximum - bar.progress) / fullSpeed)
    const total = channel === 'harvest' ? number(influence) : channel === 'collapse' ? number(strangeMatter) : whole(realitySkillPoints(state))
    return { channel, bar, maximum, active: multiplier > 0, fullSpeed, remaining, total,
      reward: number(realityReward(channel, bar.completions)) }
  })
  return <section className="discovery-card reality-transcendence-card" aria-label={format(m.name)}>
    <header className="discovery-heading reality-transcendence-heading">
      <h2 className="discovery-title">{format(m.name)}</h2>
      <span aria-label={`${format(m.gameSpeed)} ×${number(permanent)}, ${format(m.designation)} ${whole(designation)}`}>×{number(permanent)} · #{whole(designation)}</span>
    </header>
    <div className="offline-time-auto-resume__options reality-transcendence-focus" role={multiple ? 'group' : 'radiogroup'} aria-label={focusLabel}>
      {REALITY_CHANNELS.map((channel, index) => <button key={channel} type="button" role={multiple ? undefined : 'radio'}
        className="offline-time-auto-resume__option" data-selected={isSelected(channel)}
        aria-checked={multiple ? undefined : isSelected(channel)} aria-pressed={multiple ? isSelected(channel) : undefined}
        tabIndex={multiple || isSelected(channel) ? 0 : -1}
        onKeyDown={event => handleKey(event, index)} onClick={() => onSelect(channel)}>
        {format(m[channel])}{priorityMode && isSelected(channel) && <span> ×{REALITY_TRANSCENDENCE_TUNING.priorityMultiplier}</span>}
      </button>)}
    </div>
    <details>
      <summary className="discovery-toggle" aria-label={format(m.details)}>
        {bars.map(({ channel, bar, maximum, active, remaining, total, reward }) => {
          const timer = active ? remaining : format(m.paused)
          const value = channel === 'comprehend' ? format(m.pointsShort, { value: total }) : `${total} / +${reward}`
          return <span key={channel} className={`discovery-row${active ? '' : ' reality-bar--paused'}`}>
            <span className="discovery-track">
              <span className="discovery-bar">
                <Progress className="discovery-progress" label={format(m[channel])} valueText={timer}
                  value={Number.isFinite(maximum) ? bar.progress / maximum : 0} maximum={1} />
                <strong className="discovery-boost" aria-label={`${format(resources[channel])} ${value}`}>{value}</strong>
              </span>
              <span className="discovery-bar-icon"><InlineImageSymbol src={icons[channel]} tint /></span>
            </span>
          </span>
        })}
      </summary>
      <div className="discovery-details">
        <dl>
          <div><dt>{format(m.designation)}</dt><dd>#{whole(designation)}</dd></div>
          <div><dt>{format(m.gameSpeed)}</dt><dd>×{number(permanent)}</dd></div>
          <div className="discovery-speed-total"><dt>{format(m.speed)}</dt><dd>×{number(speed)}</dd></div>
          <div><dt>{format(d.baseSpeed)}</dt><dd>×1</dd></div>
          {([[m.upgrades, sources.purchased], [m.quantum, sources.quantum], [m.secrets, sources.secrets],
            [swarmMessages.selfReplicatingWorkersName, sources.workers]] as const).map(([message, bonus]) =>
            <div key={message.id}><dt>{format(message)}</dt><dd>+{number(bonus * 100)}%</dd></div>)}
        </dl>
        {bars.map(({ channel, bar, maximum, active, fullSpeed, remaining, total, reward }) => <section className="discovery-tier-details reality-transcendence-tier" key={channel}>
          <h2><InlineImageSymbol src={icons[channel]} tint />{format(m[channel])}</h2>
          <dl>
            <div><dt>{format(d.completed)}</dt><dd>{whole(bar.completions)}</dd></div>
            <div><dt>{format(d.cycleDuration)}</dt><dd>{duration(maximum / fullSpeed)}</dd></div>
            <div><dt>{format(d.nextCompletion)}</dt><dd>{active ? remaining : format(m.paused)}</dd></div>
            <div><dt>{format(resources[channel])}</dt><dd>{total}</dd></div>
            <div><dt>{format(m.nextReward)}</dt><dd>+{reward}</dd></div>
          </dl>
        </section>)}
      </div>
    </details>
  </section>
}
