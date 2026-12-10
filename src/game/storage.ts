import { INITIAL_EQUIPMENT } from '../data/equipment'
import {
  createInitialState,
  DEFAULT_SETTINGS,
  refillOrders,
  SAVE_KEY,
  SAVE_VERSION,
} from './logic'
import type { ActiveReaction, GameState, TickerSpeed, VisualSettings } from './types'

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

function cleanReactions(value: unknown): Record<number, ActiveReaction> {
  const reactions: Record<number, ActiveReaction> = {}
  if (!isRecord(value)) return reactions
  for (const [key, item] of Object.entries(value)) {
    const index = Number(key)
    if (!Number.isInteger(index) || index < 0 || index > 2 || !isRecord(item)) continue
    const recipeId = String(item.recipeId ?? '')
    const startedAt = Number(item.startedAt)
    const endsAt = Number(item.endsAt)
    if (!recipeId || !Number.isFinite(startedAt) || !Number.isFinite(endsAt)) continue
    const qty = Number(item.qty)
    reactions[index] = {
      recipeId,
      startedAt,
      endsAt,
      qty: Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 1,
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

export function loadState(): GameState {
  const fallback = createInitialState()
  if (typeof window === 'undefined') return fallback

  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    if (!raw) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== SAVE_VERSION) return fallback

    const equipment = {
      ...INITIAL_EQUIPMENT,
      ...(isRecord(parsed.equipment) ? parsed.equipment : {}),
    }
    const quiz = {
      ...fallback.quiz,
      ...(isRecord(parsed.quiz) ? parsed.quiz : {}),
    }
    const autoRaw = isRecord(parsed.auto) ? parsed.auto : {}
    const auto = {
      current: isRecord(autoRaw.current)
        ? {
            recipeId: String(autoRaw.current.recipeId),
            startedAt: Number(autoRaw.current.startedAt) || 0,
            endsAt: Number(autoRaw.current.endsAt) || 0,
            qty: Math.max(1, Math.floor(Number(autoRaw.current.qty) || 1)),
          }
        : null,
      enabled: isRecord(autoRaw.enabled)
        ? (Object.fromEntries(
            Object.entries(autoRaw.enabled).filter(([, value]) => value === true),
          ) as Record<string, boolean>)
        : {},
    }

    const dailyRaw = isRecord(parsed.daily) ? parsed.daily : {}
    const daily = {
      date: typeof dailyRaw.date === 'string' ? dailyRaw.date : fallback.daily.date,
      craft: Math.max(0, Math.floor(Number(dailyRaw.craft) || 0)),
      orders: Math.max(0, Math.floor(Number(dailyRaw.orders) || 0)),
      quiz: Math.max(0, Math.floor(Number(dailyRaw.quiz) || 0)),
      claimed: dailyRaw.claimed === true,
    }
    const reputationRaw = Number(parsed.reputation)
    const reputation = Number.isFinite(reputationRaw)
      ? Math.max(0, Math.min(100, Math.floor(reputationRaw)))
      : fallback.reputation
    const marketUpdatedAt = Number(parsed.marketUpdatedAt)
    const settingsRaw = isRecord(parsed.settings) ? parsed.settings : {}
    const tickerSpeed: TickerSpeed =
      settingsRaw.tickerSpeed === 'fast' || settingsRaw.tickerSpeed === 'slow'
        ? settingsRaw.tickerSpeed
        : DEFAULT_SETTINGS.tickerSpeed
    const settings: VisualSettings = {
      animations:
        typeof settingsRaw.animations === 'boolean'
          ? settingsRaw.animations
          : DEFAULT_SETTINGS.animations,
      glow:
        typeof settingsRaw.glow === 'boolean' ? settingsRaw.glow : DEFAULT_SETTINGS.glow,
      ticker:
        typeof settingsRaw.ticker === 'boolean'
          ? settingsRaw.ticker
          : DEFAULT_SETTINGS.ticker,
      tickerSpeed,
      accent:
        typeof settingsRaw.accent === 'string' && settingsRaw.accent.startsWith('#')
          ? settingsRaw.accent
          : DEFAULT_SETTINGS.accent,
      compact:
        typeof settingsRaw.compact === 'boolean'
          ? settingsRaw.compact
          : DEFAULT_SETTINGS.compact,
    }

    const state: GameState = {
      ...fallback,
      ...(parsed as Partial<GameState>),
      inventory: cleanInventory(parsed.inventory),
      equipment,
      synthesized: cleanCounters(parsed.synthesized),
      reactions: cleanReactions(parsed.reactions),
      autoBuyTargets: cleanCounters(parsed.autoBuyTargets),
      orders: Array.isArray(parsed.orders) ? (parsed.orders as GameState['orders']) : [],
      market: cleanMarket(parsed.market),
      marketUpdatedAt: Number.isFinite(marketUpdatedAt) ? marketUpdatedAt : fallback.marketUpdatedAt,
      marketEvent:
        typeof parsed.marketEvent === 'string' && parsed.marketEvent
          ? parsed.marketEvent
          : fallback.marketEvent,
      reputation,
      daily,
      settings,
      auto,
      quiz,
    }

    return {
      ...state,
      orders: refillOrders(state),
    }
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
