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
  PRODUCTS,
  PRODUCT_BY_ID,
  RECIPES,
  RECIPE_BY_ID,
  recipesByChapter,
  type Recipe,
} from '../data/recipes'
import type {
  ActiveReaction,
  Conditions,
  EquipmentState,
  GameState,
  Order,
  VisualSettings,
} from './types'

export const SAVE_VERSION = 5

export const DEFAULT_SETTINGS: VisualSettings = {
  animations: true,
  glow: true,
  ticker: true,
  tickerSpeed: 'normal',
  accent: '#22e0ff',
  compact: false,
}
export const SAVE_KEY = 'chemlab-neon-save-v1'
export const START_MONEY = 250
export const ORDER_SLOTS = 3
export const MARKET_INTERVAL_MS = 180_000
export const DAILY_REWARD = 300

export function todayKey(now = Date.now()): string {
  const date = new Date(now)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function freshDaily(now: number): GameState['daily'] {
  return { date: todayKey(now), craft: 0, orders: 0, quiz: 0, claimed: false }
}

export function rolloverDaily(state: GameState, now: number): GameState {
  return state.daily.date === todayKey(now) ? state : { ...state, daily: freshDaily(now) }
}

export function dailyComplete(state: GameState): boolean {
  const daily = state.daily
  return daily.craft >= 3 && daily.orders >= 1 && daily.quiz >= 5
}

export function claimDaily(state: GameState): GameState {
  if (state.daily.claimed || !dailyComplete(state)) return state
  return {
    ...state,
    money: state.money + DAILY_REWARD,
    daily: { ...state.daily, claimed: true },
  }
}

export function createInitialState(now = Date.now()): GameState {
  const base: GameState = {
    version: SAVE_VERSION,
    money: START_MONEY,
    inventory: {},
    equipment: { ...INITIAL_EQUIPMENT },
    synthesized: {},
    reactions: {},
    autoBuyTargets: {},
    auto: { current: null, enabled: {} },
    orders: [],
    lastCompleted: null,
    crafted: 0,
    soldCount: 0,
    salesEarned: 0,
    ordersFilled: 0,
    orderEarned: 0,
    market: {},
    marketUpdatedAt: now,
    marketEvent: 'Рынок лаборатории спокоен. Пока что.',
    reputation: 50,
    daily: freshDaily(now),
    settings: { ...DEFAULT_SETTINGS },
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
    .filter((id) => {
      if (state.equipment[id]) return false
      if (id === 'condenser' && state.equipment.condenserFlask) return false
      return true
    })
    .map((id) => EQUIPMENT_BY_ID.get(id))
    .filter((def): def is EquipmentDef => Boolean(def))
}

/** Множитель длительности: спиртовка −10%, мешалка −15%, термостат −10%. */
export function durationFactor(state: GameState): number {
  return (
    (state.equipment.burner ? 0.9 : 1) *
    (state.equipment.stirrer ? 0.85 : 1) *
    (state.equipment.thermostat ? 0.9 : 1)
  )
}

export function hasEquipment(state: GameState, id: EquipmentId): boolean {
  return state.equipment[id]
}

/** Сколько реакционных колб установлено на стенде (базовая + купленные). */
export function ownedFlaskCount(state: GameState): number {
  return 1 + (state.equipment.flask2 ? 1 : 0) + (state.equipment.flask3 ? 1 : 0)
}

export function equipmentLockReason(state: GameState, def: EquipmentDef): string | null {
  if (!def.requires) return null
  const required = EQUIPMENT_BY_ID.get(def.requires)
  if (!required) return null
  return state.equipment[def.requires] ? null : `Сначала купите «${required.name}»`
}

// ── Автозакупка сырья ──────────────────────────────────────────────

/** Докупает сырьё до целевых количеств, если хватает денег (частично — по мере средств). */
export function applyAutoBuy(state: GameState): GameState {
  const targets = state.autoBuyTargets
  if (Object.keys(targets).length === 0) return state

  let money = state.money
  let inventory = state.inventory
  let changed = false

  for (const raw of RAW_MATERIALS) {
    const target = targets[raw.id] ?? 0
    if (target <= 0) continue
    const have = inventory[raw.id] ?? 0
    const need = target - have
    if (need <= 0 || money < raw.price) continue
    const buy = Math.min(need, Math.floor(money / raw.price))
    if (buy <= 0) continue
    if (!changed) {
      inventory = { ...inventory }
      changed = true
    }
    inventory[raw.id] = have + buy
    money -= buy * raw.price
  }

  return changed ? { ...state, money, inventory } : state
}

export function needsAutoBuy(state: GameState): boolean {
  for (const raw of RAW_MATERIALS) {
    const target = state.autoBuyTargets[raw.id] ?? 0
    if (target > 0 && (state.inventory[raw.id] ?? 0) < target && state.money >= raw.price) {
      return true
    }
  }
  return false
}

export function setAutoBuyTarget(state: GameState, id: string, target: number): GameState {
  if (!RAW_BY_ID.has(id)) return state
  const clamped = Math.max(0, Math.min(999, Math.floor(target)))
  if ((state.autoBuyTargets[id] ?? 0) === clamped) return state

  const autoBuyTargets = { ...state.autoBuyTargets }
  if (clamped === 0) delete autoBuyTargets[id]
  else autoBuyTargets[id] = clamped

  return applyAutoBuy({ ...state, autoBuyTargets })
}

export function recipeAvailable(state: GameState, recipe: Recipe): boolean {
  return isChapterUnlocked(state, recipe.chapter) && missingEquipment(state, recipe.conditions).length === 0
}

export function availableRecipes(state: GameState): Recipe[] {
  return RECIPES.filter((recipe) => recipeAvailable(state, recipe))
}

export interface PlanStep {
  recipeId: string
  times: number
}

export interface RecipePlan {
  itemId: string
  qty: number
  /** Сколько каждого вида сырья потребуется с учётом всей цепочки промежуточных продуктов. */
  raw: Record<string, number>
  steps: PlanStep[]
}

const RECIPE_BY_OUTPUT_ITEM = new Map<string, Recipe>(
  PRODUCTS.flatMap((product) => {
    const recipe = RECIPE_BY_ID.get(product.recipeId)
    return recipe ? [[product.id, recipe] as const] : []
  }),
)

/** Считает, сколько сырья и каких шагов синтеза нужно для получения qty единиц вещества. */
export function planFor(itemId: string, qty: number): RecipePlan | null {
  const targetQty = Math.max(1, Math.floor(qty) || 1)
  if (RAW_BY_ID.has(itemId)) {
    return { itemId, qty: targetQty, raw: { [itemId]: targetQty }, steps: [] }
  }
  if (!RECIPE_BY_OUTPUT_ITEM.has(itemId)) return null

  const raw: Record<string, number> = {}
  const stepTimes = new Map<string, number>()

  const walk = (item: string, need: number, stack: ReadonlySet<string>): boolean => {
    if (RAW_BY_ID.has(item)) {
      raw[item] = (raw[item] ?? 0) + need
      return true
    }
    const recipe = RECIPE_BY_OUTPUT_ITEM.get(item)
    if (!recipe || stack.has(recipe.id)) return false
    const times = Math.max(1, Math.ceil(need / recipe.output.qty))
    stepTimes.set(recipe.id, (stepTimes.get(recipe.id) ?? 0) + times)
    const nextStack = new Set(stack).add(recipe.id)
    return recipe.inputs.every((input) => walk(input.item, input.qty * times, nextStack))
  }

  if (!walk(itemId, targetQty, new Set<string>())) return null
  const steps = [...stepTimes.entries()].map(([recipeId, times]) => ({ recipeId, times }))
  return { itemId, qty: targetQty, raw, steps }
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
  flaskIndex = 0,
  batchQty = 1,
): MixResult {
  if (flaskIndex < 0 || flaskIndex >= ownedFlaskCount(state)) return { status: 'busy' }
  if (state.reactions[flaskIndex]) return { status: 'busy' }
  const batch = Math.max(1, Math.floor(batchQty))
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
    const need = input.qty * batch
    const have = state.inventory[input.item] ?? 0
    if (have < need) {
      missingItems.push({ name: itemName(input.item), qty: need - have })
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
  flaskIndex = 0,
  batchQty = 1,
): GameState {
  const stocked = applyAutoBuy(state)
  const batch = Math.max(1, Math.floor(batchQty))
  const check = evaluateMix(stocked, mix, conditions, flaskIndex, batch)
  if (check.status !== 'ok') return state

  const inventory = { ...stocked.inventory }
  for (const input of check.recipe.inputs) {
    inventory[input.item] = (inventory[input.item] ?? 0) - input.qty * batch
  }

  return {
    ...stocked,
    inventory,
    reactions: {
      ...stocked.reactions,
      [flaskIndex]: {
        recipeId: check.recipe.id,
        startedAt: now,
        endsAt: now + Math.round(check.recipe.duration * batch * durationFactor(stocked) * 1000),
        qty: batch,
        totalQty: batch,
      },
    },
  }
}

/** Подсказка по нарастающей: attempt — номер неудачной попытки подряд (начиная с 1). */
export function mixHint(state: GameState, result: MixResult, attempt: number): string | null {
  if (attempt < 2) return null
  switch (result.status) {
    case 'wrong-conditions': {
      const candidate = result.candidates[0]
      if (!candidate) return null
      if (attempt === 2) {
        return `Подсказка: вещества подходят для реакции «${candidate.namedReaction}» — проверьте условия.`
      }
      if (attempt === 3) return `Подсказка: уравнение этой реакции — ${candidate.equation}.`
      return `Подсказка: точные условия — ${conditionLabels(candidate.conditions).join(', ')}.`
    }
    case 'unknown': {
      if (attempt === 2) {
        return 'Подсказка: в игре важны точные коэффициенты, а не только набор веществ — сверьтесь с уравнением в справочнике.'
      }
      return `Подсказка: глава ${currentChapter(state).id} — ${currentChapter(state).tip}`
    }
    case 'locked':
      return `Подсказка: сначала синтезируй все вещества главы ${result.recipe.chapter - 1}, чтобы открыть главу ${result.recipe.chapter}.`
    case 'missing-equipment':
      return 'Подсказка: недостающее оборудование покупается на стенде, обычно по цепочке «сначала купите предыдущее».'
    case 'missing-items':
      return 'Подсказка: недостающее сырьё можно докупить на стенде либо настроить автозакупку до нужного запаса.'
    default:
      return null
  }
}

/** Сколько единиц партии уже должны были завершиться к моменту now. */
export function unitsDue(reaction: ActiveReaction, now: number): number {
  const qty = Math.max(1, Math.floor(reaction.qty ?? 1))
  const totalMs = Math.max(1, reaction.endsAt - reaction.startedAt)
  const unitMs = totalMs / qty
  return Math.min(qty, Math.max(0, Math.floor((now - reaction.startedAt) / unitMs)))
}

function completeReaction(
  state: GameState,
  flaskIndex: number,
  reaction: ActiveReaction,
  now: number,
): GameState {
  const recipe = RECIPE_BY_ID.get(reaction.recipeId)
  if (!recipe) {
    const reactions = { ...state.reactions }
    delete reactions[flaskIndex]
    return { ...state, reactions }
  }

  const qtyTotal = Math.max(1, Math.floor(reaction.qty ?? 1))
  const doneUnits = unitsDue(reaction, now)
  if (doneUnits <= 0) return state

  const remaining = qtyTotal - doneUnits
  const finished = remaining <= 0
  const reactions = { ...state.reactions }
  if (finished) {
    delete reactions[flaskIndex]
  } else {
    const totalMs = Math.max(1, reaction.endsAt - reaction.startedAt)
    reactions[flaskIndex] = {
      ...reaction,
      qty: remaining,
      startedAt: reaction.startedAt + Math.round((totalMs / qtyTotal) * doneUnits),
    }
  }

  const inventory = { ...state.inventory }
  inventory[recipe.output.item] =
    (inventory[recipe.output.item] ?? 0) + recipe.output.qty * doneUnits

  return {
    ...state,
    inventory,
    reactions,
    synthesized: {
      ...state.synthesized,
      [recipe.id]: (state.synthesized[recipe.id] ?? 0) + doneUnits,
    },
    crafted: state.crafted + doneUnits,
    daily: { ...state.daily, craft: state.daily.craft + doneUnits },
    lastCompleted: finished
      ? {
          recipeId: recipe.id,
          at: now,
          auto: false,
          qty: Math.max(1, Math.floor(reaction.totalQty ?? qtyTotal)),
        }
      : state.lastCompleted,
  }
}

/** Прерывает синтез в колбе и возвращает 50% сырья, которое ещё не превратилось в продукт. */
export function cancelSynthesis(state: GameState, flaskIndex: number): GameState {
  const reaction = state.reactions[flaskIndex]
  if (!reaction) return state

  const reactions = { ...state.reactions }
  delete reactions[flaskIndex]

  const recipe = RECIPE_BY_ID.get(reaction.recipeId)
  if (!recipe) return { ...state, reactions }

  const qty = Math.max(1, Math.floor(reaction.qty ?? 1))
  const inventory = { ...state.inventory }
  for (const input of recipe.inputs) {
    const refund = Math.floor((input.qty * qty) / 2)
    if (refund > 0) inventory[input.item] = (inventory[input.item] ?? 0) + refund
  }
  return { ...state, reactions, inventory }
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
    endsAt: now + Math.round(recipe.duration * durationFactor(state) * 1000),
    qty: 1,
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

function completeAutoReaction(state: GameState, _now: number): GameState {
  const current = state.auto.current
  if (!current) return state
  const recipe = RECIPE_BY_ID.get(current.recipeId)
  if (!recipe) return { ...state, auto: { ...state.auto, current: null } }

  const qty = Math.max(1, Math.floor(current.qty ?? 1))
  const inventory = { ...state.inventory }
  inventory[recipe.output.item] = (inventory[recipe.output.item] ?? 0) + recipe.output.qty * qty

  return {
    ...state,
    inventory,
    auto: { ...state.auto, current: null },
    synthesized: {
      ...state.synthesized,
      [recipe.id]: (state.synthesized[recipe.id] ?? 0) + qty,
    },
    crafted: state.crafted + qty,
    daily: { ...state.daily, craft: state.daily.craft + qty },
  }
}

export function needsTick(state: GameState, now: number): boolean {
  if (Object.values(state.reactions).some((reaction) => reaction && unitsDue(reaction, now) > 0)) {
    return true
  }
  if (state.auto.current && now >= state.auto.current.endsAt) return true
  if (!state.auto.current && Object.values(state.auto.enabled).some(Boolean)) return true
  if (needsAutoBuy(state)) return true
  if (now - state.marketUpdatedAt >= MARKET_INTERVAL_MS) return true
  if (state.daily.date !== todayKey(now)) return true
  return false
}

const MARKET_BOOST_TEMPLATES = [
  'Горячие новости: спрос на {name} резко вырос — цена выше рынка',
  'Городской фестиваль: {name} понадобился всем и сразу',
  'Крупная лаборатория скупает {name} — котировки поползли вверх',
]
const MARKET_DROP_TEMPLATES = [
  'Завод остановился: {name} подешевел, предложение превышает спрос',
  'Склад конкурента переполнен: {name} уходит за полцены',
  'Тихий день на рынке: {name} временно не в цене',
]

/** Генератор случайных чисел: по умолчанию Math.random, в тестах — сидированный. */
export type Rng = () => number

function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

export function rerollMarket(state: GameState, now: number, rng: Rng = Math.random): GameState {
  if (now - state.marketUpdatedAt < MARKET_INTERVAL_MS) return state

  const items = RECIPES.map((recipe) => recipe.output.item)
  const shuffledItems = shuffled(items, rng)
  const boostItems = shuffledItems.slice(0, 2)
  const dropItem = shuffledItems[2]
  const market: Record<string, number> = {}
  for (const item of boostItems) {
    market[item] = Math.round((1.4 + rng() * 0.4) * 100) / 100
  }
  if (dropItem) market[dropItem] = Math.round((0.6 + rng() * 0.2) * 100) / 100

  const boostName = itemName(boostItems[0] ?? '')
  const dropName = dropItem ? itemName(dropItem) : ''
  const boostText = MARKET_BOOST_TEMPLATES[
    Math.floor(rng() * MARKET_BOOST_TEMPLATES.length)
  ].replace('{name}', boostName)
  const dropText = dropName
    ? MARKET_DROP_TEMPLATES[Math.floor(rng() * MARKET_DROP_TEMPLATES.length)].replace(
        '{name}',
        dropName,
      )
    : ''

  return {
    ...state,
    market,
    marketUpdatedAt: now,
    marketEvent: dropText ? `${boostText}. ${dropText}` : boostText,
  }
}

const AUTO_CATCHUP_LIMIT = 100

/**
 * Догоняет автоматизацию после простоя: завершает циклы, которые должны были
 * пройти, пока вкладка была закрыта (с лимитом, чтобы не вешать интерфейс).
 */
function catchUpAuto(state: GameState, now: number): GameState {
  let next = state
  if (!next.auto.current) return advanceAuto(next, now)

  let guard = 0
  while (next.auto.current && now >= next.auto.current.endsAt && guard < AUTO_CATCHUP_LIMIT) {
    guard += 1
    const cursor = next.auto.current.endsAt
    next = completeAutoReaction(next, cursor)
    next = advanceAuto(next, cursor)
  }
  return next
}

export function tick(state: GameState, now: number): GameState {
  let next = rolloverDaily(state, now)

  const due = Object.entries(next.reactions)
    .map(([index, reaction]) => ({ index: Number(index), reaction }))
    .filter(({ reaction }) => reaction && unitsDue(reaction, now) > 0)
    .sort((a, b) => a.index - b.index)

  for (const { index, reaction } of due) {
    next = completeReaction(next, index, reaction, now)
  }

  next = catchUpAuto(next, now)
  next = applyAutoBuy(next)
  return rerollMarket(next, now)
}

// ── Заказы ─────────────────────────────────────────────────────────

function orderQuantity(chapter: number, rng: Rng = Math.random): number {
  const random = (min: number, max: number) => min + Math.floor(rng() * (max - min + 1))
  if (chapter === 1) return random(6, 10)
  if (chapter === 2) return random(4, 7)
  if (chapter === 3) return random(3, 6)
  if (chapter === 4) return random(3, 5)
  return random(2, 4)
}

export function reputationFactor(state: GameState): number {
  return 0.8 + state.reputation * 0.004
}

function createOrder(state: GameState, usedItems: Set<string>, rng: Rng = Math.random): Order | null {
  const available = availableRecipes(state)
  if (available.length === 0) return null

  const fresh = available.filter((recipe) => !usedItems.has(recipe.output.item))
  const pool = fresh.length > 0 ? fresh : available
  const recipe = pool[Math.floor(rng() * pool.length)]
  const qty = orderQuantity(recipe.chapter, rng)
  const multiplier = [2, 2.5, 3][Math.floor(rng() * 3)]
  const reward = Math.round(
    sellUnitPrice(state, recipe.output.item) * qty * multiplier * reputationFactor(state),
  )

  return {
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    itemId: recipe.output.item,
    qty,
    multiplier,
    reward,
    createdAt: Date.now(),
    chainId: `chain-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    chainStage: 1,
    chainTotal: 3,
  }
}

function createChainNext(state: GameState, previous: Order, rng: Rng = Math.random): Order | null {
  const previousProduct = PRODUCT_BY_ID.get(previous.itemId)
  const previousSell = previousProduct?.sell ?? 0
  const previousChapter = previousProduct?.chapter ?? 1
  const used = new Set(state.orders.map((order) => order.itemId))

  const candidates = availableRecipes(state).filter(
    (recipe) =>
      recipe.output.item !== previous.itemId &&
      !used.has(recipe.output.item) &&
      (recipe.sell > previousSell * 1.1 || recipe.chapter > previousChapter),
  )
  if (candidates.length === 0) return null

  const recipe = candidates[Math.floor(rng() * candidates.length)]
  const stage = (previous.chainStage ?? 1) + 1
  const qty = orderQuantity(recipe.chapter, rng)
  const multiplier = [2, 2.5, 3][Math.floor(rng() * 3)]
  const reward = Math.round(
    sellUnitPrice(state, recipe.output.item) *
      qty *
      multiplier *
      reputationFactor(state) *
      (1 + 0.15 * (stage - 1)),
  )

  return {
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    itemId: recipe.output.item,
    qty,
    multiplier,
    reward,
    createdAt: Date.now(),
    chainId: previous.chainId ?? previous.id,
    chainStage: stage,
    chainTotal: previous.chainTotal ?? 3,
  }
}

export function refillOrders(state: GameState, rng: Rng = Math.random): Order[] {
  const orders = [...state.orders]
  const used = new Set(orders.map((order) => order.itemId))
  while (orders.length < ORDER_SLOTS) {
    const order = createOrder(state, used, rng)
    if (!order) break
    orders.push(order)
    used.add(order.itemId)
  }
  return orders
}

export function fulfillOrder(state: GameState, orderId: string, rng: Rng = Math.random): GameState {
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
    reputation: Math.min(100, state.reputation + 2),
    daily: { ...state.daily, orders: state.daily.orders + 1 },
    orders: state.orders.filter((item) => item.id !== orderId),
  }

  const stage = order.chainStage ?? 1
  const total = order.chainTotal ?? 3
  let orders = next.orders
  if (stage < total && rng() < 0.7) {
    const chainNext = createChainNext(next, order, rng)
    if (chainNext) orders = [...orders, chainNext]
  }

  return { ...next, orders: refillOrders({ ...next, orders }, rng) }
}

// ── Покупки и продажи ──────────────────────────────────────────────

export function purityMultiplier(state: GameState): number {
  return state.equipment.distiller ? 1.15 : 1
}

export function sellUnitPrice(state: GameState, productId: string): number {
  const product = PRODUCT_BY_ID.get(productId)
  if (!product) return 0
  const purified = state.equipment.distiller ? (product.sell * 115) / 100 : product.sell
  return Math.round(purified * (state.market[productId] ?? 1))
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

export const QUIZ_CHAPTER_MULTIPLIERS = [1, 1.75, 2.5, 3.25, 4, 4.75, 5.5] as const

export function quizReward(state: GameState, streak: number, chapter = 1): number {
  const base = 22 + Math.min(Math.max(streak, 0), 5) * 4
  const chapterMultiplier =
    QUIZ_CHAPTER_MULTIPLIERS[Math.max(0, Math.min(MAX_CHAPTER - 1, chapter - 1))] ?? 1
  const multiplier = (state.equipment.chromatograph ? 1.5 : 1) * chapterMultiplier
  // Убывающая отдача за день: после 10 верных ответов награда вдвое меньше, после 20 — вчетверо.
  // Закрывает фарм викторины вместо синтеза, но полностью не отключает пассивный доход.
  const dailyCorrect = state.daily.quiz
  const dailyFactor = dailyCorrect >= 20 ? 0.25 : dailyCorrect >= 10 ? 0.5 : 1
  return Math.round(base * multiplier * dailyFactor)
}

// ── Reducer ────────────────────────────────────────────────────────

export type Action =
  | { type: 'BUY_RAW'; id: string; qty: number }
  | { type: 'BUY_EQUIPMENT'; id: EquipmentId }
  | { type: 'SET_AUTO_BUY_TARGET'; id: string; target: number }
  | {
      type: 'START_SYNTHESIS'
      mix: Record<string, number>
      conditions: Conditions
      now: number
      flaskIndex?: number
      batchQty?: number
    }
  | { type: 'CANCEL_SYNTHESIS'; flaskIndex: number }
  | { type: 'REPLACE_STATE'; state: GameState }
  | { type: 'TICK'; now: number }
  | { type: 'TOGGLE_AUTO'; recipeId: string; now: number }
  | { type: 'FULFILL_ORDER'; orderId: string }
  | { type: 'SELL'; productId: string; qty: number }
  | { type: 'SELL_ALL' }
  | { type: 'ANSWER_QUIZ'; correct: boolean; reward: number; streak: number }
  | { type: 'CLAIM_DAILY' }
  | { type: 'SET_SETTINGS'; settings: Partial<VisualSettings> }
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
    case 'SET_AUTO_BUY_TARGET':
      return setAutoBuyTarget(state, action.id, action.target)
    case 'START_SYNTHESIS':
      return startSynthesis(
        state,
        action.mix,
        action.conditions,
        action.now,
        action.flaskIndex ?? 0,
        action.batchQty ?? 1,
      )
    case 'CANCEL_SYNTHESIS':
      return cancelSynthesis(state, action.flaskIndex)
    case 'REPLACE_STATE':
      return action.state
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
        daily: action.correct
          ? { ...state.daily, quiz: state.daily.quiz + 1 }
          : state.daily,
        quiz: {
          correct: state.quiz.correct + (action.correct ? 1 : 0),
          wrong: state.quiz.wrong + (action.correct ? 0 : 1),
          bestStreak: Math.max(state.quiz.bestStreak, action.streak),
        },
      }
    case 'CLAIM_DAILY':
      return claimDaily(state)
    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.settings } }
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
