import type { CSSProperties } from 'react'
import { PRODUCTS } from '../data/recipes'
import {
  completedChapters,
  currentChapter,
  sellUnitPrice,
} from '../game/logic'
import { fmt, money, plural } from '../game/format'
import type { GameState } from '../game/types'
import { FlaskArt } from './FlaskArt'
import { ArrowRightIcon, SparkIcon } from './Icons'

interface LabScreenProps {
  state: GameState
  onSell: (productId: string, qty: number) => void
  onSellAll: () => void
  onReset: () => void
  onShowHelp: () => void
  onGoSynthesis: () => void
}

export function LabScreen({
  state,
  onSell,
  onSellAll,
  onReset,
  onShowHelp,
  onGoSynthesis,
}: LabScreenProps) {
  const chapter = currentChapter(state)
  const completed = completedChapters(state)
  const allDone = completed >= 5
  const progress = allDone
    ? 100
    : Math.min(100, (state.salesEarned / chapter.goal) * 100)

  const stock = PRODUCTS.filter((product) => (state.inventory[product.id] ?? 0) > 0).sort(
    (a, b) => b.sell - a.sell,
  )
  const totalValue = stock.reduce(
    (sum, product) =>
      sum + sellUnitPrice(state, product.id) * (state.inventory[product.id] ?? 0),
    0,
  )

  const accentStyle = { '--accent': chapter.accent } as CSSProperties

  return (
    <section className="screen screen--lab">
      <div className="chapter-card" style={accentStyle}>
        <div className="chapter-card__top">
          <span className="eyebrow">
            Глава {chapter.id} · {chapter.code}
          </span>
          <span className="badge">{allDone ? 'Курс пройден' : 'В работе'}</span>
        </div>
        <h1 className="chapter-card__title">{chapter.title}</h1>
        <p className="chapter-card__short">{chapter.short}</p>

        <div className="progress">
          <div className="progress__track">
            <div className="progress__fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="progress__meta">
            <span>{money(state.salesEarned)} выручки</span>
            <span>{allDone ? '100%' : `цель ${money(chapter.goal)}`}</span>
          </div>
        </div>
      </div>

      <div className="reactor" style={accentStyle}>
        <div className="reactor__head">
          <span className="status">
            <span className="status__dot" />
            РЕАКТОР · ОНЛАЙН
          </span>
          <span className="reactor__code">{chapter.code}</span>
        </div>
        <FlaskArt accent={chapter.accent} />
        <div className="reactor__foot">
          <span>СИНТЕЗ-БЛОК</span>
          <span>
            {state.crafted} {plural(state.crafted, 'синтез', 'синтеза', 'синтезов')}
          </span>
        </div>
      </div>

      <div className="section-head">
        <h2>Склад</h2>
        {stock.length > 0 && (
          <button type="button" className="btn btn--ghost btn--xs" onClick={onSellAll}>
            Продать всё · {money(totalValue)}
          </button>
        )}
      </div>

      {stock.length === 0 ? (
        <div className="empty">
          <p className="empty__title">Склад пуст</p>
          <span className="empty__text">
            Синтезируй первое вещество — проще всего начать с метана: 1 углерод и
            2 водорода.
          </span>
          <button type="button" className="btn btn--primary" onClick={onGoSynthesis}>
            К синтезу
            <ArrowRightIcon size={18} />
          </button>
        </div>
      ) : (
        <div className="inventory">
          {stock.map((product) => {
            const count = state.inventory[product.id] ?? 0
            const unit = sellUnitPrice(state, product.id)
            return (
              <div className="inv-row" key={product.id}>
                <span className="formula-chip">{product.formula}</span>
                <div className="inv-row__main">
                  <b>{product.name}</b>
                  <span>
                    {count} шт · {money(unit)}/шт
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--xs"
                  onClick={() => onSell(product.id, 1)}
                  aria-label={`Продать ${product.name} за ${fmt(unit)} рублей`}
                >
                  +{money(unit)}
                </button>
              </div>
            )
          })}
        </div>
      )}

      <div className="tip-card" style={accentStyle}>
        <span className="tip-card__icon">
          <SparkIcon size={18} />
        </span>
        <div>
          <b>Совет лаборанта</b>
          <p>{chapter.tip}</p>
        </div>
      </div>

      <div className="stats-strip">
        <div>
          <b>{state.crafted}</b>
          <span>синтезов</span>
        </div>
        <div>
          <b>{state.soldCount}</b>
          <span>продаж</span>
        </div>
        <div>
          <b>{state.quiz.correct}</b>
          <span>верных</span>
        </div>
        <div>
          <b>{fmt(state.quizEarned)} ₽</b>
          <span>с викторины</span>
        </div>
      </div>

      <div className="lab-footer">
        <button type="button" className="link-btn" onClick={onShowHelp}>
          Как играть
        </button>
        <span aria-hidden="true">·</span>
        <button type="button" className="link-btn link-btn--danger" onClick={onReset}>
          Сбросить прогресс
        </button>
      </div>
    </section>
  )
}
