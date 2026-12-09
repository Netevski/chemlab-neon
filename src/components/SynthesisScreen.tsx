import { useState, type CSSProperties } from 'react'
import { CHAPTERS } from '../data/chapters'
import { HEAT_LABELS } from '../data/equipment'
import { RECIPES, type Recipe } from '../data/recipes'
import {
  canCraft,
  currentChapter,
  isChapterUnlocked,
  itemName,
} from '../game/logic'
import { money } from '../game/format'
import type { GameState } from '../game/types'
import {
  CatalystIcon,
  FireIcon,
  LockIcon,
  SnowIcon,
} from './Icons'

interface SynthesisScreenProps {
  state: GameState
  onCraft: (recipeId: string) => void
}

type Filter = number | 'all'

interface RequirementChip {
  label: string
  met: boolean
  kind: 'heat' | 'catalyst' | 'condenser'
}

function requirementChips(recipe: Recipe, state: GameState): RequirementChip[] {
  const chips: RequirementChip[] = []
  if (recipe.requires.heat) {
    chips.push({
      label: `Нагрев ${HEAT_LABELS[recipe.requires.heat]}`,
      met: state.equipment.heat >= recipe.requires.heat,
      kind: 'heat',
    })
  }
  if (recipe.requires.catalyst) {
    chips.push({
      label: 'Катализатор',
      met: state.equipment.catalyst,
      kind: 'catalyst',
    })
  }
  if (recipe.requires.condenser) {
    chips.push({
      label: 'Холодильник',
      met: state.equipment.condenser,
      kind: 'condenser',
    })
  }
  return chips
}

function ReqIcon({ kind }: { kind: RequirementChip['kind'] }) {
  if (kind === 'heat') return <FireIcon size={13} />
  if (kind === 'catalyst') return <CatalystIcon size={13} />
  return <SnowIcon size={13} />
}

interface RecipeCardProps {
  recipe: Recipe
  state: GameState
  accent: string
  onCraft: (recipeId: string) => void
}

function RecipeCard({ recipe, state, accent, onCraft }: RecipeCardProps) {
  const check = canCraft(state, recipe)
  const locked = !isChapterUnlocked(state, recipe.chapter)
  const chips = requirementChips(recipe, state)
  const style = { '--accent': accent } as CSSProperties

  return (
    <article className={`recipe-card${locked ? ' is-locked' : ''}`} style={style}>
      <header className="recipe-card__head">
        <span className="formula-chip">{recipe.formula}</span>
        <div className="recipe-card__title">
          <h3>{recipe.name}</h3>
          <span>
            Глава {recipe.chapter}
            {recipe.output.qty > 1 ? ` · выход ×${recipe.output.qty}` : ''}
          </span>
        </div>
        <div className="recipe-card__price">
          {money(recipe.sell)}
          <small>/ шт</small>
        </div>
      </header>

      <p className="recipe-card__equation">{recipe.equation}</p>

      <div className="ingredients">
        {recipe.inputs.map((input) => {
          const have = state.inventory[input.item] ?? 0
          const enough = have >= input.qty
          return (
            <span
              key={input.item}
              className={`ingredient${enough ? ' is-ok' : ''}`}
              title={`${itemName(input.item)}: на складе ${have}, нужно ${input.qty}`}
            >
              {itemName(input.item)}
              <b>
                {have}/{input.qty}
              </b>
            </span>
          )
        })}
      </div>

      {chips.length > 0 && (
        <div className="reqs">
          {chips.map((chip) => (
            <span
              key={chip.label}
              className={`req${chip.met ? ' is-ok' : ' is-miss'}`}
            >
              <ReqIcon kind={chip.kind} />
              {chip.label}
            </span>
          ))}
        </div>
      )}

      <p className="recipe-card__note">{recipe.note}</p>

      {locked ? (
        <div className="recipe-card__status">
          <LockIcon size={15} />
          Откроется в главе {recipe.chapter}
        </div>
      ) : !check.ok ? (
        <div className="recipe-card__status recipe-card__status--warn">{check.reason}</div>
      ) : (
        <div className="recipe-card__status recipe-card__status--ready">Готово к синтезу</div>
      )}

      <button
        type="button"
        className="btn btn--primary btn--block"
        disabled={!check.ok}
        onClick={() => onCraft(recipe.id)}
      >
        {locked
          ? 'Заблокировано'
          : `Синтезировать${recipe.output.qty > 1 ? ` ×${recipe.output.qty}` : ''}`}
      </button>
    </article>
  )
}

export function SynthesisScreen({ state, onCraft }: SynthesisScreenProps) {
  const [filter, setFilter] = useState<Filter>(currentChapter(state).id)

  const groups = CHAPTERS.filter(
    (chapter) => filter === 'all' || chapter.id === filter,
  )

  return (
    <section className="screen screen--synthesis">
      <header className="screen-head">
        <span className="eyebrow">Производство</span>
        <h1>Синтез</h1>
        <p>
          Собери молекулу из сырья. Не хватает реагентов — загляни в магазин.
        </p>
      </header>

      <div className="chip-row" role="tablist" aria-label="Фильтр по главам">
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          className={`chip${filter === 'all' ? ' is-active' : ''}`}
          onClick={() => setFilter('all')}
        >
          Все
        </button>
        {CHAPTERS.map((chapter) => {
          const unlocked = isChapterUnlocked(state, chapter.id)
          return (
            <button
              key={chapter.id}
              type="button"
              role="tab"
              aria-selected={filter === chapter.id}
              className={`chip${filter === chapter.id ? ' is-active' : ''}`}
              disabled={!unlocked}
              onClick={() => setFilter(chapter.id)}
            >
              {!unlocked && <LockIcon size={12} />}
              Глава {chapter.id}
            </button>
          )
        })}
      </div>

      {groups.map((chapter) => {
        const recipes = RECIPES.filter((recipe) => recipe.chapter === chapter.id)
        const unlocked = isChapterUnlocked(state, chapter.id)
        const style = { '--accent': chapter.accent } as CSSProperties

        return (
          <section className="recipe-group" key={chapter.id} style={style}>
            <div className="recipe-group__head">
              <span className="recipe-group__code">{chapter.code}</span>
              <h2>{chapter.title}</h2>
              {!unlocked && (
                <span className="badge badge--muted">
                  <LockIcon size={12} />
                  Глава {chapter.id}
                </span>
              )}
            </div>
            <div className="recipe-grid">
              {recipes.map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  state={state}
                  accent={chapter.accent}
                  onCraft={onCraft}
                />
              ))}
            </div>
          </section>
        )
      })}
    </section>
  )
}
