import { INITIAL_EQUIPMENT } from '../data/equipment'
import { PRODUCT_BY_ID, RECIPE_BY_ID } from '../data/recipes'
import {
  createInitialState,
  DEFAULT_SETTINGS,
  ORDER_SLOTS,
  refillOrders,
  SAVE_KEY,
  SAVE_VERSION,
} from './logic'
import type {
  ActiveReaction,
  EquipmentState,
  GameState,
  Order,
  TickerSpeed,
  VisualSettings,
} from './types'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function cleanInventory(value: unknown): Record<string, number> {
  const inventory: Record<string, number> = {}
  if (!isRecord(value)) return inventory
  for (const [key, amount] of Object.entries(value)) {
    if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) {
      inventory[key] = Math.floor(amount)
    }
  }
  return inventory
}

function clampedInt(value: unknown, fallback: number): number {
  const num = Number(value)
  return Number.isFinite(num) ? Math.max(0, Math.floor(num)) : fallback
}

function cleanReactions(value: unknown): Record<number, ActiveReaction> {
  const reactions: Record<number, ActiveReaction> = {}
  if (!isRecord(value)) return reactions
  for (const [key, item] of Object.entries(value)) {
    const index = Number(key)
    if (!Number.isInteger(index) || index < 0 || index > 2 || !isRecord(item)) continue
    const recipeId = String(item.recipeId ?? '')
    const startedAt = Number(item.startedAt)
    const endsAt = Number(item.endsAt)
    if (!recipeId || !RECIPE_BY_ID.has(recipeId)) continue
    if (!Number.isFinite(startedAt) || !Number.isFinite(endsAt) || endsAt < startedAt) continue
    const qty = Number(item.qty)
    const safeQty = Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 1
    const totalQty = Number(item.totalQty)
    reactions[index] = {
      recipeId,
      startedAt,
      endsAt,
      qty: safeQty,
      totalQty:
        Number.isFinite(totalQty) && totalQty > 0 ? Math.max(safeQty, Math.floor(totalQty)) : safeQty,
    }
  }
  return reactions
}

function cleanMarket(value: unknown): Record<string, number> {
  const market: Record<string, number> = {}
  if (!isRecord(value)) return market
  for (const [key, amount] of Object.entries(value)) {
    if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) {
      market[key] = Math.round(amount * 100) / 100
    }
  }
  return market
}

function cleanCounters(value: unknown): Record<string, number> {
  const counters: Record<string, number> = {}
  if (!isRecord(value)) return counters
  for (const [key, amount] of Object.entries(value)) {
    if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) {
      counters[key] = Math.floor(amount)
    }
  }
  return counters
}

function cleanEquipment(value: unknown): EquipmentState {
  const equipment: EquipmentState = { ...INITIAL_EQUIPMENT }
  if (!isRecord(value)) return equipment
  for (const key of Object.keys(INITIAL_EQUIPMENT) as (keyof EquipmentState)[]) {
    if (typeof value[key] === 'boolean') equipment[key] = value[key]
  }
  return equipment
}

function cleanOrders(value: unknown): Order[] {
  const orders: Order[] = []
  if (!Array.isArray(value)) return orders
  for (const [index, item] of value.entries()) {
    if (orders.length >= ORDER_SLOTS) break
    if (!isRecord(item)) continue
    const itemId = String(item.itemId ?? '')
    if (!PRODUCT_BY_ID.has(itemId)) continue
    const qty = Number(item.qty)
    const reward = Number(item.reward)
    if (!Number.isFinite(qty) || qty < 1) continue
    if (!Number.isFinite(reward) || reward < 0) continue
    const multiplierRaw = Number(item.multiplier)
    const createdAt = Number(item.createdAt)
    const order: Order = {
      id: typeof item.id === 'string' && item.id ? item.id : `ord-imported-${index}`,
      itemId,
      qty: Math.floor(qty),
      multiplier:
        Number.isFinite(multiplierRaw) && multiplierRaw > 0
          ? Math.min(10, Math.max(0.1, multiplierRaw))
          : 2,
      reward: Math.round(reward),
      createdAt: Number.isFinite(createdAt) ? Math.floor(createdAt) : 0,
    }
    if (typeof item.chainId === 'string' && item.chainId) order.chainId = item.chainId
    const chainStage = Number(item.chainStage)
    if (Number.isFinite(chainStage) && chainStage >= 1) order.chainStage = Math.floor(chainStage)
    const chainTotal = Number(item.chainTotal)
    if (Number.isFinite(chainTotal) && chainTotal >= 1) order.chainTotal = Math.floor(chainTotal)
    orders.push(order)
  }
  return orders
}

function cleanLastCompleted(value: unknown): GameState['lastCompleted'] {
  if (!isRecord(value)) return null
  const recipeId = String(value.recipeId ?? '')
  const at = Number(value.at)
  if (!recipeId || !RECIPE_BY_ID.has(recipeId) || !Number.isFinite(at)) return null
  return {
    recipeId,
    at: Math.floor(at),
    auto: value.auto === true,
    qty: clampedInt(value.qty, 1) || 1,
  }
}

function cleanAuto(value: unknown, fallback: GameState['auto']): GameState['auto'] {
  const autoRaw = isRecord(value) ? value : {}
  let current: ActiveReaction | null = null
  if (isRecord(autoRaw.current)) {
    const recipeId = String(autoRaw.current.recipeId ?? '')
    const startedAt = Number(autoRaw.current.startedAt)
    const endsAt = Number(autoRaw.current.endsAt)
    if (recipeId && RECIPE_BY_ID.has(recipeId) && Number.isFinite(startedAt) && Number.isFinite(endsAt)) {
      const qty = Math.max(1, Math.floor(Number(autoRaw.current.qty) || 1))
      current = { recipeId, startedAt, endsAt, qty, totalQty: qty }
    }
  }
  return {
    current,
    enabled: isRecord(autoRaw.enabled)
      ? (Object.fromEntries(
          Object.entries(autoRaw.enabled).filter(
            ([key, enabled]) => enabled === true && RECIPE_BY_ID.has(key),
          ),
        ) as Record<string, boolean>)
      : fallback.enabled,
  }
}

function cleanDaily(value: unknown, fallback: GameState['daily']): GameState['daily'] {
  const dailyRaw = isRecord(value) ? value : {}
  return {
    date: typeof dailyRaw.date === 'string' && dailyRaw.date ? dailyRaw.date : fallback.date,
    craft: clampedInt(dailyRaw.craft, 0),
    orders: clampedInt(dailyRaw.orders, 0),
    quiz: clampedInt(dailyRaw.quiz, 0),
    claimed: dailyRaw.claimed === true,
  }
}

function cleanSettings(value: unknown): VisualSettings {
  const settingsRaw = isRecord(value) ? value : {}
  const tickerSpeed: TickerSpeed =
    settingsRaw.tickerSpeed === 'fast' || settingsRaw.tickerSpeed === 'slow'
      ? settingsRaw.tickerSpeed
      : DEFAULT_SETTINGS.tickerSpeed
  return {
    animations:
      typeof settingsRaw.animations === 'boolean'
        ? settingsRaw.animations
        : DEFAULT_SETTINGS.animations,
    glow:
      typeof settingsRaw.glow === 'boolean' ? settingsRaw.glow : DEFAULT_SETTINGS.glow,
    ticker:
      typeof settingsRaw.ticker === 'boolean' ? settingsRaw.ticker : DEFAULT_SETTINGS.ticker,
    tickerSpeed,
    accent:
      typeof settingsRaw.accent === 'string' && settingsRaw.accent.startsWith('#')
        ? settingsRaw.accent
        : DEFAULT_SETTINGS.accent,
    compact:
      typeof settingsRaw.compact === 'boolean' ? settingsRaw.compact : DEFAULT_SETTINGS.compact,
  }
}

function cleanQuizStats(value: unknown, fallback: GameState['quiz']): GameState['quiz'] {
  const quizRaw = isRecord(value) ? value : {}
  return {
    correct: clampedInt(quizRaw.correct, fallback.correct),
    wrong: clampedInt(quizRaw.wrong, fallback.wrong),
    bestStreak: clampedInt(quizRaw.bestStreak, fallback.bestStreak),
  }
}

/**
 * Приводит распарсенный сейв любой поддерживаемой версии к актуальному GameState.
 * Это и есть миграция: поля, отсутствовавшие в старых версиях, заполняются дефолтами,
 * битые значения заменяются безопасными. Прогресс при этом не теряется.
 */
function sanitizeState(parsed: Record<string, unknown>, fallback: GameState): GameState {
  const reputationRaw = Number(parsed.reputation)
  const marketUpdatedAt = Number(parsed.marketUpdatedAt)
  const startedAt = Number(parsed.startedAt)
  const draft: GameState = {
    ...fallback,
    version: SAVE_VERSION,
    money: clampedInt(parsed.money, fallback.money),
    inventory: cleanInventory(parsed.inventory),
    equipment: cleanEquipment(parsed.equipment),
    synthesized: cleanCounters(parsed.synthesized),
    reactions: cleanReactions(parsed.reactions),
    autoBuyTargets: cleanCounters(parsed.autoBuyTargets),
    auto: cleanAuto(parsed.auto, fallback.auto),
    orders: cleanOrders(parsed.orders),
    lastCompleted: cleanLastCompleted(parsed.lastCompleted),
    crafted: clampedInt(parsed.crafted, fallback.crafted),
    soldCount: clampedInt(parsed.soldCount, fallback.soldCount),
    salesEarned: clampedInt(parsed.salesEarned, fallback.salesEarned),
    ordersFilled: clampedInt(parsed.ordersFilled, fallback.ordersFilled),
    orderEarned: clampedInt(parsed.orderEarned, fallback.orderEarned),
    market: cleanMarket(parsed.market),
    marketUpdatedAt: Number.isFinite(marketUpdatedAt)
      ? Math.floor(marketUpdatedAt)
      : fallback.marketUpdatedAt,
    marketEvent:
      typeof parsed.marketEvent === 'string' && parsed.marketEvent
        ? parsed.marketEvent
        : fallback.marketEvent,
    reputation: Number.isFinite(reputationRaw)
      ? Math.max(0, Math.min(100, Math.floor(reputationRaw)))
      : fallback.reputation,
    daily: cleanDaily(parsed.daily, fallback.daily),
    settings: cleanSettings(parsed.settings),
    quizEarned: clampedInt(parsed.quizEarned, fallback.quizEarned),
    quiz: cleanQuizStats(parsed.quiz, fallback.quiz),
    seenIntro: parsed.seenIntro === true,
    victorySeen: parsed.victorySeen === true,
    sound: typeof parsed.sound === 'boolean' ? parsed.sound : fallback.sound,
    startedAt:
      Number.isFinite(startedAt) && startedAt > 0 ? Math.floor(startedAt) : fallback.startedAt,
  }
  return { ...draft, orders: refillOrders(draft) }
}

/** Парсит и санитизирует JSON сейва. Возвращает null для полностью невалидных данных. */
export function parseSaveJson(raw: string): GameState | null {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return null
    const version = Number(parsed.version)
    if (!Number.isFinite(version) || version < 1 || version > SAVE_VERSION) return null
    return sanitizeState(parsed, createInitialState())
  } catch {
    return null
  }
}

const SAVE_BACKUP_PREFIX = `${SAVE_KEY}-backup-`
const MAX_SAVE_BACKUPS = 3

/** Сохраняет сырой сейв перед тем, как игра запишет поверх него новое состояние. */
function backupRawSave(raw: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(`${SAVE_BACKUP_PREFIX}${Date.now()}`, raw)
    const keys: string[] = []
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i)
      if (key && key.startsWith(SAVE_BACKUP_PREFIX)) keys.push(key)
    }
    keys.sort()
    while (keys.length > MAX_SAVE_BACKUPS) {
      const oldest = keys.shift()
      if (oldest) window.localStorage.removeItem(oldest)
    }
  } catch {
    // Приватный режим или переполненное хранилище: бэкап — лучшее усилие, не обязательство.
  }
}

export function loadState(): GameState {
  const fallback = createInitialState()
  if (typeof window === 'undefined') return fallback

  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    if (!raw) return fallback
    const parsed = parseSaveJson(raw)
    if (parsed) return parsed
    // Сейв не читается (повреждён или из более новой версии игры):
    // сохраняем оригинал в бэкап, чтобы его можно было восстановить вручную.
    backupRawSave(raw)
    return fallback
  } catch {
    return fallback
  }
}

export function saveState(state: GameState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch {
    // Приватный режим или переполненное хранилище: игра продолжает работать в памяти.
  }
}

/** Экспорт текущего состояния в JSON-строку для скачивания/переноса прогресса. */
export function exportSave(state: GameState): string {
  return JSON.stringify(state)
}

/** Импорт сейва из JSON. null — данные не прошли даже базовую проверку версии и структуры. */
export function importSave(json: string): GameState | null {
  return parseSaveJson(json)
}
