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
  flask2: boolean
  flask3: boolean
  stirrer: boolean
  thermostat: boolean
  condenserFlask: boolean
}

export interface ActiveReaction {
  recipeId: string
  startedAt: number
  endsAt: number
  /** Размер партии: сколько одинаковых синтезов идёт подряд в этой колбе. */
  qty: number
  /** Исходный размер партии (для итогового отчёта после частичных завершений). */
  totalQty?: number
}

export interface Order {
  id: string
  itemId: string
  qty: number
  multiplier: number
  reward: number
  createdAt: number
  chainId?: string
  chainStage?: number
  chainTotal?: number
}

export type TickerSpeed = 'fast' | 'normal' | 'slow'

export interface VisualSettings {
  animations: boolean
  glow: boolean
  ticker: boolean
  tickerSpeed: TickerSpeed
  accent: string
  compact: boolean
}

export interface DailyState {
  date: string
  craft: number
  orders: number
  quiz: number
  claimed: boolean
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
  /** Ручные синтезы по колбам: ключ — индекс колбы (0, 1, 2). */
  reactions: Record<number, ActiveReaction>
  /** Целевые запасы сырья для автозакупки: id реагента -> нужное количество. */
  autoBuyTargets: Record<string, number>
  /** Автоматическая линия (проточный реактор / роботизированная линия). */
  auto: AutoState
  orders: Order[]
  lastCompleted: { recipeId: string; at: number; auto: boolean; qty: number } | null
  crafted: number
  soldCount: number
  salesEarned: number
  ordersFilled: number
  orderEarned: number
  /** Множители рыночной цены по веществам (события рынка). */
  market: Record<string, number>
  marketUpdatedAt: number
  marketEvent: string
  /** Репутация лаборатории 0–100, влияет на награды заказов. */
  reputation: number
  daily: DailyState
  settings: VisualSettings
  quizEarned: number
  quiz: QuizStats
  seenIntro: boolean
  victorySeen: boolean
  sound: boolean
  startedAt: number
}

export type Tab = 'lab' | 'synthesis' | 'orders' | 'stand' | 'reference' | 'quiz' | 'analysis'

export type ToastKind = 'ok' | 'err' | 'info'
