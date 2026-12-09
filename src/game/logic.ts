import { CHAPTERS, MAX_CHAPTER, chapterById, type Chapter } from '../data/chapters'
import {
  EQUIPMENT_BY_ID,
  HEAT_LABELS,
  HEAT_TEMPS,
  INITIAL_EQUIPMENT,
  type EquipmentDef,
  type EquipmentId,
} from '../data/equipment'
import { RAW_BY_ID, RAW_MATERIALS } from '../data/rawMaterials'
import {
  PRODUCT_BY_ID,
  RECIPES,
  RECIPE_BY_ID,
  recipesByChapter,
  type Recipe,
} from '../data/recipes'
import type {
  ActiveReaction,
  AutoState,
  Conditions,
  EquipmentState,
  GameState,
  Order,
} from './types'

export const SAVE_VERSION = 2
export const SAVE_KEY = 'chemlab-neon-save-v1'
export const START_MONEY = 250
export const ORDER_SLOTS = 3

export function createInitialState(now = Date.now()): GameState {
  const base: GameState = {
    version: SAVE_VERSION,
    money: START_MONEY,
    inventory: {},
    equipment: { ...INITIAL_EQUIPMENT },
    synthesized: {},
    active: null,
    auto: { current: null, enabled: {} },
    orders: [],
    lastCompleted: null,
    crafted: 0,
    soldCount: 0,
    salesEarned: 0,
    ordersFilled: 0,
    orderEarned: 0,
    quizEarned: 0,
    quiz: { correct: 0, wrong: 0, bestStreak: 0 },
    seenIntro: false,
    victorySeen: false,
    sound: true,
    startedAt: now,
  }
  return { ...base, orders: refillOrders(base) }
}

const ITEM_NAMES = new Map<string, string>([
  ...RAW_MATERIALS.map((raw) => [raw.id, raw.name] as const),
  ...RECIPES.map((recipe) => [recipe.output.item, recipe.name] as const),
])

const ITEM_FORMULAS = new Map<string, string>([
  ...RAW_MATERIALS.map((raw) => [raw.id, raw.formula] as const),
  ...RECIPES.map((recipe) => [recipe.output.item, recipe.formula] as const),
])

export const itemName = (id: string): string => ITEM_NAMES.get(id) ?? id
export const itemFormula = (id: string): string => ITEM_FORMULAS.get(id) ?? ''

// ── Главы и прогресс ───────────────────────────────────────────────

export function chapterRecipes(chapter: number): Recipe[] {
  return recipesByChapter(chapter)
}

export function chapterSynthesized(state: GameState, chapter: number): number {
  return chapterRecipes(chapter).filter((recipe) => (state.synthesized[recipe.id] ?? 0) > 0).length
}

export function chapterComplete(state: GameState, chapter: number): boolean {
  const recipes = chapterRecipes(chapter)
  return recipes.length > 0 && recipes.every((recipe) => (state.synthesized[recipe.id] ?? 0) > 0)
}

/** Количество полностью пройденных глав подряд. */
export function completedChapters(state: GameState): number {
  let completed = 0
  for (let id = 1; id <= MAX_CHAPTER; id += 1) {
    if (chapterComplete(state, id)) completed = id
    else break
  }
  return completed
}

export function unlockedChapterCount(state: GameState): number {
  return Math.min(completedChapters(state) + 1, MAX_CHAPTER)
}

export function isChapterUnlocked(state: GameState, chapter: number): boolean {
  return chapter <= unlockedChapterCount(state)
}

export function currentChapter(state: GameState): Chapter {
  return chapterById(Math.min(unlockedChapterCount(state), MAX_CHAPTER))
}

export function chapterProgress(state: GameState, chapter: number): { done: number; total: number } {
  return { done: chapterSynthesized(state, chapter), total: chapterRecipes(chapter).length }
}

// ── Условия и оборудование ─────────────────────────────────────────

export function conditionsEqual(a: Conditions, b: Conditions): boolean {
  return (
    a.heat === b.heat &&
    a.catalyst === b.catalyst &&
    a.condenser === b.condenser &&
    a.uv === b.uv &&
    a.pressure === b.pressure
  )
}

export function conditionEquipment(conditions: Conditions): EquipmentId[] {
  const ids: EquipmentId[] = []
  if (conditions.heat === 1) ids.push('burner')
  if (conditions.heat === 2) ids.push('bunsen')
  if (conditions.heat === 3) ids.push('muffle')
  if (conditions.catalyst) ids.push('catalyst')
  if (conditions.condenser) ids.push('condenser')
  if (conditions.uv) ids.push('uv')
  if (conditions.pressure) ids.push('autoclave')
  return ids
}

export function conditionLabels(conditions: Conditions): string[] {
  const labels: string[] = []
  if (conditions.heat > 0) {
    labels.push(`${HEAT_LABELS[conditions.heat]} (${HEAT_TEMPS[conditions.heat]})`)
  } else {
    labels.push('Без нагрева')
  }
  if (conditions.uv) labels.push('УФ-облучение')
  if (conditions.catalyst) labels.push('Катализатор')
  if (conditions.condenser) labels.push('Обратный холодильник')
  if (conditions.pressure) labels.push('Давление (автоклав)')
  return labels
}

export function missingEquipment(state: GameState, conditions: Conditions): EquipmentDef[] {
  return conditionEquipment(conditions)
    .filter((id) => !state.equipment[id])
    .map((id) => EQUIPMENT_BY_ID.get(id))
    .filter((def): def is EquipmentDef => Boolean(def))
}

export function hasEquipment(state: GameState, id: EquipmentId): boolean {
  return state.equipment[id]
}

export function equipmentLockReason(state: GameState, def: EquipmentDef): string | null {
  if (!def.requires) return null
  const required = EQUIPMENT_BY_ID.get(def.requires)
  if (!required) return null
  return state.equipment[def.requires] ? null : `Сначала купите «${required.name}»`
}

export function recipeAvailable(state: GameState, recipe: Recipe): boolean {
  return isChapterUnlocked(state, recipe.chapter) && missingEquipment(state, recipe.conditions).length === 0
}

export function availableRecipes(state: GameState): Recipe[] {
  return RECIPES.filter((recipe) => recipeAvailable(state, recipe))
}

// ── Ручной синтез: проверка смеси ─────────────────────────────────

export type MixResult =
  | { status: 'ok'; recipe: Recipe }
  | { status: 'empty' }
  | { status: 'busy' }
  | { status: 'unknown' }
  | { status: 'wrong-conditions'; candidates: Recipe[] }
  | { status: 'locked'; recipe: Recipe }
  | { status: 'missing-equipment'; recipe: Recipe; missing: string[] }
  | { status: 'missing-items'; missing: { name: string; qty: number }[] }

function sameInputs(recipe: Recipe, mix: Record<string, number>): boolean {
  const entries = Object.entries(mix).filter(([, qty]) => qty > 0)
  if (entries.length !== recipe.inputs.length) return false
  return recipe.inputs.every((input) => (mix[input.item] ?? 0) === input.qty)
}

export function evaluateMix(
  state: GameState,
  mix: Record<string, number>,
  conditions: Conditions,
): MixResult {
  if (state.active) return { status: 'busy' }
  const entries = Object.entries(mix).filter(([, qty]) => qty > 0)
  if (entries.length === 0) return { status: 'empty' }

  const candidates = RECIPES.filter((recipe) => sameInputs(recipe, mix))
  if (candidates.length === 0) return { status: 'unknown' }

  const recipe = candidates.find((candidate) => conditionsEqual(candidate.conditions, conditions))
  if (!recipe) return { status: 'wrong-conditions', candidates }

  if (!isChapterUnlocked(state, recipe.chapter)) return { status: 'locked', recipe }

  const missing = missingEquipment(state, recipe.conditions)
  if (missing.length > 0) {
    return { status: 'missing-equipment', recipe, missing: missing.map((def) => def.name) }
  }

  const missingItems: { name: string; qty: number }[] = []
  for (const input of recipe.inputs) {
    const have = state.inventory[input.item] ?? 0
    if (have < input.qty) {
      missingItems.push({ name: itemName(input.item), qty: input.qty - have })
    }
  }
  if (missingItems.length > 0) return { status: 'missing-items', missing: missingItems }

  return { status: 'ok', recipe }
}

export function startSynthesis(
  state: GameState,
  mix: Record<string, number>,
  conditions: Conditions,
  now: number,
): GameState {
  const check = evaluateMix(state, mix, conditions)
  if (check.status !== 'ok') return state

  const inventory = { ...state.inventory }
  for (const input of check.recipe.inputs) {
    inventory[input.item] = (inventory[input.item] ?? 0) - input.qty
  }

  return {
    ...state,
    inventory,
    active: {
      recipeId: check.recipe.id,
      startedAt: now,
      endsAt: now + check.recipe.duration * 1000,
    },
  }
}

function completeReaction(state: GameState, reaction: ActiveReaction, now: number): GameState {
  const recipe = RECIPE_BY_ID.get(reaction.recipeId)
  if (!recipe) return { ...state, active: null }

  const inventory = { ...state.inventory }
  inventory[recipe.output.item] = (inventory[recipe.output.item] ?? 0) + recipe.output.qty

  return {
    ...state,
    inventory,
    active: null,
    synthesized: {
      ...state.synthesized,
      [recipe.id]: (state.synthesized[recipe.id] ?? 0) + 1,
    },
    crafted: state.crafted + 1,
    lastCompleted: { recipeId: recipe.id, at: now, auto: false },
  }
}

// ── Автоматизация ──────────────────────────────────────────────────

export function automationLevel(state: GameState): 0 | 1 | 2 {
  if (state.equipment.roboticLine) return 2
  if (state.equipment.flowReactor) return 1
  return 0
}

export function canAutomate(state: GameState, recipe: Recipe): boolean {
  if (!recipeAvailable(state, recipe)) return false
  if (state.equipment.roboticLine) return true
  if (state.equipment.flowReactor) return Boolean(recipe.basic)
  return false
}

function startAutoReaction(
  state: GameState,
  recipe: Recipe,
  now: number,
): GameState | null {
  const inventory = { ...state.inventory }
  let money = state.money

  for (const input of recipe.inputs) {
    const have = inventory[input.item] ?? 0
    if (have >= input.qty) continue

    const raw = RAW_BY_ID.get(input.item)
    if (!raw) return null

    const missing = input.qty - have
    const cost = raw.price * missing
    if (money < cost) return null
    money -= cost
    inventory[input.item] = have + missing
  }

  for (const input of recipe.inputs) {
    inventory[input.item] = (inventory[input.item] ?? 0) - input.qty
  }

  const current: ActiveReaction = {
    recipeId: recipe.id,
    startedAt: now,
    endsAt: now + recipe.duration * 1000,
  }

  return {
    ...state,
    money,
    inventory,
    auto: { ...state.auto, current },
  }
}

export function advanceAuto(state: GameState, now: number): GameState {
  if (state.auto.current) return state
  if (!state.equipment.flowReactor && !state.equipment.roboticLine) return state

  const candidates = RECIPES.filter(
    (recipe) => state.auto.enabled[recipe.id] && canAutomate(state, recipe),
  ).sort((a, b) => {
    const stockA = state.inventory[a.output.item] ?? 0
    const stockB = state.inventory[b.output.item] ?? 0
    if (stockA !== stockB) return stockA - stockB
    return a.chapter - b.chapter
  })

  for (const recipe of candidates) {
    const started = startAutoReaction(state, recipe, now)
    if (started) return started
  }
  return state
}

export function toggleAuto(state: GameState, recipeId: string, now: number): GameState {
  const recipe = RECIPE_BY_ID.get(recipeId)
  if (!recipe || !canAutomate(state, recipe)) return state

  const enabled = {
    ...state.auto.enabled,
    [recipeId]: !state.auto.enabled[recipeId],
  }
  const next: GameState = { ...state, auto: { ...state.auto, enabled } }
  return advanceAuto(next, now)
}

function completeAutoReaction(state: GameState, now: number): GameState {
  const current = state.auto.current
  if (!current) return state
  const recipe = RECIPE_BY_ID.get(current.recipeId)
  if (!recipe) return { ...state, auto: { ...state.auto, current: null } }

  const inventory = { ...state.inventory }
  inventory[recipe.output.item] = (inventory[recipe.output.item] ?? 0) + recipe.output.qty

  return {
    ...state,
    inventory,
    auto: { ...state.auto, current: null },
    synthesized: {
      ...state.synthesized,
      [recipe.id]: (state.synthesized[recipe.id] ?? 0) + 1,
    },
    crafted: state.crafted + 1,
  }
}

export function needsTick(state: GameState, now: number): boolean {
  if (state.active && now >= state.active.endsAt) return true
  if (state.auto.current && now >= state.auto.current.endsAt) return true
  if (!state.auto.current && Object.values(state.auto.enabled).some(Boolean)) return true
  return false
}

export function tick(state: GameState, now: number): GameState {
  let next = state
  if (next.active && now >= next.active.endsAt) {
    next = completeReaction(next, next.active, now)
  }
  if (next.auto.current && now >= next.auto.current.endsAt) {
    next = completeAutoReaction(next, now)
  }
  return advanceAuto(next, now)
}

// ── Заказы ─────────────────────────────────────────────────────────

function orderQuantity(chapter: number): number {
  const random = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))
  if (chapter === 1) return random(6, 10)
  if (chapter === 2) return random(4, 7)
  if (chapter === 3) return random(3, 6)
  if (chapter === 4) return random(3, 5)
  return random(2, 4)
}

function createOrder(state: GameState, usedItems: Set<string>): Order | null {
  const available = availableRecipes(state)
  if (available.length === 0) return null

  const fresh = available.filter((recipe) => !usedItems.has(recipe.output.item))
  const pool = fresh.length > 0 ? fresh : available
  const recipe = pool[Math.floor(Math.random() * pool.length)]
  const qty = orderQuantity(recipe.chapter)
  const multiplier = [2, 2.5, 3][Math.floor(Math.random() * 3)]
  const reward = Math.round(sellUnitPrice(state, recipe.output.item) * qty * multiplier)

  return {
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    itemId: recipe.output.item,
    qty,
    multiplier,
    reward,
    createdAt: Date.now(),
  }
}

export function refillOrders(state: GameState): Order[] {
  const orders = [...state.orders]
  const used = new Set(orders.map((order) => order.itemId))
  while (orders.length < ORDER_SLOTS) {
    const order = createOrder(state, used)
    if (!order) break
    orders.push(order)
    used.add(order.itemId)
  }
  return orders
}

export function fulfillOrder(state: GameState, orderId: string): GameState {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) return state
  const have = state.inventory[order.itemId] ?? 0
  if (have < order.qty) return state

  const inventory = {
    ...state.inventory,
    [order.itemId]: have - order.qty,
  }
  const next: GameState = {
    ...state,
    inventory,
    money: state.money + order.reward,
    orderEarned: state.orderEarned + order.reward,
    ordersFilled: state.ordersFilled + 1,
    orders: state.orders.filter((item) => item.id !== orderId),
  }
  return { ...next, orders: refillOrders(next) }
}

// ── Покупки и продажи ──────────────────────────────────────────────

export function purityMultiplier(state: GameState): number {
  return state.equipment.distiller ? 1.15 : 1
}

export function sellUnitPrice(state: GameState, productId: string): number {
  const product = PRODUCT_BY_ID.get(productId)
  if (!product) return 0
  return state.equipment.distiller
    ? Math.round((product.sell * 115) / 100)
    : product.sell
}

export function buyRaw(state: GameState, id: string, qty: number): GameState {
  const raw = RAW_BY_ID.get(id)
  if (!raw || qty <= 0) return state
  const cost = raw.price * qty
  if (state.money < cost) return state
  return {
    ...state,
    money: state.money - cost,
    inventory: { ...state.inventory, [id]: (state.inventory[id] ?? 0) + qty },
  }
}

export function sell(state: GameState, productId: string, qty: number): GameState {
  const product = PRODUCT_BY_ID.get(productId)
  if (!product || qty <= 0) return state
  const have = state.inventory[productId] ?? 0
  const amount = Math.min(qty, have)
  if (amount <= 0) return state
  const revenue = sellUnitPrice(state, productId) * amount
  return {
    ...state,
    money: state.money + revenue,
    salesEarned: state.salesEarned + revenue,
    soldCount: state.soldCount + amount,
    inventory: { ...state.inventory, [productId]: have - amount },
  }
}

export function sellAll(state: GameState): GameState {
  let next = state
  for (const recipe of RECIPES) {
    const amount = next.inventory[recipe.output.item] ?? 0
    if (amount > 0) next = sell(next, recipe.output.item, amount)
  }
  return next
}

export function buyEquipment(state: GameState, id: EquipmentId): GameState {
  const def = EQUIPMENT_BY_ID.get(id)
  if (!def || state.equipment[id]) return state
  if (equipmentLockReason(state, def)) return state
  if (state.money < def.cost) return state

  const equipment: EquipmentState = { ...state.equipment, [id]: true }
  return { ...state, money: state.money - def.cost, equipment }
}

// ── Викторина ──────────────────────────────────────────────────────

export function quizReward(state: GameState, streak: number): number {
  const base = 22 + Math.min(Math.max(streak, 0), 5) * 4
  const multiplier = state.equipment.chromatograph ? 1.5 : 1
  return Math.round(base * multiplier)
}

// ── Reducer ────────────────────────────────────────────────────────

export type Action =
  | { type: 'BUY_RAW'; id: string; qty: number }
  | { type: 'BUY_EQUIPMENT'; id: EquipmentId }
  | { type: 'START_SYNTHESIS'; mix: Record<string, number>; conditions: Conditions; now: number }
  | { type: 'TICK'; now: number }
  | { type: 'TOGGLE_AUTO'; recipeId: string; now: number }
  | { type: 'FULFILL_ORDER'; orderId: string }
  | { type: 'SELL'; productId: string; qty: number }
  | { type: 'SELL_ALL' }
  | { type: 'ANSWER_QUIZ'; correct: boolean; reward: number; streak: number }
  | { type: 'SKIP_INTRO' }
  | { type: 'SEEN_VICTORY' }
  | { type: 'TOGGLE_SOUND' }
  | { type: 'RESET'; now?: number }

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'BUY_RAW':
      return buyRaw(state, action.id, action.qty)
    case 'BUY_EQUIPMENT':
      return buyEquipment(state, action.id)
    case 'START_SYNTHESIS':
      return startSynthesis(state, action.mix, action.conditions, action.now)
    case 'TICK':
      return tick(state, action.now)
    case 'TOGGLE_AUTO':
      return toggleAuto(state, action.recipeId, action.now)
    case 'FULFILL_ORDER':
      return fulfillOrder(state, action.orderId)
    case 'SELL':
      return sell(state, action.productId, action.qty)
    case 'SELL_ALL':
      return sellAll(state)
    case 'ANSWER_QUIZ':
      return {
        ...state,
        money: state.money + action.reward,
        quizEarned: state.quizEarned + action.reward,
        quiz: {
          correct: state.quiz.correct + (action.correct ? 1 : 0),
          wrong: state.quiz.wrong + (action.correct ? 0 : 1),
          bestStreak: Math.max(state.quiz.bestStreak, action.streak),
        },
      }
    case 'SKIP_INTRO':
      return { ...state, seenIntro: true }
    case 'SEEN_VICTORY':
      return { ...state, victorySeen: true }
    case 'TOGGLE_SOUND':
      return { ...state, sound: !state.sound }
    case 'RESET':
      return {
        ...createInitialState(action.now ?? Date.now()),
        seenIntro: true,
        sound: state.sound,
      }
    default:
      return state
  }
}

export { CHAPTERS, MAX_CHAPTER, RECIPES, currentChapter as getCurrentChapter }
