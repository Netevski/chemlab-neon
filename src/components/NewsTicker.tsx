import { useMemo } from 'react'
import { EQUIPMENT } from '../data/equipment'
import { NEWS_FACTS } from '../data/news'
import { RECIPE_BY_ID } from '../data/recipes'
import {
  chapterRecipes,
  currentChapter,
  hasEquipment,
  itemName,
} from '../game/logic'
import type { GameState } from '../game/types'

interface NewsTickerProps {
  state: GameState
}

function buildTickerItems(state: GameState): string[] {
  const items: string[] = []
  if (state.marketEvent) items.push(state.marketEvent)

  const boosted = Object.entries(state.market)
    .filter(([, factor]) => factor > 1)
    .map(([itemId, factor]) => `${itemName(itemId)} ×${factor}`)
  if (boosted.length > 0) {
    items.push(`Рыночный спрос повышен: ${boosted.join(', ')}`)
  }

  const chapter = currentChapter(state)

  const activeNames = Object.values(state.reactions)
    .map((reaction) => RECIPE_BY_ID.get(reaction.recipeId)?.name)
    .filter(Boolean) as string[]
  if (activeNames.length > 0) {
    items.push(`В колбах сейчас кипит: ${activeNames.join(', ')}`)
  }

  const readyOrder = state.orders.find(
    (order) => (state.inventory[order.itemId] ?? 0) >= order.qty,
  )
  if (readyOrder) {
    items.push(
      `Заказ на ${itemName(readyOrder.itemId)} готов к сдаче — забери оплату в разделе «Заказы»`,
    )
  }

  const missing = chapterRecipes(chapter.id).find(
    (recipe) => (state.synthesized[recipe.id] ?? 0) === 0,
  )
  if (missing) {
    items.push(
      `Для главы ${chapter.id} ещё не синтезировано: ${missing.name} (${missing.formula}) — уравнение в справочнике`,
    )
  }

  const affordable = EQUIPMENT
    .filter((def) => !hasEquipment(state, def.id) && state.money >= def.cost)
    .sort((a, b) => a.cost - b.cost)[0]
  if (affordable && affordable.cost > 0) {
    items.push(`На стенде по карману: ${affordable.name}`)
  }

  const autoBuyCount = Object.keys(state.autoBuyTargets).length
  if (autoBuyCount > 0) {
    items.push(`Автозакупка активна по ${autoBuyCount} реагентам — запасы пополняются сами`)
  }

  items.push(...NEWS_FACTS)
  return items
}

export function NewsTicker({ state }: NewsTickerProps) {
  const items = useMemo(() => buildTickerItems(state), [state])

  return (
    <div className="news-ticker" aria-label="Новости лаборатории">
      <span className="news-ticker__label">Новости</span>
      <div className="news-ticker__viewport">
        <div className="news-ticker__track">
          {[0, 1].map((copy) => (
            <span className="news-ticker__chunk" key={copy} aria-hidden={copy === 1}>
              {items.map((item, index) => (
                <span className="news-ticker__item" key={`${copy}-${index}`}>
                  {item}
                  <span className="news-ticker__sep"> /// </span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
