import { useState } from 'react'
import { EQUIPMENT } from '../data/equipment'
import { RAW_MATERIALS } from '../data/rawMaterials'
import {
  equipmentLockReason,
  hasEquipment,
} from '../game/logic'
import { money } from '../game/format'
import type { GameState } from '../game/types'
import { CheckIcon, LockIcon } from './Icons'

interface ShopScreenProps {
  state: GameState
  onBuyRaw: (id: string, qty: number) => void
  onBuyEquipment: (id: string) => void
}

type Mode = 'raw' | 'gear'

export function ShopScreen({ state, onBuyRaw, onBuyEquipment }: ShopScreenProps) {
  const [mode, setMode] = useState<Mode>('raw')

  return (
    <section className="screen screen--shop">
      <header className="screen-head">
        <span className="eyebrow">Снабжение</span>
        <h1>Магазин</h1>
        <p>Закупай реагенты и технику. Оборудование открывает новые реакции.</p>
      </header>

      <div className="segmented" role="tablist" aria-label="Категория магазина">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'raw'}
          className={`segmented__btn${mode === 'raw' ? ' is-active' : ''}`}
          onClick={() => setMode('raw')}
        >
          Сырьё
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'gear'}
          className={`segmented__btn${mode === 'gear' ? ' is-active' : ''}`}
          onClick={() => setMode('gear')}
        >
          Оборудование
        </button>
      </div>

      {mode === 'raw' ? (
        <div className="shop-list">
          {RAW_MATERIALS.map((raw) => {
            const owned = state.inventory[raw.id] ?? 0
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
      ) : (
        <div className="gear-list">
          {EQUIPMENT.map((def) => {
            const owned = hasEquipment(state, def)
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
      )}
    </section>
  )
}
