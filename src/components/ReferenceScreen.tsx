import { useState } from 'react'
import { CHAPTERS } from '../data/chapters'
import { RECIPES } from '../data/recipes'
import {
  FORMULA_ROWS,
  FUNCTIONAL_GROUPS,
  NAMED_REACTIONS,
} from '../data/reference'
import { itemName } from '../game/logic'
import { money } from '../game/format'
import type { GameState } from '../game/types'
import { ConditionChips } from './Reaction'
import { ArrowLeftIcon, ArrowRightIcon, BookIcon, CheckIcon, LockIcon } from './Icons'

interface ReferenceScreenProps {
  state: GameState
}

type Mode = 'reactions' | 'named' | 'cheatsheet' | 'cards' | 'journal'

export function ReferenceScreen({ state }: ReferenceScreenProps) {
  const [mode, setMode] = useState<Mode>('reactions')
  const [query, setQuery] = useState('')
  const [chapterFilter, setChapterFilter] = useState<number | 'all'>('all')
  const [deck] = useState(() =>
    [...RECIPES].sort(() => Math.random() - 0.5),
  )
  const [cardIndex, setCardIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const currentCard = deck[cardIndex % deck.length]
  const moveCard = (direction: number) => {
    setFlipped(false)
    setCardIndex((value) => (value + direction + deck.length) % deck.length)
  }

  const search = query.trim().toLowerCase()
  const matches = (text: string) => !search || text.toLowerCase().includes(search)

  const reactions = RECIPES.filter((recipe) => {
    if (chapterFilter !== 'all' && recipe.chapter !== chapterFilter) return false
    const haystack = [
      recipe.name,
      recipe.formula,
      recipe.equation,
      recipe.namedReaction,
      recipe.note,
      ...recipe.inputs.map((input) => itemName(input.item)),
      ...recipe.byproducts,
    ].join(' ')
    return matches(haystack)
  })

  const named = NAMED_REACTIONS.filter((reaction) =>
    matches(
      `${reaction.name} ${reaction.essence} ${reaction.conditions} ${reaction.example} ${reaction.byproducts}`,
    ),
  )

  const groups = FUNCTIONAL_GROUPS.filter((group) =>
    matches(`${group.name} ${group.formula} ${group.className} ${group.example}`),
  )
  const formulas = FORMULA_ROWS.filter((row) =>
    matches(`${row.className} ${row.formula} ${row.example}`),
  )

  return (
    <section className="screen screen--reference">
      <header className="screen-head">
        <span className="eyebrow">Шпаргалка лаборанта</span>
        <h1>Справочник</h1>
        <p>
          Все реакции, условия, побочные продукты и именные реакции. Сюда можно подсмотреть,
          но собрать реакцию на стенде придётся самому.
        </p>
      </header>

      <input
        className="search-input"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Поиск: метан, этерификация, бензол, HCl…"
        aria-label="Поиск по справочнику"
      />

      <div className="segmented segmented--five" role="tablist" aria-label="Раздел справочника">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'reactions'}
          className={`segmented__btn${mode === 'reactions' ? ' is-active' : ''}`}
          onClick={() => setMode('reactions')}
        >
          Реакции
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'named'}
          className={`segmented__btn${mode === 'named' ? ' is-active' : ''}`}
          onClick={() => setMode('named')}
        >
          Именные
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'cheatsheet'}
          className={`segmented__btn${mode === 'cheatsheet' ? ' is-active' : ''}`}
          onClick={() => setMode('cheatsheet')}
        >
          Шпаргалка
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'cards'}
          className={`segmented__btn${mode === 'cards' ? ' is-active' : ''}`}
          onClick={() => setMode('cards')}
        >
          Карточки
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'journal'}
          className={`segmented__btn${mode === 'journal' ? ' is-active' : ''}`}
          onClick={() => setMode('journal')}
        >
          Журнал
        </button>
      </div>

      {mode === 'reactions' && (
        <>
          <div className="chip-row" role="tablist" aria-label="Фильтр по главам">
            <button
              type="button"
              className={`chip${chapterFilter === 'all' ? ' is-active' : ''}`}
              onClick={() => setChapterFilter('all')}
            >
              Все
            </button>
            {CHAPTERS.map((chapter) => (
              <button
                key={chapter.id}
                type="button"
                className={`chip${chapterFilter === chapter.id ? ' is-active' : ''}`}
                onClick={() => setChapterFilter(chapter.id)}
              >
                Глава {chapter.id}
              </button>
            ))}
          </div>

          {reactions.length === 0 ? (
            <div className="empty">
              <p className="empty__title">Ничего не найдено</p>
              <span className="empty__text">Попробуй другое название или формулу.</span>
            </div>
          ) : (
            <div className="reference-list">
              {reactions.map((recipe) => {
                const done = (state.synthesized[recipe.id] ?? 0) > 0
                return (
                  <article className="reference-card" key={recipe.id}>
                    <header className="reference-card__head">
                      <span className="formula-chip">{recipe.formula}</span>
                      <div className="reference-card__title">
                        <h3>{recipe.name}</h3>
                        <span>
                          Глава {recipe.chapter} · {recipe.namedReaction}
                        </span>
                      </div>
                      <span className={`reference-card__status${done ? ' is-done' : ''}`}>
                        {done ? <CheckIcon size={12} /> : <LockIcon size={12} />}
                        {done ? 'синтезировано' : 'не синтезировано'}
                      </span>
                    </header>

                    <p className="reference-card__equation">{recipe.equation}</p>

                    <ConditionChips state={state} conditions={recipe.conditions} />

                    <div className="reference-card__meta">
                      <span>
                        <b>Побочные продукты:</b>{' '}
                        {recipe.byproducts.length > 0 ? recipe.byproducts.join(', ') : 'нет'}
                      </span>
                      <span>
                        <b>Время:</b> {recipe.duration} с
                      </span>
                    </div>

                    <p className="reference-card__note">{recipe.note}</p>
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}

      {mode === 'named' && (
        <div className="reference-list">
          {named.length === 0 ? (
            <div className="empty">
              <p className="empty__title">Ничего не найдено</p>
              <span className="empty__text">Попробуй другое название реакции.</span>
            </div>
          ) : (
            named.map((reaction) => (
              <article className="reference-card" key={reaction.name}>
                <header className="reference-card__head">
                  <span className="named-badge">
                    <BookIcon size={15} />
                  </span>
                  <div className="reference-card__title">
                    <h3>{reaction.name}</h3>
                    <span>
                      Глава {reaction.chapter}
                      {reaction.scientists ? ` · ${reaction.scientists}` : ''}
                    </span>
                  </div>
                </header>
                <p className="reference-card__note">{reaction.essence}</p>
                <div className="named-details">
                  <span>
                    <b>Условия:</b> {reaction.conditions}
                  </span>
                  <span>
                    <b>Побочные продукты:</b> {reaction.byproducts}
                  </span>
                </div>
                <p className="reference-card__equation">{reaction.example}</p>
              </article>
            ))
          )}
        </div>
      )}

      {mode === 'cheatsheet' && (
        <div className="reference-list">
          <article className="reference-card">
            <h3 className="cheat-title">Функциональные группы</h3>
            <div className="cheat-table">
              {groups.map((group) => (
                <div className="cheat-row" key={group.name}>
                  <span className="formula-chip formula-chip--sm">{group.formula}</span>
                  <div>
                    <b>{group.name}</b>
                    <small>
                      {group.className} · пример: {group.example}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="reference-card">
            <h3 className="cheat-title">Общие формулы классов</h3>
            <div className="cheat-table">
              {formulas.map((row) => (
                <div className="cheat-row" key={row.className}>
                  <span className="formula-chip formula-chip--sm">{row.formula}</span>
                  <div>
                    <b>{row.className}</b>
                    <small>{row.example}</small>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="reference-card">
            <h3 className="cheat-title">Правила, которые спрашивают</h3>
            <ul className="cheat-rules">
              <li>
                <b>Правило Марковникова:</b> при присоединении HX к алкену водород идёт к
                более гидрированному атому углерода.
              </li>
              <li>
                <b>Дегидратация этанола:</b> 140 °C — диэтиловый эфир, 170 °C — этен.
              </li>
              <li>
                <b>Этерификация:</b> кислота + спирт ⇄ сложный эфир + вода, катализатор H₂SO₄.
              </li>
              <li>
                <b>Реакция Зинина:</b> нитробензол + водород → анилин + вода.
              </li>
              <li>
                <b>Хлорирование алканов:</b> инициируется светом, побочный продукт — HCl.
              </li>
            </ul>
          </article>
        </div>
      )}

      {mode === 'cards' && currentCard && (
        <div className="flashcard-wrap">
          <article
            className={`flashcard${flipped ? ' is-flipped' : ''}`}
            onClick={() => setFlipped((value) => !value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                setFlipped((value) => !value)
              }
            }}
            tabIndex={0}
            role="button"
            aria-label="Перевернуть карточку"
          >
            {!flipped ? (
              <>
                <span className="eyebrow">
                  Карточка {cardIndex + 1} из {deck.length}
                </span>
                <h3>Как получить: {currentCard.name}?</h3>
                <p>
                  {currentCard.formula} · {currentCard.namedReaction}
                </p>
                <span className="flashcard__hint">Нажми, чтобы перевернуть</span>
              </>
            ) : (
              <>
                <span className="eyebrow">Ответ</span>
                <p className="reference-card__equation">{currentCard.equation}</p>
                <ConditionChips state={state} conditions={currentCard.conditions} />
                <p className="reference-card__meta">
                  <span>
                    <b>Побочные продукты:</b>{' '}
                    {currentCard.byproducts.length > 0
                      ? currentCard.byproducts.join(', ')
                      : 'нет'}
                  </span>
                </p>
                <span className="flashcard__hint">Нажми, чтобы вернуться к вопросу</span>
              </>
            )}
          </article>
          <div className="flashcard-nav">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => moveCard(-1)}>
              <ArrowLeftIcon size={15} />
              Раньше
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => moveCard(1)}>
              Дальше
              <ArrowRightIcon size={15} />
            </button>
          </div>
        </div>
      )}

      {mode === 'journal' && (
        <div className="reference-list">
          {RECIPES.map((recipe) => {
            const count = state.synthesized[recipe.id] ?? 0
            return (
              <article className="reference-card" key={recipe.id}>
                <header className="reference-card__head">
                  <span className="formula-chip">{recipe.formula}</span>
                  <div className="reference-card__title">
                    <h3>{recipe.name}</h3>
                    <span>
                      Глава {recipe.chapter} · {recipe.namedReaction}
                    </span>
                  </div>
                  <span className={`reference-card__status${count > 0 ? ' is-done' : ''}`}>
                    {count > 0 ? <CheckIcon size={12} /> : <LockIcon size={12} />}
                    {count > 0 ? `×${count}` : 'не открыто'}
                  </span>
                </header>
                <p className="reference-card__note">{recipe.note}</p>
                <div className="reference-card__meta">
                  <span>
                    <b>Цена:</b> {money(recipe.sell)}
                  </span>
                  <span>
                    <b>Уравнение:</b> {recipe.equation}
                  </span>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
