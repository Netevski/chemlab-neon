import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CHAPTERS, type Chapter } from '../data/chapters'
import { RECIPES } from '../data/recipes'
import type { GameState } from '../game/types'
import { fmt, money, plural } from '../game/format'
import { AtomMark, CheckIcon, SparkIcon } from './Icons'

interface ModalProps {
  open: boolean
  onClose: () => void
  label: string
  dismissible?: boolean
  children: ReactNode
}

export function Modal({ open, onClose, label, dismissible = true, children }: ModalProps) {
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && dismissible) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open, dismissible, onClose])

  if (!open) return null

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (dismissible && event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>,
    document.body,
  )
}

interface IntroModalProps {
  open: boolean
  onClose: () => void
}

export function IntroModal({ open, onClose }: IntroModalProps) {
  return (
    <Modal open={open} onClose={onClose} label="Как играть">
      <div className="intro">
        <div className="intro__badge">
          <AtomMark size={38} />
        </div>
        <span className="eyebrow">Добро пожаловать в лабораторию</span>
        <h2 className="modal__title">Смена начинается</h2>
        <p className="modal__text">
          Ты — лаборант неоновой лаборатории. Здесь не получится нажать одну кнопку:
          реакцию нужно собрать самому, как в уравнении из справочника.
        </p>

        <ol className="intro__steps">
          <li>
            <span className="intro__num">01</span>
            <div>
              <b>Собери реакцию</b>
              <small>
                Добавь реагенты в колбу и выставь условия: нагрев, катализатор, УФ, давление.
              </small>
            </div>
          </li>
          <li>
            <span className="intro__num">02</span>
            <div>
              <b>Дождись результата</b>
              <small>
                У каждой реакции есть таймер. Можно уйти на другие экраны — процесс не
                остановится.
              </small>
            </div>
          </li>
          <li>
            <span className="intro__num">03</span>
            <div>
              <b>Продавай и закрывай заказы</b>
              <small>
                Три контракта висят одновременно и платят в 2–3 раза дороже рынка.
              </small>
            </div>
          </li>
          <li>
            <span className="intro__num">04</span>
            <div>
              <b>Открывай главы</b>
              <small>
                Следующая глава открывается, когда синтезированы все вещества текущей.
              </small>
            </div>
          </li>
        </ol>

        <div className="intro__hint">
          Справочник доступен в любой момент: реакции, условия, побочные продукты и именные
          реакции. Прогресс сохраняется на устройстве.
        </div>

        <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
          Начать смену
        </button>
      </div>
    </Modal>
  )
}

interface LevelUpModalProps {
  chapter: Chapter | null
  onClose: () => void
}

export function LevelUpModal({ chapter, onClose }: LevelUpModalProps) {
  const recipes = chapter ? RECIPES.filter((recipe) => recipe.chapter === chapter.id) : []

  return (
    <Modal open={chapter !== null} onClose={onClose} label="Новая глава" dismissible={false}>
      {chapter && (
        <div className="levelup">
          <div className="levelup__icon">
            <SparkIcon size={30} />
          </div>
          <span className="eyebrow">Глава {chapter.id} открыта</span>
          <h2 className="modal__title">{chapter.title}</h2>
          <p className="modal__text">
            Все вещества предыдущей главы синтезированы. Новые вещества открылись в
            справочнике — проверь условия и докупи недостающее оборудование.
          </p>

          <div className="levelup__list">
            <span className="levelup__label">Новые вещества</span>
            {recipes.map((recipe) => (
              <div className="levelup__item" key={recipe.id}>
                <span className="formula-chip formula-chip--sm">{recipe.formula}</span>
                <span>{recipe.name}</span>
                <span className="levelup__price">{money(recipe.sell)}</span>
              </div>
            ))}
          </div>

          <div className="levelup__goal">
            Синтезируй все {recipes.length} веществ, чтобы открыть следующую главу.
          </div>

          <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
            К работе
          </button>
        </div>
      )}
    </Modal>
  )
}

interface VictoryModalProps {
  open: boolean
  state: GameState
  onClose: () => void
}

export function VictoryModal({ open, state, onClose }: VictoryModalProps) {
  const revenue = state.salesEarned + state.orderEarned
  return (
    <Modal open={open} onClose={onClose} label="Курс пройден" dismissible={false}>
      <div className="victory">
        <div className="victory__icon">
          <CheckIcon size={30} />
        </div>
        <span className="eyebrow">Все {CHAPTERS.length} глав закрыты</span>
        <h2 className="modal__title">Курс пройден</h2>
        <p className="modal__text">
          Ты синтезировал всю органику 10 класса: от метана до полимеров. Лаборатория
          работает на полную мощность, а автоматизация больше не требует оператора.
        </p>

        <div className="victory__stats">
          <div>
            <b>{fmt(revenue)} ₽</b>
            <span>выручка</span>
          </div>
          <div>
            <b>{state.crafted}</b>
            <span>{plural(state.crafted, 'синтез', 'синтеза', 'синтезов')}</span>
          </div>
          <div>
            <b>{state.ordersFilled}</b>
            <span>заказов</span>
          </div>
        </div>

        <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
          Продолжить эксперименты
        </button>
      </div>
    </Modal>
  )
}
