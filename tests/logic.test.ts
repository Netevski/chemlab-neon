import { describe, expect, it } from 'vitest'
import { CHAPTERS } from '../src/data/chapters'
import { EQUIPMENT, EQUIPMENT_BY_ID, INITIAL_EQUIPMENT } from '../src/data/equipment'
import { QUIZ_QUESTIONS, quizByChapter } from '../src/data/quiz'
import { RAW_BY_ID } from '../src/data/rawMaterials'
import { PRODUCTS, PRODUCT_BY_ID, RECIPES, RECIPE_BY_ID } from '../src/data/recipes'
import {
  ORDER_SLOTS,
  START_MONEY,
  availableRecipes,
  buyEquipment,
  canAutomate,
  chapterComplete,
  completedChapters,
  createInitialState,
  evaluateMix,
  fulfillOrder,
  quizReward,
  sell,
  sellUnitPrice,
  startSynthesis,
  tick,
  toggleAuto,
  unlockedChapterCount,
} from '../src/game/logic'
import type { Conditions, GameState } from '../src/game/types'

const conditions = (patch: Partial<Conditions> = {}): Conditions => ({
  heat: 0,
  catalyst: false,
  condenser: false,
  uv: false,
  pressure: false,
  ...patch,
})

const fresh = (): GameState => createInitialState(1_000_000)

function withInventory(inventory: Record<string, number>): GameState {
  return { ...fresh(), inventory }
}

function synthesizeChapterOne(state: GameState): GameState {
  const synthesized = { ...state.synthesized }
  for (const recipe of RECIPES.filter((item) => item.chapter === 1)) {
    synthesized[recipe.id] = 1
  }
  return { ...state, synthesized }
}

describe('контент', () => {
  it('содержит 24 реакции и 50 вопросов', () => {
    expect(RECIPES).toHaveLength(24)
    expect(QUIZ_QUESTIONS).toHaveLength(50)
  })

  it('все ингредиенты существуют, продукты уникальны', () => {
    for (const recipe of RECIPES) {
      for (const input of recipe.inputs) {
        const exists = RAW_BY_ID.has(input.item) || PRODUCT_BY_ID.has(input.item)
        expect(exists, `${recipe.id}: неизвестный ингредиент ${input.item}`).toBe(true)
        expect(input.qty).toBeGreaterThan(0)
      }
      expect(recipe.duration).toBeGreaterThanOrEqual(5)
      expect(recipe.duration).toBeLessThanOrEqual(30)
      expect(recipe.namedReaction.length).toBeGreaterThan(3)
    }
    const ids = PRODUCTS.map((product) => product.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('в каждой главе есть вещества и по 10 вопросов', () => {
    for (const chapter of CHAPTERS) {
      expect(RECIPES.filter((recipe) => recipe.chapter === chapter.id).length).toBeGreaterThanOrEqual(4)
      expect(quizByChapter(chapter.id)).toHaveLength(10)
    }
  })

  it('у вопросов по четыре варианта и корректный индекс', () => {
    for (const question of QUIZ_QUESTIONS) {
      expect(question.options).toHaveLength(4)
      expect(question.correct).toBeGreaterThanOrEqual(0)
      expect(question.correct).toBeLessThan(4)
      expect(question.explanation.length).toBeGreaterThan(10)
    }
  })

  it('газовая установка установлена на старте, остальное — нет', () => {
    expect(EQUIPMENT).toHaveLength(12)
    expect(INITIAL_EQUIPMENT.gasGenerator).toBe(true)
    expect(INITIAL_EQUIPMENT.burner).toBe(false)
    expect(EQUIPMENT_BY_ID.get('gasGenerator')?.cost).toBe(0)
  })
})

describe('стартовое состояние', () => {
  it('деньги, оборудование и три заказа', () => {
    const state = fresh()
    expect(state.money).toBe(START_MONEY)
    expect(state.orders).toHaveLength(ORDER_SLOTS)
    expect(state.equipment.gasGenerator).toBe(true)
    expect(state.active).toBeNull()
    expect(completedChapters(state)).toBe(0)
    expect(unlockedChapterCount(state)).toBe(1)
  })

  it('стартовые заказы можно выполнить на газовой установке', () => {
    const state = fresh()
    for (const order of state.orders) {
      const recipe = RECIPES.find((item) => item.output.item === order.itemId)
      expect(recipe).toBeDefined()
      expect(recipe?.chapter).toBe(1)
      expect(recipe?.conditions.heat).toBe(0)
      expect(recipe?.conditions.uv).toBe(false)
      expect(order.reward).toBeGreaterThanOrEqual(
        Math.round((PRODUCT_BY_ID.get(order.itemId)?.sell ?? 0) * order.qty * 2),
      )
    }
  })
})

describe('ручной синтез', () => {
  it('метан собирается из C + 2H₂ без особых условий', () => {
    const state = withInventory({ C: 1, H2: 2 })
    const result = evaluateMix(state, { C: 1, H2: 2 }, conditions())
    expect(result.status).toBe('ok')
    if (result.status === 'ok') expect(result.recipe.id).toBe('methane')
  })

  it('неверные коэффициенты не считаются реакцией', () => {
    const state = withInventory({ C: 2, H2: 2 })
    const result = evaluateMix(state, { C: 2, H2: 2 }, conditions())
    expect(result.status).toBe('unknown')
  })

  it('те же вещества при других условиях — другая реакция', () => {
    const state = withInventory({ C: 1, H2: 2 })
    const result = evaluateMix(state, { C: 1, H2: 2 }, conditions({ heat: 1 }))
    expect(result.status).toBe('wrong-conditions')
  })

  it('закрытая глава не даёт синтезировать вещество', () => {
    const state = withInventory({ ethane: 1 })
    const result = evaluateMix(state, { ethane: 1 }, conditions({ heat: 2, catalyst: true }))
    expect(result.status).toBe('locked')
  })

  it('без УФ-лампы хлорирование не запускается', () => {
    const state = withInventory({ methane: 1, Cl2: 1 })
    const result = evaluateMix(state, { methane: 1, Cl2: 1 }, conditions({ uv: true }))
    expect(result.status).toBe('missing-equipment')
    if (result.status === 'missing-equipment') {
      expect(result.missing.join(' ')).toContain('УФ')
    }
  })

  it('синтез идёт по таймеру, продукт появляется только в конце', () => {
    let state = withInventory({ C: 1, H2: 2 })
    state = startSynthesis(state, { C: 1, H2: 2 }, conditions(), 10_000)
    expect(state.active).not.toBeNull()
    expect(state.active?.endsAt).toBe(16_000)
    expect(state.inventory.methane ?? 0).toBe(0)
    expect(state.inventory.C ?? 0).toBe(0)

    const early = tick(state, 12_000)
    expect(early.inventory.methane ?? 0).toBe(0)

    const done = tick(early, 16_000)
    expect(done.active).toBeNull()
    expect(done.inventory.methane).toBe(1)
    expect(done.synthesized.methane).toBe(1)
    expect(done.crafted).toBe(1)
  })

  it('нельзя запустить второй синтез, пока идёт первый', () => {
    let state = withInventory({ C: 2, H2: 4 })
    state = startSynthesis(state, { C: 1, H2: 2 }, conditions(), 10_000)
    const result = evaluateMix(state, { C: 1, H2: 2 }, conditions())
    expect(result.status).toBe('busy')
  })
})

describe('главы и прогресс', () => {
  it('следующая глава открывается только после всех веществ текущей', () => {
    const base = fresh()
    expect(chapterComplete(base, 1)).toBe(false)
    expect(unlockedChapterCount(base)).toBe(1)

    const partial = { ...base, synthesized: { methane: 1, ethane: 1 } }
    expect(unlockedChapterCount(partial)).toBe(1)

    const complete = synthesizeChapterOne(base)
    expect(chapterComplete(complete, 1)).toBe(true)
    expect(completedChapters(complete)).toBe(1)
    expect(unlockedChapterCount(complete)).toBe(2)
  })

  it('рецепты новой главы появляются в доступных', () => {
    const state: GameState = {
      ...synthesizeChapterOne(fresh()),
      equipment: {
        ...INITIAL_EQUIPMENT,
        burner: true,
        bunsen: true,
        catalyst: true,
      },
    }
    const available = availableRecipes(state).map((recipe) => recipe.id)
    expect(available).toContain('ethene')
  })
})

describe('заказы', () => {
  it('выполнение заказа списывает товар, платит и выдаёт новый', () => {
    const base = fresh()
    const order = base.orders[0]
    const state = { ...base, inventory: { [order.itemId]: order.qty } }
    const next = fulfillOrder(state, order.id)

    expect(next.money).toBe(base.money + order.reward)
    expect(next.orders).toHaveLength(ORDER_SLOTS)
    expect(next.ordersFilled).toBe(1)
    expect(next.inventory[order.itemId]).toBe(0)
    expect(next.orders.find((item) => item.id === order.id)).toBeUndefined()
  })

  it('нельзя сдать заказ без нужного количества', () => {
    const base = fresh()
    const order = base.orders[0]
    const state = { ...base, inventory: { [order.itemId]: order.qty - 1 } }
    const next = fulfillOrder(state, order.id)
    expect(next).toBe(state)
  })
})

describe('оборудование и цены', () => {
  it('спиртовка покупается и открывает нагрев I', () => {
    const state = { ...fresh(), money: 500 }
    const next = buyEquipment(state, 'burner')
    expect(next.equipment.burner).toBe(true)
    expect(next.money).toBe(300)
  })

  it('горелка Бунзена требует спиртовку', () => {
    const rich = { ...fresh(), money: 5_000 }
    const withoutBurner = buyEquipment(rich, 'bunsen')
    expect(withoutBurner.equipment.bunsen).toBe(false)
    const withBurner = buyEquipment(buyEquipment(rich, 'burner'), 'bunsen')
    expect(withBurner.equipment.bunsen).toBe(true)
  })

  it('очистка повышает цену продажи', () => {
    const state: GameState = {
      ...withInventory({ ethanol: 1 }),
      equipment: { ...INITIAL_EQUIPMENT, distiller: true },
    }
    expect(sellUnitPrice(state, 'ethanol')).toBe(196) // 170 × 1.15
    const sold = sell(state, 'ethanol', 1)
    expect(sold.money).toBe(START_MONEY + 196)
  })
})

describe('автоматизация', () => {
  it('проточный реактор автоматизирует базовые вещества', () => {
    const state: GameState = {
      ...fresh(),
      money: 1_000,
      equipment: { ...INITIAL_EQUIPMENT, flowReactor: true },
    }
    const enabled = toggleAuto(state, 'methane', 10_000)
    expect(enabled.auto.current?.recipeId).toBe('methane')
    expect(enabled.money).toBeLessThan(1_000)

    const disabled = toggleAuto(enabled, 'methane', 10_000)
    const done = tick(disabled, 16_000)
    expect(done.inventory.methane).toBe(1)
    expect(done.synthesized.methane).toBe(1)
    expect(done.auto.current).toBeNull()
  })

  it('проточный реактор не берёт сложные реакции', () => {
    const state: GameState = {
      ...fresh(),
      equipment: { ...INITIAL_EQUIPMENT, flowReactor: true, uv: true },
    }
    expect(canAutomate(state, RECIPE_BY_ID.get('chloromethane')!)).toBe(false)
  })

  it('роботизированная линия автоматизирует любые доступные реакции', () => {
    const state: GameState = {
      ...synthesizeChapterOne(fresh()),
      equipment: {
        ...INITIAL_EQUIPMENT,
        roboticLine: true,
        burner: true,
        bunsen: true,
        catalyst: true,
      },
    }
    expect(canAutomate(state, RECIPE_BY_ID.get('ethene')!)).toBe(true)
  })
})

describe('викторина', () => {
  it('награда растёт за серию, хроматограф даёт +50%', () => {
    expect(quizReward(fresh(), 0)).toBe(22)
    expect(quizReward(fresh(), 5)).toBe(42)

    const boosted: GameState = {
      ...fresh(),
      equipment: { ...INITIAL_EQUIPMENT, chromatograph: true },
    }
    expect(quizReward(boosted, 0)).toBe(33)
    expect(quizReward(boosted, 5)).toBe(63)
  })
})
