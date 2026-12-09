import { useEffect, useState, type CSSProperties } from 'react'
import { HEAT_LABELS, HEAT_TEMPS, type EquipmentId } from '../data/equipment'
import { conditionEquipment } from '../game/logic'
import type { ActiveReaction, Conditions, GameState } from '../game/types'
import {
  CatalystIcon,
  FireIcon,
  GaugeIcon,
  SnowIcon,
  TimerIcon,
  UvIcon,
} from './Icons'

export function useNow(interval = 250): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(timer)
  }, [interval])
  return now
}

interface ReactionTimerProps {
  reaction: ActiveReaction
  title: string
  subtitle?: string
  accent: string
  compact?: boolean
}

export function ReactionTimer({
  reaction,
  title,
  subtitle,
  accent,
  compact,
}: ReactionTimerProps) {
  const now = useNow(200)
  const total = Math.max(1, reaction.endsAt - reaction.startedAt)
  const elapsed = Math.min(total, Math.max(0, now - reaction.startedAt))
  const left = Math.max(0, reaction.endsAt - now)
  const percent = (elapsed / total) * 100
  const style = { '--accent': accent } as CSSProperties

  return (
    <div className={`timer${compact ? ' timer--compact' : ''}`} style={style}>
      <div className="timer__head">
        <span className="timer__label">
          <TimerIcon size={14} />
          {title}
        </span>
        <span className="timer__left">{Math.ceil(left / 1000)} с</span>
      </div>
      {subtitle && <p className="timer__subtitle">{subtitle}</p>}
      <div className="timer__track">
        <div className="timer__fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

export type ConditionKind = 'heat' | 'uv' | 'catalyst' | 'condenser' | 'pressure'

export interface ConditionItem {
  label: string
  kind: ConditionKind
  equipmentId?: EquipmentId
}

export function conditionItems(conditions: Conditions): ConditionItem[] {
  const items: ConditionItem[] = []
  if (conditions.heat === 0) {
    items.push({ label: 'Без нагрева', kind: 'heat' })
  } else {
    items.push({
      label: `${HEAT_LABELS[conditions.heat]} · ${HEAT_TEMPS[conditions.heat]}`,
      kind: 'heat',
      equipmentId: conditionEquipment({ ...conditions, catalyst: false, condenser: false, uv: false, pressure: false })[0],
    })
  }
  if (conditions.uv) items.push({ label: 'УФ-облучение', kind: 'uv', equipmentId: 'uv' })
  if (conditions.catalyst) items.push({ label: 'Катализатор', kind: 'catalyst', equipmentId: 'catalyst' })
  if (conditions.condenser) {
    items.push({ label: 'Обратный холодильник', kind: 'condenser', equipmentId: 'condenser' })
  }
  if (conditions.pressure) items.push({ label: 'Давление', kind: 'pressure', equipmentId: 'autoclave' })
  return items
}

export function ConditionIcon({ kind }: { kind: ConditionKind }) {
  if (kind === 'heat') return <FireIcon size={13} />
  if (kind === 'uv') return <UvIcon size={13} />
  if (kind === 'catalyst') return <CatalystIcon size={13} />
  if (kind === 'condenser') return <SnowIcon size={13} />
  return <GaugeIcon size={13} />
}

interface ConditionChipsProps {
  state: GameState
  conditions: Conditions
  showAvailability?: boolean
}

export function ConditionChips({ state, conditions, showAvailability = true }: ConditionChipsProps) {
  const items = conditionItems(conditions)
  return (
    <div className="condition-chips">
      {items.map((item) => {
        const met = item.equipmentId ? state.equipment[item.equipmentId] : true
        const className = showAvailability && item.equipmentId
          ? `condition-chip${met ? ' is-met' : ' is-missing'}`
          : 'condition-chip'
        return (
          <span key={`${item.kind}-${item.label}`} className={className}>
            <ConditionIcon kind={item.kind} />
            {item.label}
          </span>
        )
      })}
    </div>
  )
}
