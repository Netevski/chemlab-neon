import type { CSSProperties } from 'react'
import { MAX_CHAPTER } from '../data/chapters'
import { PRODUCTS, RECIPE_BY_ID } from '../data/recipes'
import {
  chapterComplete,
  chapterProgress,
  chapterRecipes,
  completedChapters,
  currentChapter,
  sellUnitPrice,
} from '../game/logic'
import { fmt, money, plural } from '../game/format'
import type { GameState } from '../game/types'
import { FlaskArt } from './FlaskArt'
import { ReactionTimer } from './Reaction'
import {
  ArrowRightIcon,
  CheckIcon,
  ClipboardIcon,
  FlaskIcon,
  QuizIcon,
  SparkIcon,
} from './Icons'

interface LabScreenProps {
  state: GameState
  onSell: (productId: string, qty: number) => void
  onSellAll: () => void
  onReset: () => void
  onShowHelp: () => void
  onGoSynthesis: () => void
  onGoOrders: () => void
  onOpenQuiz: () => void
}

export function LabScreen({
  state,
  onSell,
  onSellAll,
  onReset,
  onShowHelp,
  onGoSynthesis,
  onGoOrders,
  onOpenQuiz,
}: LabScreenProps) {
  const chapter = currentChapter(state)
  const progress = chapterProgress(state, chapter.id)
  const complete = chapterComplete(state, chapter.id)
  const completed = completedChapters(state)
  const activeRecipe = state.active ? RECIPE_BY_ID.get(state.active.recipeId) : null
  const autoRecipe = state.auto.current ? RECIPE_BY_ID.get(state.auto.current.recipeId) : null
  const accentStyle = { '--accent': chapter.accent } as CSSProperties

  const stock = PRODUCTS.filter((product) => (state.inventory[product.id] ?? 0) > 0).sort(
    (a, b) => b.sell - a.sell,
  )
  const stockValue = stock.reduce(
    (sum, product) => sum + sellUnitPrice(state, product.id) * (state.inventory[product.id] ?? 0),
    0,
  )
  const orderValue = state.orders.reduce((sum, order) => sum + order.reward, 0)
  const allDone = completed >= MAX_CHAPTER

  return (
    <section className="screen screen--lab">
      <div className="chapter-card" style={accentStyle}>
        <div className="chapter-card__top">
          <span className="eyebrow">
            Глава {chapter.id} · {chapter.code}
          </span>
          <span className={`badge${complete ? ' badge--ok' : ''}`}>
            {complete ? 'Завершена' : 'В работе'}
          </span>
        </div>
        <h1 className="chapter-card__title">{chapter.title}</h1>
        <p className="chapter-card__short">{chapter.short}</p>

        <div className="progress">
          <div className="progress__track">
            <div
              className="progress__fill"
              style={{ width: `${(progress.done / progress.total) * 100}%` }}
            />
          </div>
          <div className="progress__meta">
            <span>
              Синтезировано {progress.done} из {progress.total}
            </span>
            <span>{complete ? 'глава закрыта' : 'нужны все вещества'}</span>
          </div>
        </div>

        <div className="chapter-pills">
          {chapterRecipes(chapter.id).map((recipe) => {
            const done = (state.synthesized[recipe.id] ?? 0) > 0
            return (
              <span
                key={recipe.id}
                className={`goal-pill${done ? ' is-done' : ''}`}
                title={`${recipe.name}: ${done ? 'синтезировано' : 'ещё не синтезировано'}`}
              >
                {done && <CheckIcon size={11} />}
                {recipe.formula}
              </span>
            )
          })}
        </div>
      </div>

      <div className="bench-card" style={accentStyle}>
        <div className="bench-card__head">
          <span className="eyebrow">Лабораторный стенд</span>
          <span className="bench-status">
            <span className="bench-status__dot" />
            {state.active ? 'РЕАКЦИЯ ИДЁТ' : 'ГОТОВ'}
          </span>
        </div>

        <div className="bench-card__art">
          <FlaskArt accent={chapter.accent} />
        </div>

        {state.active && activeRecipe ? (
          <ReactionTimer
            reaction={state.active}
            title={activeRecipe.name}
            subtitle="Синтез идёт на стенде. Можно переключиться на другие экраны."
            accent={chapter.accent}
          />
        ) : (
          <div className="bench-card__idle">
            <span>Установка для получения газов · активна</span>
            <button type="button" className="btn btn--primary" onClick={onGoSynthesis}>
              Собрать реакцию
              <ArrowRightIcon size={17} />
            </button>
          </div>
        )}

        {autoRecipe && state.auto.current && (
          <ReactionTimer
            reaction={state.auto.current}
            title={`Авто: ${autoRecipe.name}`}
            accent={chapter.accent}
            compact
          />
        )}
      </div>

      <button type="button" className="orders-preview" onClick={onGoOrders}>
        <span className="orders-preview__icon">
          <ClipboardIcon size={20} />
        </span>
        <span className="orders-preview__main">
          <b>Заказы · {state.orders.length} из 3</b>
          <small>Потенциал: {money(orderValue)}</small>
        </span>
        <ArrowRightIcon size={18} />
      </button>

      <div className="section-head">
        <h2>Склад</h2>
        {stock.length > 0 && (
          <button type="button" className="btn btn--ghost btn--xs" onClick={onSellAll}>
            Продать всё · {money(stockValue)}
          </button>
        )}
      </div>

      {stock.length === 0 ? (
        <div className="empty">
          <p className="empty__title">Склад пуст</p>
          <span className="empty__text">
            Собери первую реакцию в конструкторе. Начни с метана: углерод и два водорода.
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

      <div className="quiz-banner">
        <span className="quiz-banner__icon">
          <QuizIcon size={20} />
        </span>
        <div>
          <b>Викторина</b>
          <small>Вопросы по реакциям, условиям и побочным продуктам</small>
        </div>
        <button type="button" className="btn btn--ghost btn--xs" onClick={onOpenQuiz}>
          <FlaskIcon size={14} />
          Играть
        </button>
      </div>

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
          <b>{state.ordersFilled}</b>
          <span>заказов</span>
        </div>
        <div>
          <b>{state.soldCount}</b>
          <span>продаж</span>
        </div>
        <div>
          <b>{state.quiz.correct}</b>
          <span>верных</span>
        </div>
      </div>

      <p className="lab-progress-note">
        {allDone
          ? 'Все главы пройдены. Лаборатория работает на полную мощность.'
          : complete
            ? 'Глава закрыта: следующая открыта. Синтезируй вещества новой главы.'
            : `Для открытия следующей главы синтезируй все ${progress.total} веществ этой.`}
      </p>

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
