export type HeatLevel = 0 | 1 | 2 | 3

export interface Conditions {
  heat: HeatLevel
  catalyst: boolean
  condenser: boolean
  uv: boolean
  pressure: boolean
}

export interface EquipmentState {
  gasGenerator: boolean
  burner: boolean
  uv: boolean
  bunsen: boolean
  catalyst: boolean
  condenser: boolean
  muffle: boolean
  autoclave: boolean
  distiller: boolean
  chromatograph: boolean
  flowReactor: boolean
  roboticLine: boolean
}

export interface ActiveReaction {
  recipeId: string
  startedAt: number
  endsAt: number
}

export interface Order {
  id: string
  itemId: string
  qty: number
  multiplier: number
  reward: number
  createdAt: number
}

export interface AutoState {
  current: ActiveReaction | null
  enabled: Record<string, boolean>
}

export interface QuizStats {
  correct: number
  wrong: number
  bestStreak: number
}

export interface GameState {
  version: number
  money: number
  /** Количество каждого предмета: сырьё, промежуточные и готовые вещества. */
  inventory: Record<string, number>
  equipment: EquipmentState
  /** Сколько раз каждое вещество было успешно синтезировано. */
  synthesized: Record<string, number>
  /** Ручной синтез на лабораторном стенде. */
  active: ActiveReaction | null
  /** Автоматическая линия (проточный реактор / роботизированная линия). */
  auto: AutoState
  orders: Order[]
  lastCompleted: { recipeId: string; at: number; auto: boolean } | null
  crafted: number
  soldCount: number
  salesEarned: number
  ordersFilled: number
  orderEarned: number
  quizEarned: number
  quiz: QuizStats
  seenIntro: boolean
  victorySeen: boolean
  sound: boolean
  startedAt: number
}

export type Tab = 'lab' | 'synthesis' | 'orders' | 'stand' | 'reference' | 'quiz'

export type ToastKind = 'ok' | 'err' | 'info'
