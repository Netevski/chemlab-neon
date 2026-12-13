import { describe, expect, it } from 'vitest'
import { unlockedAchievements } from '../src/data/achievements'
import { CHAPTERS } from '../src/data/chapters'
import { EQUIPMENT, EQUIPMENT_BY_ID, INITIAL_EQUIPMENT } from '../src/data/equipment'
import { NEWS_FACTS } from '../src/data/news'
import { QUIZ_QUESTIONS, quizByChapter } from '../src/data/quiz'
import { RAW_BY_ID } from '../src/data/rawMaterials'
import { PRODUCTS, PRODUCT_BY_ID, RECIPES, RECIPE_BY_ID } from '../src/data/recipes'
import {
  DAILY_REWARD,
  ORDER_SLOTS,
  START_MONEY,
  applyAutoBuy,
  availableRecipes,
  buyEquipment,
  cancelSynthesis,
  canAutomate,
  chapterComplete,
  claimDaily,
  completedChapters,
  createInitialState,
  dailyComplete,
  durationFactor,
  evaluateMix,
  fulfillOrder,
  missingEquipment,
  mixHint,
  ownedFlaskCount,
  planFor,
  quizReward,
  reducer,
  rerollMarket,
  sell,
  sellUnitPrice,
  setAutoBuyTarget,
  startSynthesis,
  tick,
  todayKey,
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
  it('содержит 39 реакций, 7 глав и 70 вопросов', () => {
    expect(RECIPES).toHaveLength(39)
    expect(CHAPTERS).toHaveLength(7)
    expect(QUIZ_QUESTIONS).toHaveLength(70)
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
    expect(EQUIPMENT).toHaveLength(17)
    expect(NEWS_FACTS.length).toBeGreaterThanOrEqual(25)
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
    expect(state.reactions).toEqual({})
    expect(ownedFlaskCount(state)).toBe(1)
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
    expect(state.reactions[0]).toBeDefined()
    expect(state.reactions[0]?.endsAt).toBe(16_000)
    expect(state.inventory.methane ?? 0).toBe(0)
    expect(state.inventory.C ?? 0).toBe(0)

    const early = tick(state, 12_000)
    expect(early.inventory.methane ?? 0).toBe(0)

    const done = tick(early, 16_000)
    expect(done.reactions).toEqual({})
    expect(done.inventory.methane).toBe(1)
    expect(done.synthesized.methane).toBe(1)
    expect(done.crafted).toBe(1)
  })

  it('нельзя запустить второй синтез в той же колбе, пока идёт первый', () => {
    let state = withInventory({ C: 2, H2: 4 })
    state = startSynthesis(state, { C: 1, H2: 2 }, conditions(), 10_000)
    const result = evaluateMix(state, { C: 1, H2: 2 }, conditions())
    expect(result.status).toBe('busy')
  })

  it('партия ×3 списывает реагенты сразу, а продукт выдаёт по мере готовности каждого юнита', () => {
    const state = withInventory({ C: 3, H2: 6 })
    const started = startSynthesis(state, { C: 1, H2: 2 }, conditions(), 10_000, 0, 3)

    expect(started.reactions[0]?.qty).toBe(3)
    expect(started.reactions[0]?.endsAt).toBe(28_000)
    expect(started.inventory.C ?? 0).toBe(0)
    expect(started.inventory.H2 ?? 0).toBe(0)

    const early = tick(started, 20_000)
    // К 20-й секунде готов первый юнит (старт 10 000 + 6 000): продукт уже на складе, остальные ещё варятся.
    expect(early.inventory.methane).toBe(1)
    expect(early.reactions[0]?.qty).toBe(2)

    const done = tick(early, 28_000)
    expect(done.inventory.methane).toBe(3)
    expect(done.synthesized.methane).toBe(3)
    expect(done.crafted).toBe(3)
    expect(done.lastCompleted?.qty).toBe(3)
  })

  it('партия проверяет суммарный расход реагентов', () => {
    const state = withInventory({ C: 1, H2: 2 })
    const result = evaluateMix(state, { C: 1, H2: 2 }, conditions(), 0, 2)
    expect(result.status).toBe('missing-items')
    if (result.status === 'missing-items') {
      expect(result.missing).toEqual([
        { name: 'Углерод', qty: 1 },
        { name: 'Водород', qty: 2 },
      ])
    }
  })

  it('две колбы синтезируют параллельно', () => {
    const base: GameState = {
      ...withInventory({ C: 2, H2: 4 }),
      equipment: { ...INITIAL_EQUIPMENT, burner: true, flask2: true },
    }
    expect(ownedFlaskCount(base)).toBe(2)

    let state = startSynthesis(base, { C: 1, H2: 2 }, conditions(), 10_000, 0)
    expect(evaluateMix(state, { C: 1, H2: 2 }, conditions(), 1).status).toBe('ok')

    state = startSynthesis(state, { C: 1, H2: 2 }, conditions(), 10_000, 1)
    expect(Object.keys(state.reactions)).toHaveLength(2)

    const done = tick(state, 16_000)
    expect(done.inventory.methane).toBe(2)
    expect(done.reactions).toEqual({})
  })

  it('вторая колба покупается после спиртовки', () => {
    const rich = { ...fresh(), money: 10_000 }
    expect(buyEquipment(rich, 'flask2').equipment.flask2).toBe(false)
    const next = buyEquipment(buyEquipment(rich, 'burner'), 'flask2')
    expect(next.equipment.flask2).toBe(true)
    expect(ownedFlaskCount(next)).toBe(2)
  })

  it('автозакупка доводит запас до целевого количества', () => {
    const state = { ...fresh(), money: 100, inventory: {} }
    const next = setAutoBuyTarget(state, 'C', 5)
    expect(next.autoBuyTargets.C).toBe(5)
    expect(next.inventory.C).toBe(5)
    expect(next.money).toBe(90)
  })

  it('автозакупка при нехватке денег берёт сколько может', () => {
    const state = { ...fresh(), money: 3, inventory: {} }
    const next = setAutoBuyTarget(state, 'C', 5)
    expect(next.inventory.C).toBe(1)
    expect(next.money).toBe(1)
  })

  it('автозакупка срабатывает в тике после поступления денег', () => {
    const state: GameState = {
      ...fresh(),
      money: 0,
      inventory: {},
      autoBuyTargets: { H2: 10 },
    }
    expect(applyAutoBuy({ ...state, money: 20 }).inventory.H2).toBe(10)
    const done = tick({ ...state, money: 20 }, 10_000)
    expect(done.inventory.H2).toBe(10)
    expect(done.money).toBe(10)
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
    expect(sellUnitPrice(state, 'ethanol')).toBe(173) // 150 × 1.15 -> 172.5 -> 173
    const sold = sell(state, 'ethanol', 1)
    expect(sold.money).toBe(START_MONEY + 173)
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

  it('награда растёт с главой вопроса', () => {
    expect(quizReward(fresh(), 0, 1)).toBe(22)
    expect(quizReward(fresh(), 0, 2)).toBe(39) // 22 × 1.75 -> 38.5 -> 39
    expect(quizReward(fresh(), 5, 3)).toBe(105) // 42 × 2.5
    expect(quizReward(fresh(), 0, 5)).toBe(88)
    expect(quizReward(fresh(), 5, 5)).toBe(168)

    const boosted: GameState = {
      ...fresh(),
      equipment: { ...INITIAL_EQUIPMENT, chromatograph: true },
    }
    expect(quizReward(boosted, 5, 5)).toBe(252)
    expect(quizReward(fresh(), 5, 6)).toBe(200) // 42 × 4.75 -> 199.5 -> 200
    expect(quizReward(fresh(), 0, 7)).toBe(121) // 22 × 5.5
  })
})

describe('рынок и моды', () => {
  it('рынок повышает и понижает цены веществ', () => {
    const state = { ...fresh(), marketUpdatedAt: 0 }
    const next = rerollMarket(state, 1_000_000)
    expect(next.marketUpdatedAt).toBe(1_000_000)
    expect(next.marketEvent.length).toBeGreaterThan(10)
    const factors = Object.values(next.market)
    expect(factors.some((factor) => factor > 1)).toBe(true)
    expect(factors.some((factor) => factor < 1)).toBe(true)
  })

  it('рыночный множитель входит в цену продажи', () => {
    const state: GameState = { ...fresh(), market: { ethanol: 2 } }
    expect(sellUnitPrice(state, 'ethanol')).toBe(300)
  })

  it('спиртовка, мешалка и термостат сокращают таймер синтеза', () => {
    const burnerOnly: GameState = {
      ...withInventory({ C: 1, H2: 2 }),
      equipment: { ...INITIAL_EQUIPMENT, burner: true },
    }
    expect(durationFactor(burnerOnly)).toBeCloseTo(0.9)
    const burnerStarted = startSynthesis(burnerOnly, { C: 1, H2: 2 }, conditions(), 10_000)
    expect(burnerStarted.reactions[0]?.endsAt).toBe(15_400)

    const base: GameState = {
      ...withInventory({ C: 1, H2: 2 }),
      equipment: { ...INITIAL_EQUIPMENT, burner: true, stirrer: true, thermostat: true },
    }
    expect(durationFactor(base)).toBeCloseTo(0.6885)
    const started = startSynthesis(base, { C: 1, H2: 2 }, conditions(), 10_000)
    expect(started.reactions[0]?.endsAt).toBe(10_000 + 4_131)
  })

  it('колба с холодильником заменяет дефлегматор', () => {
    const recipe = RECIPE_BY_ID.get('ethylAcetate')!
    const without: GameState = {
      ...fresh(),
      equipment: { ...INITIAL_EQUIPMENT, bunsen: true, catalyst: true },
    }
    expect(missingEquipment(without, recipe.conditions)).toHaveLength(1)

    const withFlask: GameState = {
      ...without,
      equipment: { ...without.equipment, condenserFlask: true },
    }
    expect(missingEquipment(withFlask, recipe.conditions)).toHaveLength(0)
  })
})

describe('ежедневные задания и достижения', () => {
  it('выполненное ежедневное задание даёт награду один раз', () => {
    const state: GameState = {
      ...fresh(),
      daily: { date: todayKey(1_000_000), craft: 3, orders: 1, quiz: 5, claimed: false },
    }
    expect(dailyComplete(state)).toBe(true)
    const claimed = claimDaily(state)
    expect(claimed.money).toBe(state.money + DAILY_REWARD)
    expect(claimed.daily.claimed).toBe(true)
    expect(claimDaily(claimed)).toBe(claimed)
  })

  it('новый день сбрасывает ежедневный прогресс в тике', () => {
    const state: GameState = {
      ...fresh(),
      marketUpdatedAt: 1_000_000,
      daily: { date: '2000-01-01', craft: 9, orders: 4, quiz: 9, claimed: true },
    }
    const next = tick(state, 1_000_000)
    expect(next.daily.date).toBe(todayKey(1_000_000))
    expect(next.daily.craft).toBe(0)
    expect(next.daily.claimed).toBe(false)
  })

  it('выполнение заказа поднимает репутацию', () => {
    const base = fresh()
    const order = base.orders[0]
    const state = { ...base, inventory: { [order.itemId]: order.qty } }
    const next = fulfillOrder(state, order.id)
    expect(next.reputation).toBe(52)
    expect(next.daily.orders).toBe(1)
  })

  it('достижения открываются по состоянию игры', () => {
    expect(unlockedAchievements(fresh()).map((a) => a.id)).not.toContain('first-synth')
    const played = { ...fresh(), crafted: 1 }
    expect(unlockedAchievements(played).map((a) => a.id)).toContain('first-synth')
  })
})

describe('настройки оформления', () => {
  it('по умолчанию анимации, свечение и лента включены', () => {
    const state = fresh()
    expect(state.settings.animations).toBe(true)
    expect(state.settings.glow).toBe(true)
    expect(state.settings.ticker).toBe(true)
    expect(state.settings.tickerSpeed).toBe('normal')
    expect(state.settings.accent).toBe('#22e0ff')
    expect(state.settings.compact).toBe(false)
  })

  it('SET_SETTINGS мерджит изменения и сохраняет остальные', () => {
    const next = reducer(fresh(), {
      type: 'SET_SETTINGS',
      settings: { compact: true, tickerSpeed: 'slow', accent: '#ff4ecd' },
    })
    expect(next.settings.compact).toBe(true)
    expect(next.settings.tickerSpeed).toBe('slow')
    expect(next.settings.accent).toBe('#ff4ecd')
    expect(next.settings.animations).toBe(true)
  })
})

describe('партии: частичная выдача и отмена', () => {
  it('юниты партии появляются один за другим, а не все в конце', () => {
    const state = withInventory({ C: 3, H2: 6 })
    const started = startSynthesis(state, { C: 1, H2: 2 }, conditions(), 10_000, 0, 3)

    const first = tick(started, 16_000)
    expect(first.inventory.methane).toBe(1)
    expect(first.reactions[0]?.qty).toBe(2)
    expect(first.reactions[0]?.totalQty).toBe(3)
    expect(first.synthesized.methane).toBe(1)

    const second = tick(first, 22_000)
    expect(second.inventory.methane).toBe(2)
    expect(second.reactions[0]?.qty).toBe(1)

    const done = tick(second, 28_000)
    expect(done.inventory.methane).toBe(3)
    expect(done.reactions).toEqual({})
    expect(done.lastCompleted?.qty).toBe(3)
  })

  it('отмена синтеза возвращает половину ещё не потраченного сырья', () => {
    const state = withInventory({ C: 2, H2: 4 })
    const started = startSynthesis(state, { C: 1, H2: 2 }, conditions(), 10_000, 0, 2)
    const cancelled = cancelSynthesis(started, 0)

    expect(cancelled.reactions).toEqual({})
    expect(cancelled.inventory.C).toBe(1)
    expect(cancelled.inventory.H2).toBe(2)
    expect(cancelled.inventory.methane ?? 0).toBe(0)
    expect(cancelled.synthesized.methane ?? 0).toBe(0)
  })

  it('отмена пустой колбы ничего не меняет', () => {
    const state = fresh()
    expect(cancelSynthesis(state, 0)).toBe(state)
  })
})

describe('планировщик цепочек planFor', () => {
  it('считает сырьё с учётом промежуточных продуктов', () => {
    const plan = planFor('chloromethane', 2)
    expect(plan?.raw).toEqual({ C: 2, H2: 4, Cl2: 2 })
    expect(plan?.steps).toHaveLength(2)
    expect(plan?.steps).toContainEqual({ recipeId: 'methane', times: 2 })
    expect(plan?.steps).toContainEqual({ recipeId: 'chloromethane', times: 2 })
  })

  it('для сырья шаги синтеза не нужны', () => {
    const plan = planFor('H2', 5)
    expect(plan?.raw).toEqual({ H2: 5 })
    expect(plan?.steps).toEqual([])
  })

  it('неизвестное вещество даёт null', () => {
    expect(planFor('nonexistent', 3)).toBeNull()
  })
})

describe('подсказки mixHint', () => {
  it('первая попытка без подсказки, дальше — по нарастающей', () => {
    const state = withInventory({ C: 1, H2: 2 })
    const result = evaluateMix(state, { C: 1, H2: 2 }, conditions({ heat: 1 }))
    expect(result.status).toBe('wrong-conditions')
    expect(mixHint(state, result, 1)).toBeNull()
    expect(mixHint(state, result, 2)).toContain('Прямой синтез')
    expect(mixHint(state, result, 3)).toContain('C + 2H₂')
    expect(mixHint(state, result, 4)).toContain('Без нагрева')
  })

  it('неизвестная комбинация сначала про коэффициенты, потом про главу', () => {
    const state = withInventory({ C: 2, H2: 2 })
    const result = evaluateMix(state, { C: 2, H2: 2 }, conditions())
    expect(mixHint(state, result, 2)).toContain('коэффициенты')
    expect(mixHint(state, result, 3)).toContain('глава')
  })
})

describe('оффлайн-догон автоматизации', () => {
  it('после простоя автосинтез догоняет пропущенные циклы', () => {
    const state: GameState = {
      ...fresh(),
      money: 1_000,
      equipment: { ...INITIAL_EQUIPMENT, flowReactor: true },
    }
    const enabled = toggleAuto(state, 'methane', 10_000)
    expect(enabled.auto.current?.recipeId).toBe('methane')

    const afterIdle = tick(enabled, 10_000 + 61_000)
    expect(afterIdle.inventory.methane ?? 0).toBeGreaterThanOrEqual(9)
    expect(afterIdle.crafted).toBeGreaterThanOrEqual(9)
  })
})

describe('сидированный RNG рынка', () => {
  const mulberry32 = (seed: number) => {
    let a = seed >>> 0
    return () => {
      a = (a + 0x6d2b79f5) >>> 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  it('один сид даёт одинаковый рынок', () => {
    const state = { ...fresh(), marketUpdatedAt: 0 }
    const first = rerollMarket(state, 1_000_000, mulberry32(42))
    const second = rerollMarket(state, 1_000_000, mulberry32(42))
    expect(first.market).toEqual(second.market)
    expect(first.marketEvent).toBe(second.marketEvent)
  })
})

describe('антифарм викторины', () => {
  it('награда падает после 10 и 20 верных ответов за день', () => {
    const withDailyQuiz = (quiz: number): GameState => ({
      ...fresh(),
      daily: { ...fresh().daily, quiz },
    })
    expect(quizReward(withDailyQuiz(9), 0, 1)).toBe(22)
    expect(quizReward(withDailyQuiz(10), 0, 1)).toBe(11)
    expect(quizReward(withDailyQuiz(20), 0, 1)).toBe(6)
  })
})
