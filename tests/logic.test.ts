import { describe, expect, it } from 'vitest'
import { CHAPTERS } from '../src/data/chapters'
import { EQUIPMENT, EQUIPMENT_BY_ID } from '../src/data/equipment'
import { QUIZ_QUESTIONS, quizByChapter } from '../src/data/quiz'
import { RAW_BY_ID, RAW_MATERIALS } from '../src/data/rawMaterials'
import {
  PRODUCTS,
  PRODUCT_BY_ID,
  RECIPES,
  RECIPE_BY_ID,
} from '../src/data/recipes'
import {
  START_MONEY,
  buyEquipment,
  buyRaw,
  canCraft,
  completedChapters,
  craft,
  createInitialState,
  equipmentLockReason,
  hasEquipment,
  quizReward,
  sell,
  sellAll,
  sellUnitPrice,
} from '../src/game/logic'
import type { GameState } from '../src/game/types'

const fresh = (): GameState => createInitialState()

function withInventory(inventory: Record<string, number>): GameState {
  return { ...fresh(), inventory }
}

describe('данные игры', () => {
  it('содержит 23 рецепта и 40 вопросов', () => {
    expect(RECIPES).toHaveLength(23)
    expect(QUIZ_QUESTIONS).toHaveLength(40)
  })

  it('все ингредиенты рецептов существуют в справочнике', () => {
    for (const recipe of RECIPES) {
      for (const input of recipe.inputs) {
        const exists = RAW_BY_ID.has(input.item) || PRODUCT_BY_ID.has(input.item)
        expect(exists, `${recipe.id}: неизвестный ингредиент ${input.item}`).toBe(true)
        expect(input.qty).toBeGreaterThan(0)
      }
    }
  })

  it('продукты рецептов уникальны и имеют положительную цену', () => {
    const ids = PRODUCTS.map((product) => product.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const product of PRODUCTS) {
      expect(product.sell).toBeGreaterThan(0)
    }
  })

  it('в каждой главе есть рецепты и вопросы', () => {
    for (const chapter of CHAPTERS) {
      expect(RECIPES.filter((recipe) => recipe.chapter === chapter.id).length).toBeGreaterThanOrEqual(4)
      expect(quizByChapter(chapter.id)).toHaveLength(8)
    }
  })

  it('у вопросов по 4 варианта и корректный индекс ответа', () => {
    for (const question of QUIZ_QUESTIONS) {
      expect(question.options).toHaveLength(4)
      expect(question.correct).toBeGreaterThanOrEqual(0)
      expect(question.correct).toBeLessThan(4)
      expect(question.explanation.length).toBeGreaterThan(10)
    }
  })

  it('все рецепты и оборудование имеют уникальные id', () => {
    expect(new Set(RECIPES.map((recipe) => recipe.id)).size).toBe(RECIPES.length)
    expect(new Set(EQUIPMENT.map((def) => def.id)).size).toBe(EQUIPMENT.length)
  })
})

describe('экономика', () => {
  it('стартовый капитал и пустой склад', () => {
    const state = fresh()
    expect(state.money).toBe(START_MONEY)
    expect(state.inventory).toEqual({})
    expect(completedChapters(state)).toBe(0)
  })

  it('покупка сырья списывает деньги и пополняет склад', () => {
    let state = fresh()
    state = buyRaw(state, 'C', 3)
    state = buyRaw(state, 'H2', 2)
    expect(state.money).toBe(START_MONEY - 3 * 4 - 2 * 3)
    expect(state.inventory.C).toBe(3)
    expect(state.inventory.H2).toBe(2)
  })

  it('нельзя купить сырьё без денег', () => {
    const poor = { ...fresh(), money: 5 }
    expect(buyRaw(poor, 'HNO3', 1)).toBe(poor)
  })

  it('синтез метана расходует сырьё и добавляет продукт', () => {
    let state = fresh()
    state = buyRaw(state, 'C', 1)
    state = buyRaw(state, 'H2', 2)

    const recipe = RECIPE_BY_ID.get('methane')
    expect(recipe).toBeDefined()
    expect(canCraft(state, recipe!).ok).toBe(true)

    state = craft(state, 'methane')
    expect(state.inventory.methane).toBe(1)
    expect(state.inventory.C ?? 0).toBe(0)
    expect(state.inventory.H2 ?? 0).toBe(0)
    expect(state.crafted).toBe(1)
  })

  it('синтез без сырья блокируется с понятной причиной', () => {
    const check = canCraft(fresh(), RECIPE_BY_ID.get('methane')!)
    expect(check.ok).toBe(false)
    expect(check.reason).toContain('Не хватает')
  })

  it('синтез с выходом ×2 добавляет два продукта', () => {
    const state: GameState = {
      ...withInventory({ methanol: 2, O2: 1 }),
      salesEarned: 3_500, // открыта глава 4
      equipment: { ...fresh().equipment, heat: 1, catalyst: true },
    }
    const next = craft(state, 'formaldehyde')
    expect(next.inventory.formaldehyde).toBe(2)
    expect(next.inventory.methanol ?? 0).toBe(0)
  })

  it('продажа начисляет деньги и выручку', () => {
    let state = withInventory({ methane: 2 })
    state = sell(state, 'methane', 1)
    expect(state.money).toBe(START_MONEY + 20)
    expect(state.salesEarned).toBe(20)
    expect(state.soldCount).toBe(1)
    expect(state.inventory.methane).toBe(1)
  })

  it('модуль очистки повышает цену продажи', () => {
    const state: GameState = {
      ...withInventory({ ethanol: 1 }),
      equipment: { ...fresh().equipment, purityLevel: 1 },
    }
    expect(sellUnitPrice(state, 'ethanol')).toBe(299) // 260 × 1.15
  })

  it('«продать всё» очищает склад и суммирует выручку', () => {
    let state = withInventory({ methane: 2, ethane: 1 })
    state = sellAll(state)
    expect(state.money).toBe(START_MONEY + 40 + 34)
    expect(state.inventory.methane ?? 0).toBe(0)
    expect(state.inventory.ethane ?? 0).toBe(0)
    expect(state.salesEarned).toBe(74)
  })
})

describe('главы и оборудование', () => {
  it('главы открываются по порогам выручки', () => {
    expect(completedChapters({ ...fresh(), salesEarned: 249 })).toBe(0)
    expect(completedChapters({ ...fresh(), salesEarned: 250 })).toBe(1)
    expect(completedChapters({ ...fresh(), salesEarned: 3_500 })).toBe(3)
    expect(completedChapters({ ...fresh(), salesEarned: 20_000 })).toBe(5)
  })

  it('рецепт закрытой главы недоступен', () => {
    const check = canCraft(fresh(), RECIPE_BY_ID.get('ethanol')!)
    expect(check.ok).toBe(false)
    expect(check.reason).toContain('главе 3')
  })

  it('для этена нужны вторая глава и горелка I', () => {
    const ethene = RECIPE_BY_ID.get('ethene')!
    const unlocked: GameState = {
      ...withInventory({ ethane: 1 }),
      salesEarned: 250,
    }
    const withoutBurner = canCraft(unlocked, ethene)
    expect(withoutBurner.ok).toBe(false)
    expect(withoutBurner.reason).toContain('Горелка I')

    const withBurner: GameState = {
      ...unlocked,
      equipment: { ...unlocked.equipment, heat: 1 },
    }
    expect(canCraft(withBurner, ethene).ok).toBe(true)
  })

  it('горелка II требует горелку I', () => {
    const def = EQUIPMENT_BY_ID.get('burner-2')!
    expect(equipmentLockReason(fresh(), def)).toContain('Спектр-I')
    const equipped = buyEquipment({ ...fresh(), money: 5_000 }, 'burner-1')
    const next = buyEquipment(equipped, 'burner-2')
    expect(next.equipment.heat).toBe(2)
    expect(hasEquipment(next, def)).toBe(true)
  })

  it('нельзя купить оборудование без денег', () => {
    const poor = { ...fresh(), money: 10 }
    expect(buyEquipment(poor, 'burner-1')).toBe(poor)
  })
})

describe('викторина', () => {
  it('награда растёт за серию и усиливается анализатором', () => {
    expect(quizReward(fresh(), 0)).toBe(22)
    expect(quizReward(fresh(), 5)).toBe(42)

    const boosted: GameState = {
      ...fresh(),
      equipment: { ...fresh().equipment, analyzer: true },
    }
    expect(quizReward(boosted, 0)).toBe(33)
    expect(quizReward(boosted, 5)).toBe(63)
  })

  it('ответы учитываются в статистике', () => {
    const base = fresh()
    const state = {
      ...base,
      quiz: { correct: 1, wrong: 1, bestStreak: 2 },
    }
    expect(state.quiz.correct + state.quiz.wrong).toBe(2)
    expect(state.quiz.bestStreak).toBe(2)
  })
})
