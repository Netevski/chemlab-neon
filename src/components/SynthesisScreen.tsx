import { useMemo, useState, type CSSProperties } from 'react'
import { PRODUCTS, RECIPES } from '../data/recipes'
import { RAW_MATERIALS } from '../data/rawMaterials'
import {
  automationLevel,
  canAutomate,
  chapterProgress,
  chapterRecipes,
  currentChapter,
  hasEquipment,
  itemFormula,
  itemName,
  type MixResult,
} from '../game/logic'
import type { Conditions, GameState } from '../game/types'
import { ReactionTimer } from './Reaction'
import {
  BookIcon,
  CatalystIcon,
  CheckIcon,
  FireIcon,
  GaugeIcon,
  LockIcon,
  MinusIcon,
  PlusIcon,
  SnowIcon,
  SparkIcon,
  TimerIcon,
  UvIcon,
} from './Icons'

interface SynthesisScreenProps {
  state: GameState
  onStart: (mix: Record<string, number>, conditions: Conditions) => MixResult
  onToggleAuto: (recipeId: string) => void
  onOpenReference: () => void
}

const DEFAULT_CONDITIONS: Conditions = {
  heat: 0,
  catalyst: false,
  condenser: false,
  uv: false,
  pressure: false,
}

const HEAT_EQUIPMENT = ['', 'burner', 'bunsen', 'muffle'] as const
const HEAT_NAMES = ['Без нагрева', 'Спиртовка', 'Горелка Бунзена', 'Муфельная печь']

function feedbackFor(result: MixResult): { kind: 'ok' | 'err'; text: string } | null {
  switch (result.status) {
    case 'ok':
      return {
        kind: 'ok',
        text: `Реакция запущена: ${result.recipe.name}. Ждите завершения на стенде.`,
      }
    case 'empty':
      return { kind: 'err', text: 'Добавьте реагенты в реакционную колбу.' }
    case 'busy':
      return { kind: 'err', text: 'Реактор занят. Дождитесь завершения текущего синтеза.' }
    case 'unknown':
      return {
        kind: 'err',
        text: 'Такая комбинация не описана. Проверьте формулы и коэффициенты в справочнике.',
      }
    case 'wrong-conditions':
      return {
        kind: 'err',
        text: 'Вещества подходят, но условия другие. Проверьте нагрев, катализатор, УФ и холодильник.',
      }
    case 'locked':
      return {
        kind: 'err',
        text: `Эта реакция откроется в главе ${result.recipe.chapter}.`,
      }
    case 'missing-equipment':
      return {
        kind: 'err',
        text: `Нужно оборудование: ${result.missing.join(', ')}.`,
      }
    case 'missing-items':
      return {
        kind: 'err',
        text: `Не хватает: ${result.missing.map((item) => `${item.name} ×${item.qty}`).join(', ')}.`,
      }
    default:
      return null
  }
}

export function SynthesisScreen({
  state,
  onStart,
  onToggleAuto,
  onOpenReference,
}: SynthesisScreenProps) {
  const [mix, setMix] = useState<Record<string, number>>({})
  const [conditions, setConditions] = useState<Conditions>(DEFAULT_CONDITIONS)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const chapter = currentChapter(state)
  const progress = chapterProgress(state, chapter.id)
  const activeRecipe = state.active ? RECIPES.find((r) => r.id === state.active?.recipeId) : null
  const lastRecipe = state.lastCompleted
    ? RECIPES.find((r) => r.id === state.lastCompleted?.recipeId)
    : null
  const autoRecipe = state.auto.current
    ? RECIPES.find((r) => r.id === state.auto.current?.recipeId)
    : null
  const level = automationLevel(state)
  const style = { '--accent': chapter.accent } as CSSProperties

  const products = PRODUCTS.filter((product) => (state.inventory[product.id] ?? 0) > 0)
  const mixEntries = useMemo(
    () => Object.entries(mix).filter(([, qty]) => qty > 0),
    [mix],
  )

  const addItem = (id: string) => {
    const available = state.inventory[id] ?? 0
    const selected = mix[id] ?? 0
    if (selected >= available) {
      setFeedback({
        kind: 'err',
        text: available === 0 ? `${itemName(id)} закончился на складе.` : `Больше ${itemName(id)} на складе нет.`,
      })
      return
    }
    setFeedback(null)
    setMix((value) => ({ ...value, [id]: (value[id] ?? 0) + 1 }))
  }

  const removeItem = (id: string) => {
    setFeedback(null)
    setMix((value) => {
      const next = { ...value }
      const amount = (next[id] ?? 0) - 1
      if (amount <= 0) delete next[id]
      else next[id] = amount
      return next
    })
  }

  const changeHeat = (heat: Conditions['heat']) => {
    const equipment = HEAT_EQUIPMENT[heat]
    if (equipment && !hasEquipment(state, equipment)) {
      setFeedback({ kind: 'err', text: `Для этого нужна: ${HEAT_NAMES[heat]}.` })
      return
    }
    setFeedback(null)
    setConditions((value) => ({ ...value, heat }))
  }

  const toggleCondition = (key: 'catalyst' | 'condenser' | 'uv' | 'pressure') => {
    const equipment = {
      catalyst: 'catalyst',
      condenser: 'condenser',
      uv: 'uv',
      pressure: 'autoclave',
    } as const
    if (!hasEquipment(state, equipment[key])) {
      setFeedback({ kind: 'err', text: 'Это оборудование ещё не установлено на стенде.' })
      return
    }
    setFeedback(null)
    setConditions((value) => ({ ...value, [key]: !value[key] }))
  }

  const start = () => {
    const result = onStart(mix, conditions)
    const message = feedbackFor(result)
    setFeedback(message)
    if (result.status === 'ok') setMix({})
  }

  const canStart = !state.active && mixEntries.length > 0

  return (
    <section className="screen screen--synthesis" style={style}>
      <header className="screen-head">
        <span className="eyebrow">
          Глава {chapter.id} · {progress.done}/{progress.total}
        </span>
        <h1>Синтез</h1>
        <p>
          Собери реакцию вручную: добавь реагенты, выставь условия и запусти процесс.
          Уравнения и побочные продукты — в справочнике.
        </p>
      </header>

      {state.active && activeRecipe && (
        <div className="active-reaction">
          <div className="active-reaction__head">
            <span className="badge">Реактор занят</span>
            <button type="button" className="link-btn" onClick={onOpenReference}>
              <BookIcon size={14} />
              Справочник
            </button>
          </div>
          <ReactionTimer
            reaction={state.active}
            title={activeRecipe.name}
            subtitle={activeRecipe.equation}
            accent={chapter.accent}
          />
        </div>
      )}

      {lastRecipe && (
        <div className="result-card">
          <div className="result-card__head">
            <span className="eyebrow">Последний синтез</span>
            <span className="badge badge--ok">
              <CheckIcon size={11} />
              готово
            </span>
          </div>
          <h3>
            {lastRecipe.name} <span>×{lastRecipe.output.qty}</span>
          </h3>
          <p className="result-card__equation">{lastRecipe.equation}</p>
          <p className="result-card__byproducts">
            <b>Побочные продукты:</b>{' '}
            {lastRecipe.byproducts.length > 0 ? lastRecipe.byproducts.join(', ') : 'нет'}
          </p>
        </div>
      )}

      <div className="constructor">
        <div className="constructor__head">
          <div>
            <span className="eyebrow">Реакционная колба</span>
            <h2>Собери смесь</h2>
          </div>
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setMix({})
              setFeedback(null)
            }}
          >
            Очистить
          </button>
        </div>

        {mixEntries.length === 0 ? (
          <div className="mixture mixture--empty">
            <SparkIcon size={20} />
            <span>Нажми на реагент ниже, чтобы добавить его в колбу.</span>
          </div>
        ) : (
          <div className="mixture">
            {mixEntries.map(([id, qty]) => (
              <div className="mixture__item" key={id}>
                <span className="formula-chip formula-chip--sm">{itemFormula(id)}</span>
                <span className="mixture__name">{itemName(id)}</span>
                <div className="stepper">
                  <button type="button" onClick={() => removeItem(id)} aria-label="Убрать одну единицу">
                    <MinusIcon size={14} />
                  </button>
                  <b>{qty}</b>
                  <button type="button" onClick={() => addItem(id)} aria-label="Добавить одну единицу">
                    <PlusIcon size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="palette">
          <div className="palette__group">
            <span className="palette__label">Сырьё</span>
            <div className="palette__scroll">
              {RAW_MATERIALS.map((raw) => {
                const count = state.inventory[raw.id] ?? 0
                return (
                  <button
                    key={raw.id}
                    type="button"
                    className={`palette-chip${count === 0 ? ' is-empty' : ''}`}
                    onClick={() => addItem(raw.id)}
                    disabled={count === 0}
                    title={`${raw.name} · на складе ${count}`}
                  >
                    <span className="palette-chip__formula">{raw.formula}</span>
                    <span className="palette-chip__count">×{count}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="palette__group">
            <span className="palette__label">Синтезированные вещества</span>
            {products.length === 0 ? (
              <p className="palette__empty">Пока пусто — сначала получи первое вещество.</p>
            ) : (
              <div className="palette__scroll">
                {products.map((product) => {
                  const count = state.inventory[product.id] ?? 0
                  return (
                    <button
                      key={product.id}
                      type="button"
                      className="palette-chip"
                      onClick={() => addItem(product.id)}
                      title={`${product.name} · на складе ${count}`}
                    >
                      <span className="palette-chip__formula">{product.formula}</span>
                      <span className="palette-chip__count">×{count}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="conditions">
          <div className="conditions__head">
            <span className="palette__label">Условия реакции</span>
            <span className="conditions__hint">Нагрев, катализатор, свет, давление</span>
          </div>

          <div className="heat-options" role="group" aria-label="Нагрев">
            {([0, 1, 2, 3] as const).map((value) => {
              const equipment = HEAT_EQUIPMENT[value]
              const available = !equipment || hasEquipment(state, equipment)
              return (
                <button
                  key={value}
                  type="button"
                  className={`heat-btn${conditions.heat === value ? ' is-active' : ''}`}
                  disabled={!available}
                  onClick={() => changeHeat(value)}
                  title={HEAT_NAMES[value]}
                >
                  {value === 0 ? '0' : ['I', 'II', 'III'][value - 1]}
                  {value > 0 && !available && <LockIcon size={10} />}
                </button>
              )
            })}
            <span className="heat-caption">{HEAT_NAMES[conditions.heat]}</span>
          </div>

          <div className="condition-toggles">
            <button
              type="button"
              className={`toggle${conditions.uv ? ' is-on' : ''}`}
              onClick={() => toggleCondition('uv')}
              disabled={!hasEquipment(state, 'uv')}
            >
              <UvIcon size={15} />
              УФ
              {!hasEquipment(state, 'uv') && <LockIcon size={11} />}
            </button>
            <button
              type="button"
              className={`toggle${conditions.catalyst ? ' is-on' : ''}`}
              onClick={() => toggleCondition('catalyst')}
              disabled={!hasEquipment(state, 'catalyst')}
            >
              <CatalystIcon size={15} />
              Катализатор
              {!hasEquipment(state, 'catalyst') && <LockIcon size={11} />}
            </button>
            <button
              type="button"
              className={`toggle${conditions.condenser ? ' is-on' : ''}`}
              onClick={() => toggleCondition('condenser')}
              disabled={!hasEquipment(state, 'condenser')}
            >
              <SnowIcon size={15} />
              Холодильник
              {!hasEquipment(state, 'condenser') && <LockIcon size={11} />}
            </button>
            <button
              type="button"
              className={`toggle${conditions.pressure ? ' is-on' : ''}`}
              onClick={() => toggleCondition('pressure')}
              disabled={!hasEquipment(state, 'autoclave')}
            >
              <GaugeIcon size={15} />
              Давление
              {!hasEquipment(state, 'autoclave') && <LockIcon size={11} />}
            </button>
          </div>
        </div>

        {feedback && (
          <div className={`mix-feedback mix-feedback--${feedback.kind}`} role="status">
            {feedback.text}
          </div>
        )}

        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={start}
          disabled={!canStart}
        >
          {state.active ? 'Реактор занят' : 'Запустить синтез'}
          <FireIcon size={17} />
        </button>
        {!state.active && mixEntries.length === 0 && (
          <p className="constructor__note">Добавь хотя бы один реагент, чтобы запустить реакцию.</p>
        )}
      </div>

      <div className="chapter-checklist">
        <div className="section-head">
          <h2>Вещества главы</h2>
          <span className="badge">
            {progress.done}/{progress.total}
          </span>
        </div>
        {chapterRecipes(chapter.id).map((recipe) => {
          const done = (state.synthesized[recipe.id] ?? 0) > 0
          return (
            <div className={`check-row${done ? ' is-done' : ''}`} key={recipe.id}>
              <span className="formula-chip formula-chip--sm">{recipe.formula}</span>
              <div className="check-row__main">
                <b>{recipe.name}</b>
                <span>{recipe.namedReaction}</span>
              </div>
              {done ? (
                <span className="check-row__status">
                  <CheckIcon size={13} />
                  готово
                </span>
              ) : (
                <span className="check-row__status check-row__status--todo">не синтезировано</span>
              )}
            </div>
          )
        })}
        <button type="button" className="btn btn--ghost btn--block" onClick={onOpenReference}>
          <BookIcon size={16} />
          Открыть справочник реакций
        </button>
      </div>

      {level > 0 && (
        <div className="auto-panel">
          <div className="auto-panel__head">
            <div>
              <span className="eyebrow">Автоматизация · уровень {level}</span>
              <h2>{level === 2 ? 'Роботизированная линия' : 'Проточный реактор'}</h2>
            </div>
            <TimerIcon size={20} />
          </div>
          <p>
            {level === 2
              ? 'Линия сама запускает любые открытые реакции, если хватает сырья или денег на его закупку.'
              : 'Реактор автоматически синтезирует базовые вещества: метан, этан и пропан. Сложные реакции остаются за тобой.'}
          </p>

          {autoRecipe && state.auto.current && (
            <ReactionTimer
              reaction={state.auto.current}
              title={`Авто: ${autoRecipe.name}`}
              accent={chapter.accent}
              compact
            />
          )}

          <div className="auto-list">
            {RECIPES.filter((recipe) => canAutomate(state, recipe)).map((recipe) => {
              const enabled = Boolean(state.auto.enabled[recipe.id])
              return (
                <label className={`auto-row${enabled ? ' is-on' : ''}`} key={recipe.id}>
                  <span className="formula-chip formula-chip--sm">{recipe.formula}</span>
                  <span className="auto-row__name">{recipe.name}</span>
                  <button
                    type="button"
                    className={`switch${enabled ? ' is-on' : ''}`}
                    onClick={() => onToggleAuto(recipe.id)}
                    aria-pressed={enabled}
                    aria-label={`Автосинтез: ${recipe.name}`}
                  >
                    <span />
                  </button>
                </label>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
