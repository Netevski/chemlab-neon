import { createInitialState, SAVE_KEY, SAVE_VERSION } from './logic'
import type { GameState } from './types'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function loadState(): GameState {
  const fallback = createInitialState()
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    if (!raw) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== SAVE_VERSION) return fallback

    const inventory: Record<string, number> = {}
    if (isRecord(parsed.inventory)) {
      for (const [key, value] of Object.entries(parsed.inventory)) {
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
          inventory[key] = Math.floor(value)
        }
      }
    }

    const savedEquipment = isRecord(parsed.equipment)
      ? (parsed.equipment as Partial<GameState['equipment']>)
      : {}
    const savedQuiz = isRecord(parsed.quiz)
      ? (parsed.quiz as Partial<GameState['quiz']>)
      : {}

    return {
      ...fallback,
      ...(parsed as Partial<GameState>),
      inventory,
      equipment: {
        ...fallback.equipment,
        ...savedEquipment,
      },
      quiz: {
        ...fallback.quiz,
        ...savedQuiz,
      },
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
