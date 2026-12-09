import { INITIAL_EQUIPMENT } from '../data/equipment'
import {
  createInitialState,
  refillOrders,
  SAVE_KEY,
  SAVE_VERSION,
} from './logic'
import type { GameState } from './types'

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
          }
        : null,
      enabled: isRecord(autoRaw.enabled)
        ? (Object.fromEntries(
            Object.entries(autoRaw.enabled).filter(([, value]) => value === true),
          ) as Record<string, boolean>)
        : {},
    }

    const state: GameState = {
      ...fallback,
      ...(parsed as Partial<GameState>),
      inventory: cleanInventory(parsed.inventory),
      equipment,
      synthesized: cleanCounters(parsed.synthesized),
      orders: Array.isArray(parsed.orders) ? (parsed.orders as GameState['orders']) : [],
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
