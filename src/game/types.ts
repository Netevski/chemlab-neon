export interface EquipmentState {
  /** Уровень нагрева: 0 — нет горелки, 1–3 — горелки I–III. */
  heat: number
  catalyst: boolean
  condenser: boolean
  /** 0 — нет очистки, 1 — +15%, 2 — +30%. */
  purityLevel: number
  analyzer: boolean
}

export interface QuizStats {
  correct: number
  wrong: number
  bestStreak: number
}

export interface GameState {
  version: number
  money: number
  /** Количество каждого предмета: сырьё и синтезированные вещества. */
  inventory: Record<string, number>
  equipment: EquipmentState
  /** Суммарная выручка от продаж — двигает главы. */
  salesEarned: number
  /** Сколько заработано на викторине. */
  quizEarned: number
  crafted: number
  soldCount: number
  quiz: QuizStats
  seenIntro: boolean
  victorySeen: boolean
  sound: boolean
  startedAt: number
}

export type Tab = 'lab' | 'synthesis' | 'shop' | 'quiz'

export type ToastKind = 'ok' | 'err' | 'info'
