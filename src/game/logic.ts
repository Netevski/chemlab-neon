import { CHAPTERS, MAX_CHAPTER, chapterById, type Chapter } from '../data/chapters'
import {
  EQUIPMENT_BY_ID,
  HEAT_LABELS,
  type EquipmentDef,
} from '../data/equipment'
import { RAW_BY_ID, RAW_MATERIALS } from '../data/rawMaterials'
import {
  PRODUCTS,
  PRODUCT_BY_ID,
  RECIPE_BY_ID,
  RECIPES,
  requirementLabels,
  type Recipe,
  type RecipeRequirement,
} from '../data/recipes'
import type { GameState } from './types'

export const SAVE_VERSION = 1
export const SAVE_KEY = 'chemlab-neon-save-v1'
export const START_MONEY = 160

export function createInitialState(): GameState {
  return {
    version: SAVE_VERSION,
    money: START_MONEY,
    inventory: {},
    equipment: {
      heat: 0,
      catalyst: false,
      condenser: false,
      purityLevel: 0,
      analyzer: false,
    },
    salesEarned: 0,
    quizEarned: 0,
    crafted: 0,
    soldCount: 0,
    quiz: { correct: 0, wrong: 0, bestStreak: 0 },
    seenIntro: false,
    victorySeen: false,
    sound: true,
    startedAt: Date.now(),
  }
}

const ITEM_NAMES = new Map<string, string>([
  ...RAW_MATERIALS.map((raw) => [raw.id, raw.name] as const),
  ...PRODUCTS.map((product) => [product.id, product.name] as const),
])

const ITEM_FORMULAS = new Map<string, string>([
  ...RAW_MATERIALS.map((raw) => [raw.id, raw.formula] as const),
  ...PRODUCTS.map((product) => [product.id, product.formula] as const),
])

export const itemName = (id: string): string => ITEM_NAMES.get(id) ?? id
export const itemFormula = (id: string): string => ITEM_FORMULAS.get(id) ?? ''

/** Сколько глав уже закрыто по выручке. */
export function completedChapters(state: GameState): number {
  return CHAPTERS.filter((chapter) => state.salesEarned >= chapter.goal).length
}

/** Текущая (последняя открытая) глава. */
export function currentChapter(state: GameState): Chapter {
  return chapterById(Math.min(completedChapters(state) + 1, MAX_CHAPTER))
}

export function unlockedChapterCount(state: GameState): number {
  return Math.min(completedChapters(state) + 1, MAX_CHAPTER)
}

export function isChapterUnlocked(state: GameState, chapter: number): boolean {
  return chapter <= unlockedChapterCount(state)
}

export function purityMultiplier(state: GameState): number {
  return [1, 1.15, 1.3][state.equipment.purityLevel] ?? 1
}

export function sellUnitPrice(state: GameState, productId: string): number {
  const product = PRODUCT_BY_ID.get(productId)
  if (!product) return 0
  return Math.round(product.sell * purityMultiplier(state))
}

export function quizReward(state: GameState, streak: number): number {
  const base = 22 + Math.min(Math.max(streak, 0), 5) * 4
  return Math.round(base * (state.equipment.analyzer ? 1.5 : 1))
}

export interface EquipmentCheck {
  ok: boolean
  missing: string[]
}

export function missingEquipment(state: GameState, requires: RecipeRequirement): string[] {
  const missing: string[] = []
  if (requires.heat && state.equipment.heat < requires.heat) {
    missing.push(`Горелка ${HEAT_LABELS[requires.heat]}`)
  }
  if (requires.catalyst && !state.equipment.catalyst) missing.push('Катализатор')
  if (requires.condenser && !state.equipment.condenser) missing.push('Холодильник')
  return missing
}

export interface InputsCheck {
  ok: boolean
  missing: { name: string; qty: number }[]
}

export function missingInputs(state: GameState, recipe: Recipe): InputsCheck {
  const missing: { name: string; qty: number }[] = []
  for (const input of recipe.inputs) {
    const have = state.inventory[input.item] ?? 0
    if (have < input.qty) {
      missing.push({ name: itemName(input.item), qty: input.qty - have })
    }
  }
  return { ok: missing.length === 0, missing }
}

export interface CraftCheck {
  ok: boolean
  reason?: string
}

export function canCraft(state: GameState, recipe: Recipe): CraftCheck {
  if (!isChapterUnlocked(state, recipe.chapter)) {
    return { ok: false, reason: `Откроется в главе ${recipe.chapter}` }
  }
  const equipment = missingEquipment(state, recipe.requires)
  if (equipment.length > 0) {
    return { ok: false, reason: `Нужно: ${equipment.join(', ')}` }
  }
  const inputs = missingInputs(state, recipe)
  if (!inputs.ok) {
    return {
      ok: false,
      reason: `Не хватает: ${inputs.missing.map((item) => `${item.name} ×${item.qty}`).join(', ')}`,
    }
  }
  return { ok: true }
}

export function canAfford(state: GameState, cost: number): boolean {
  return state.money >= cost
}

// ── Действия (чистые функции, удобно тестировать) ──────────────────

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

export function craft(state: GameState, recipeId: string): GameState {
  const recipe = RECIPE_BY_ID.get(recipeId)
  if (!recipe || !canCraft(state, recipe).ok) return state
  const inventory = { ...state.inventory }
  for (const input of recipe.inputs) {
    inventory[input.item] = (inventory[input.item] ?? 0) - input.qty
  }
  inventory[recipe.output.item] =
    (inventory[recipe.output.item] ?? 0) + recipe.output.qty
  return { ...state, inventory, crafted: state.crafted + 1 }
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
  for (const product of PRODUCTS) {
    const amount = next.inventory[product.id] ?? 0
    if (amount > 0) next = sell(next, product.id, amount)
  }
  return next
}

export function hasEquipment(state: GameState, def: EquipmentDef): boolean {
  switch (def.effect.kind) {
    case 'heat':
      return state.equipment.heat >= def.effect.level
    case 'catalyst':
      return state.equipment.catalyst
    case 'condenser':
      return state.equipment.condenser
    case 'purity':
      return state.equipment.purityLevel >= def.effect.level
    case 'analyzer':
      return state.equipment.analyzer
  }
}

export function equipmentLockReason(state: GameState, def: EquipmentDef): string | null {
  if (!def.requires) return null
  const required = EQUIPMENT_BY_ID.get(def.requires)
  if (!required) return null
  return hasEquipment(state, required) ? null : `Сначала купите «${required.name}»`
}

export function buyEquipment(state: GameState, id: string): GameState {
  const def = EQUIPMENT_BY_ID.get(id)
  if (!def || hasEquipment(state, def)) return state
  if (equipmentLockReason(state, def)) return state
  if (state.money < def.cost) return state

  const equipment = { ...state.equipment }
  switch (def.effect.kind) {
    case 'heat':
      equipment.heat = Math.max(equipment.heat, def.effect.level)
      break
    case 'catalyst':
      equipment.catalyst = true
      break
    case 'condenser':
      equipment.condenser = true
      break
    case 'purity':
      equipment.purityLevel = Math.max(equipment.purityLevel, def.effect.level)
      break
    case 'analyzer':
      equipment.analyzer = true
      break
  }
  return { ...state, money: state.money - def.cost, equipment }
}

// ── Reducer ────────────────────────────────────────────────────────

export type Action =
  | { type: 'BUY_RAW'; id: string; qty: number }
  | { type: 'CRAFT'; recipeId: string }
  | { type: 'SELL'; productId: string; qty: number }
  | { type: 'SELL_ALL' }
  | { type: 'BUY_EQUIPMENT'; id: string }
  | { type: 'ANSWER_QUIZ'; correct: boolean; reward: number; streak: number }
  | { type: 'SKIP_INTRO' }
  | { type: 'SEEN_VICTORY' }
  | { type: 'TOGGLE_SOUND' }
  | { type: 'RESET' }

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'BUY_RAW':
      return buyRaw(state, action.id, action.qty)
    case 'CRAFT':
      return craft(state, action.recipeId)
    case 'SELL':
      return sell(state, action.productId, action.qty)
    case 'SELL_ALL':
      return sellAll(state)
    case 'BUY_EQUIPMENT':
      return buyEquipment(state, action.id)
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
      return { ...createInitialState(), seenIntro: true, sound: state.sound }
    default:
      return state
  }
}

export { CHAPTERS, MAX_CHAPTER, PRODUCTS, RECIPES, requirementLabels }
