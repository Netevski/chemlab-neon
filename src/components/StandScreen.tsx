import { useState } from 'react'
import { EQUIPMENT, type EquipmentId } from '../data/equipment'
import { RAW_MATERIALS } from '../data/rawMaterials'
import { equipmentLockReason, hasEquipment } from '../game/logic'
import { money } from '../game/format'
import type { GameState } from '../game/types'
import { CheckIcon, GearIcon, LockIcon, MinusIcon, PlusIcon } from './Icons'

interface StandScreenProps {
  state: GameState
  onBuyRaw: (id: string, qty: number) => void
  onBuyEquipment: (id: EquipmentId) => void
  onSetAutoBuyTarget: (id: string, target: number) => void
}

type Mode = 'gear' | 'raw'

export function StandScreen({
  state,
  onBuyRaw,
  onBuyEquipment,
  onSetAutoBuyTarget,
}: StandScreenProps) {
  const [mode, setMode] = useState<Mode>('gear')

  const installed = EQUIPMENT.filter((def) => hasEquipment(state, def.id))
  const nextGoal = EQUIPMENT.filter((def) => !hasEquipment(state, def.id)).sort(
    (a, b) => a.cost - b.cost,
  )[0]

  return (
    <section className="screen screen--stand">
      <header className="screen-head">
        <span className="eyebrow">Лабораторный стенд</span>
        <h1>Стенд</h1>
        <p>
          Здесь устанавливается оборудование и закупается сырьё. На старте доступна только
          установка для получения газов — на ней и собирается метан.
        </p>
      </header>

      <div className="bench-summary">
        <div className="bench-summary__head">
          <span className="eyebrow">Установлено</span>
          <span className="badge">{installed.length} ед.</span>
        </div>
        <div className="bench-summary__list">
          {installed.map((def) => (
            <div className="bench-item" key={def.id}>
              <span className="bench-item__icon">
                <GearIcon size={16} />
              </span>
              <div>
                <b>{def.name}</b>
                <small>{def.tag}</small>
              </div>
              <CheckIcon size={15} />
            </div>
          ))}
        </div>
        {nextGoal && (
          <div className="bench-summary__next">
            Следующая цель: <b>{nextGoal.name}</b> · {money(nextGoal.cost)}
          </div>
        )}
      </div>

      <div className="segmented" role="tablist" aria-label="Категория стенда">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'gear'}
          className={`segmented__btn${mode === 'gear' ? ' is-active' : ''}`}
          onClick={() => setMode('gear')}
        >
          Оборудование
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'raw'}
          className={`segmented__btn${mode === 'raw' ? ' is-active' : ''}`}
          onClick={() => setMode('raw')}
        >
          Реагенты
        </button>
      </div>

      {mode === 'gear' ? (
        <div className="gear-list">
          {EQUIPMENT.map((def) => {
            const owned = hasEquipment(state, def.id)
            const lock = equipmentLockReason(state, def)
            const affordable = state.money >= def.cost
            return (
              <article className={`gear${owned ? ' is-owned' : ''}`} key={def.id}>
                <div className="gear__head">
                  <span className="gear__tag">{def.tag}</span>
                  {owned && (
                    <span className="badge badge--ok">
                      <CheckIcon size={12} />
                      В работе
                    </span>
                  )}
                </div>
                <h3>{def.name}</h3>
                <p>{def.description}</p>

                {lock && (
                  <div className="gear__lock">
                    <LockIcon size={14} />
                    {lock}
                  </div>
                )}

                <div className="gear__foot">
                  <span className="gear__price">{money(def.cost)}</span>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={owned || Boolean(lock) || !affordable}
                    onClick={() => onBuyEquipment(def.id)}
                  >
                    {owned
                      ? 'Установлено'
                      : lock
                        ? 'Заблокировано'
                        : affordable
                          ? 'Купить'
                          : `Не хватает ${money(def.cost - state.money)}`}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="shop-list">
          {RAW_MATERIALS.map((raw) => {
            const owned = state.inventory[raw.id] ?? 0
            const target = state.autoBuyTargets[raw.id] ?? 0
            return (
              <article className="shop-row" key={raw.id}>
                <span className="formula-chip" style={{ color: raw.color }}>
                  {raw.formula}
                </span>
                <div className="shop-row__main">
                  <div className="shop-row__title">
                    <b>{raw.name}</b>
                    {owned > 0 && <span className="shop-row__owned">на складе: {owned}</span>}
                  </div>
                  <span className="shop-row__sub">
                    {raw.note} · {money(raw.price)} / шт
                  </span>
                  <div className="autobuy-control">
                    <span>Автозакупка до</span>
                    <div className="stepper stepper--mini">
                      <button
                        type="button"
                        onClick={() => onSetAutoBuyTarget(raw.id, target - 5)}
                        disabled={target <= 0}
                        aria-label={`Уменьшить автозакупку ${raw.name}`}
                      >
                        <MinusIcon size={13} />
                      </button>
                      <b>{target === 0 ? 'выкл' : target}</b>
                      <button
                        type="button"
                        onClick={() => onSetAutoBuyTarget(raw.id, target + 5)}
                        disabled={target >= 100}
                        aria-label={`Увеличить автозакупку ${raw.name}`}
                      >
                        <PlusIcon size={13} />
                      </button>
                    </div>
                  </div>
                </div>
                <div className="shop-row__buy">
                  {[1, 5, 10].map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      className="buy-btn"
                      disabled={state.money < raw.price * qty}
                      onClick={() => onBuyRaw(raw.id, qty)}
                      aria-label={`Купить ${raw.name} ${qty} шт`}
                    >
                      +{qty}
                    </button>
                  ))}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <div className="tip-card">
        <span className="tip-card__icon">
          <GearIcon size={18} />
        </span>
        <div>
          <b>Порядок оборудования</b>
          <p>
            Спиртовка → горелка Бунзена → муфельная печь дают всё более жёсткий нагрев.
            Катализатор, холодильник и автоклав открывают целые классы реакций. Поздние
            установки стоят очень дорого — копи на них через заказы и автоматизацию.
          </p>
        </div>
      </div>
    </section>
  )
}
