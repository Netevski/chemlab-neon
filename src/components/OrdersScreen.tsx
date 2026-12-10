import { PRODUCT_BY_ID } from '../data/recipes'
import { money } from '../game/format'
import type { GameState } from '../game/types'
import { ClipboardIcon, FlaskIcon, TimerIcon } from './Icons'

interface OrdersScreenProps {
  state: GameState
  onFulfill: (orderId: string) => void
  onGoSynthesis: () => void
}

export function OrdersScreen({ state, onFulfill, onGoSynthesis }: OrdersScreenProps) {
  return (
    <section className="screen screen--orders">
      <header className="screen-head">
        <span className="eyebrow">Контракты лаборатории</span>
        <h1>Заказы</h1>
        <p>
          Три заказа висят одновременно. Новый появится только после того, как закроешь
          старый. За готовое вещество платят в 2–3 раза дороже рынка, а репутация
          лаборатории ({state.reputation}/100) поднимает награды до +20%.
        </p>
      </header>

      <div className="orders-note">
        <TimerIcon size={16} />
        Заказы не имеют срока давности — можно копить и сдавать партией.
      </div>

      {state.orders.length === 0 ? (
        <div className="empty">
          <p className="empty__title">Нет активных заказов</p>
          <span className="empty__text">
            Синтезируй хотя бы одно вещество, чтобы лаборатория начала получать контракты.
          </span>
          <button type="button" className="btn btn--primary" onClick={onGoSynthesis}>
            К синтезу
          </button>
        </div>
      ) : (
        <div className="orders-list">
          {state.orders.map((order) => {
            const product = PRODUCT_BY_ID.get(order.itemId)
            const have = state.inventory[order.itemId] ?? 0
            const enough = have >= order.qty
            const percent = Math.min(100, (have / order.qty) * 100)
            return (
              <article className={`order-card${enough ? ' is-ready' : ''}`} key={order.id}>
                <header className="order-card__head">
                  <span className="formula-chip">{product?.formula ?? '—'}</span>
                  <div className="order-card__title">
                    <h3>{product?.name ?? order.itemId}</h3>
                    <span>
                      Заказ лаборатории · ×{order.multiplier} к цене
                      {(order.chainStage ?? 1) > 1 &&
                        ` · цепочка, этап ${order.chainStage}/${order.chainTotal ?? 3}`}
                    </span>
                  </div>
                  <span className="order-card__reward">{money(order.reward)}</span>
                </header>

                <div className="order-card__qty">
                  <span>
                    Нужно: <b>{order.qty} шт</b>
                  </span>
                  <span>
                    На складе: <b>{have} шт</b>
                  </span>
                </div>
                <div className="order-card__progress">
                  <span style={{ width: `${percent}%` }} />
                </div>

                <div className="order-card__foot">
                  <span className="order-card__hint">
                    {enough
                      ? 'Готово к сдаче — забери оплату.'
                      : `Не хватает ${order.qty - have} шт.`}
                  </span>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={!enough}
                    onClick={() => onFulfill(order.id)}
                  >
                    {enough ? 'Сдать заказ' : 'Нужно ещё'}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <button type="button" className="btn btn--ghost btn--block" onClick={onGoSynthesis}>
        <FlaskIcon size={16} />
        К синтезу
      </button>

      <div className="tip-card">
        <span className="tip-card__icon">
          <ClipboardIcon size={18} />
        </span>
        <div>
          <b>Как это работает</b>
          <p>
            Заказы выгоднее обычной продажи, но требуют конкретное вещество. Сначала
            синтезируй его, потом сдай контракт — освободившийся слот сразу получит новый заказ.
          </p>
        </div>
      </div>
    </section>
  )
}
