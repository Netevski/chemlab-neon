import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { unlockedAchievements } from './data/achievements'
import { chapterById, MAX_CHAPTER } from './data/chapters'
import { EQUIPMENT_BY_ID, type EquipmentId } from './data/equipment'
import { RAW_BY_ID } from './data/rawMaterials'
import { PRODUCTS, RECIPE_BY_ID } from './data/recipes'
import {
  applyAutoBuy,
  completedChapters,
  dailyComplete,
  equipmentLockReason,
  evaluateMix,
  hasEquipment,
  needsTick,
  reducer,
  sellUnitPrice,
  unlockedChapterCount,
  type MixResult,
} from './game/logic'
import { exportSave, importSave, loadState, saveState } from './game/storage'
import { money } from './game/format'
import { playSfx } from './game/sound'
import type { Conditions, Tab, ToastKind, VisualSettings } from './game/types'
import { AnalysisScreen } from './components/AnalysisScreen'
import { BottomNav } from './components/BottomNav'
import { Header } from './components/Header'
import { LabScreen } from './components/LabScreen'
import { OrdersScreen } from './components/OrdersScreen'
import { ReferenceScreen } from './components/ReferenceScreen'
import { StandScreen } from './components/StandScreen'
import { SynthesisScreen } from './components/SynthesisScreen'
import { QuizScreen } from './components/QuizScreen'
import {
  IntroModal,
  LevelUpModal,
  SettingsModal,
  VictoryModal,
} from './components/Modals'

interface Toast {
  id: number
  text: string
  kind: ToastKind
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [tab, setTab] = useState<Tab>('lab')
  const [toasts, setToasts] = useState<Toast[]>([])
  const toast = toasts[0] ?? null
  const [introOpen, setIntroOpen] = useState(!state.seenIntro)
  const [levelUpChapter, setLevelUpChapter] = useState<number | null>(null)
  const [victoryOpen, setVictoryOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const toastId = useRef(0)
  const stateRef = useRef(state)
  const lastCompletedRef = useRef(state.lastCompleted?.at ?? 0)
  const achievementsRef = useRef<Set<string> | null>(null)
  const completed = completedChapters(state)
  const unlocked = unlockedChapterCount(state)
  const previousUnlocked = useRef(unlocked)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    if (!toast) return
    const shownId = toast.id
    const timer = window.setTimeout(
      () => setToasts((prev) => prev.filter((item) => item.id !== shownId)),
      2800,
    )
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (unlocked > previousUnlocked.current) {
      previousUnlocked.current = unlocked
      if (unlocked <= MAX_CHAPTER) setLevelUpChapter(unlocked)
    }
  }, [unlocked])

  useEffect(() => {
    if (completed >= MAX_CHAPTER && !state.victorySeen) {
      dispatch({ type: 'SEEN_VICTORY' })
      setVictoryOpen(true)
    }
  }, [completed, state.victorySeen])

  useEffect(() => {
    dispatch({ type: 'TICK', now: Date.now() })
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = stateRef.current
      const now = Date.now()
      if (needsTick(current, now)) dispatch({ type: 'TICK', now })
    }, 700)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [tab])

  const notify = useCallback((text: string, kind: ToastKind = 'ok') => {
    toastId.current += 1
    const id = toastId.current
    setToasts((prev) => [...prev.slice(-2), { id, text, kind }])
  }, [])

  const sfx = useCallback(
    (name: 'click' | 'ok' | 'error' | 'coin' | 'correct') => {
      playSfx(name, state.sound)
    },
    [state.sound],
  )

  useEffect(() => {
    const completedReaction = state.lastCompleted
    if (!completedReaction || completedReaction.at <= lastCompletedRef.current) return
    lastCompletedRef.current = completedReaction.at
    if (completedReaction.auto) return
    const recipe = RECIPE_BY_ID.get(completedReaction.recipeId)
    if (recipe) {
      const total = recipe.output.qty * (completedReaction.qty ?? 1)
      notify(`Синтез завершён: ${recipe.name} ×${total}`, 'ok')
      sfx('ok')
    }
  }, [state.lastCompleted, notify, sfx])

  useEffect(() => {
    const unlockedNow = new Set(unlockedAchievements(state).map((a) => a.id))
    const previous = achievementsRef.current
    if (!previous) {
      achievementsRef.current = unlockedNow
      return
    }
    const fresh = unlockedAchievements(state).filter(
      (achievement) => unlockedNow.has(achievement.id) && !previous.has(achievement.id),
    )
    if (fresh.length > 0) {
      notify(`Достижение: ${fresh.map((a) => a.name).join(', ')}`, 'ok')
      sfx('ok')
    }
    achievementsRef.current = unlockedNow
  }, [state, notify, sfx])

  const handleBuyRaw = (id: string, qty: number) => {
    const raw = RAW_BY_ID.get(id)
    if (!raw) return
    const cost = raw.price * qty
    if (state.money < cost) {
      notify('Не хватает кредитов — выполни заказ или пройди викторину', 'err')
      sfx('error')
      return
    }
    dispatch({ type: 'BUY_RAW', id, qty })
    notify(`${raw.name} ×${qty} — на склад`, 'ok')
    sfx('click')
  }

  const handleBuyEquipment = (id: EquipmentId) => {
    const def = EQUIPMENT_BY_ID.get(id)
    if (!def || hasEquipment(state, id)) return
    const lock = equipmentLockReason(state, def)
    if (lock) {
      notify(lock, 'err')
      sfx('error')
      return
    }
    if (state.money < def.cost) {
      notify('Не хватает кредитов — накопи на оборудование через заказы', 'err')
      sfx('error')
      return
    }
    dispatch({ type: 'BUY_EQUIPMENT', id })
    notify(`Установлено: ${def.name}`, 'ok')
    sfx('ok')
  }

  const handleStart = (
    flaskIndex: number,
    mix: Record<string, number>,
    conditions: Conditions,
    batchQty: number,
  ): MixResult => {
    const stocked = applyAutoBuy(state)
    const result = evaluateMix(stocked, mix, conditions, flaskIndex, batchQty)
    if (result.status === 'ok') {
      dispatch({
        type: 'START_SYNTHESIS',
        mix,
        conditions,
        now: Date.now(),
        flaskIndex,
        batchQty,
      })
      sfx('ok')
    } else {
      sfx('error')
    }
    return result
  }

  const handleSetAutoBuyTarget = (id: string, target: number) => {
    dispatch({ type: 'SET_AUTO_BUY_TARGET', id, target })
    sfx('click')
  }

  const handleToggleAuto = (recipeId: string) => {
    const recipe = RECIPE_BY_ID.get(recipeId)
    if (!recipe) return
    const enabled = !state.auto.enabled[recipeId]
    dispatch({ type: 'TOGGLE_AUTO', recipeId, now: Date.now() })
    notify(
      enabled ? `Автосинтез включён: ${recipe.name}` : `Автосинтез выключен: ${recipe.name}`,
      enabled ? 'ok' : 'info',
    )
    sfx('click')
  }

  const handleFulfillOrder = (orderId: string) => {
    const order = state.orders.find((item) => item.id === orderId)
    if (!order) return
    const have = state.inventory[order.itemId] ?? 0
    if (have < order.qty) {
      notify('Не хватает вещества для заказа', 'err')
      sfx('error')
      return
    }
    dispatch({ type: 'FULFILL_ORDER', orderId })
    notify(`Заказ сдан: +${money(order.reward)}`, 'ok')
    sfx('coin')
  }

  const handleSell = (productId: string, qty: number) => {
    const have = state.inventory[productId] ?? 0
    if (have <= 0) return
    const amount = Math.min(qty, have)
    const unit = sellUnitPrice(state, productId)
    dispatch({ type: 'SELL', productId, qty: amount })
    notify(`Продано ×${amount} → +${money(unit * amount)}`, 'ok')
    sfx('coin')
  }

  const handleSellAll = () => {
    const total = PRODUCTS.reduce(
      (sum, product) =>
        sum + sellUnitPrice(state, product.id) * (state.inventory[product.id] ?? 0),
      0,
    )
    if (total <= 0) {
      notify('Склад пуст', 'info')
      return
    }
    dispatch({ type: 'SELL_ALL' })
    notify(`Склад продан: +${money(total)}`, 'ok')
    sfx('coin')
  }

  const handleQuizAnswer = (correct: boolean, reward: number, streak: number) => {
    dispatch({ type: 'ANSWER_QUIZ', correct, reward, streak })
    sfx(correct ? 'correct' : 'error')
  }

  const handleClaimDaily = () => {
    if (state.daily.claimed || !dailyComplete(state)) return
    dispatch({ type: 'CLAIM_DAILY' })
    notify('Ежедневное задание выполнено: +300 ₽', 'ok')
    sfx('coin')
  }

  const handleAnalysisResult = (correct: boolean, reward: number, streak: number) => {
    dispatch({ type: 'ANSWER_QUIZ', correct, reward, streak })
    sfx(correct ? 'correct' : 'error')
  }

  const handleSettingsChange = (patch: Partial<VisualSettings>) => {
    dispatch({ type: 'SET_SETTINGS', settings: patch })
    sfx('click')
  }

  const handleReset = () => {
    const confirmed = window.confirm(
      'Сбросить весь прогресс? Кредиты, склад, оборудование и заказы будут обнулены.',
    )
    if (!confirmed) return
    dispatch({ type: 'RESET', now: Date.now() })
    previousUnlocked.current = 1
    lastCompletedRef.current = 0
    setTab('lab')
    setLevelUpChapter(null)
    setVictoryOpen(false)
    notify('Прогресс сброшен. Новая смена!', 'info')
  }

  const handleCancelSynthesis = (flaskIndex: number) => {
    if (!state.reactions[flaskIndex]) return
    dispatch({ type: 'CANCEL_SYNTHESIS', flaskIndex })
    notify('Синтез отменён: возвращено 50% сырья', 'info')
    sfx('click')
  }

  const handleExportSave = useCallback(() => {
    const blob = new Blob([exportSave(stateRef.current)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'chemlab-neon-save.json'
    link.click()
    URL.revokeObjectURL(url)
  }, [])

  const handleImportSave = useCallback(
    (json: string): boolean => {
      const imported = importSave(json)
      if (!imported) {
        notify('Не удалось импортировать сейв: файл повреждён или от другой версии игры', 'err')
        sfx('error')
        return false
      }
      dispatch({ type: 'REPLACE_STATE', state: imported })
      previousUnlocked.current = unlockedChapterCount(imported)
      lastCompletedRef.current = imported.lastCompleted?.at ?? 0
      achievementsRef.current = null
      notify('Сейв импортирован', 'ok')
      sfx('ok')
      return true
    },
    [notify, sfx],
  )

  const closeIntro = () => {
    setIntroOpen(false)
    dispatch({ type: 'SKIP_INTRO' })
  }

  const changeTab = (next: Tab) => {
    setTab(next)
    sfx('click')
  }

  const settingsClasses = [
    'app',
    state.settings.animations ? '' : 'app--no-motion',
    state.settings.glow ? '' : 'app--low-glow',
    state.settings.compact ? 'app--compact' : '',
    `app--ticker-${state.settings.tickerSpeed}`,
  ]
    .filter(Boolean)
    .join(' ')
  const appStyle = { '--cyan': state.settings.accent } as CSSProperties

  return (
    <div className={settingsClasses} style={appStyle}>
      <div className="app-fx" aria-hidden="true" />

      <Header
        state={state}
        money={state.money}
        sound={state.sound}
        onToggleSound={() => dispatch({ type: 'TOGGLE_SOUND' })}
        onOpenQuiz={() => setTab('quiz')}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="app-main" key={tab}>
        {tab === 'lab' && (
          <LabScreen
            state={state}
            onSell={handleSell}
            onSellAll={handleSellAll}
            onReset={handleReset}
            onShowHelp={() => setIntroOpen(true)}
            onGoSynthesis={() => setTab('synthesis')}
            onGoOrders={() => setTab('orders')}
            onOpenQuiz={() => setTab('quiz')}
            onOpenAnalysis={() => setTab('analysis')}
            onClaimDaily={handleClaimDaily}
            onExportSave={handleExportSave}
            onImportSave={handleImportSave}
          />
        )}
        {tab === 'synthesis' && (
          <SynthesisScreen
            state={state}
            onStart={handleStart}
            onToggleAuto={handleToggleAuto}
            onCancelSynthesis={handleCancelSynthesis}
            onOpenReference={() => setTab('reference')}
            onOpenStand={() => setTab('stand')}
          />
        )}
        {tab === 'orders' && (
          <OrdersScreen
            state={state}
            onFulfill={handleFulfillOrder}
            onGoSynthesis={() => setTab('synthesis')}
          />
        )}
        {tab === 'stand' && (
          <StandScreen
            state={state}
            onBuyRaw={handleBuyRaw}
            onBuyEquipment={handleBuyEquipment}
            onSetAutoBuyTarget={handleSetAutoBuyTarget}
          />
        )}
        {tab === 'reference' && <ReferenceScreen state={state} />}
        {tab === 'analysis' && (
          <AnalysisScreen
            state={state}
            onResult={handleAnalysisResult}
            onBack={() => setTab('lab')}
          />
        )}
        {tab === 'quiz' && (
          <QuizScreen
            state={state}
            onAnswer={handleQuizAnswer}
            onBack={() => setTab('lab')}
          />
        )}
      </main>

      <BottomNav tab={tab} onChange={changeTab} />

      {toast && (
        <div key={toast.id} className={`toast toast--${toast.kind}`} role="status">
          {toast.text}
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        settings={state.settings}
        onClose={() => setSettingsOpen(false)}
        onChange={handleSettingsChange}
      />
      <IntroModal open={introOpen} onClose={closeIntro} />
      <LevelUpModal
        chapter={levelUpChapter ? chapterById(levelUpChapter) : null}
        onClose={() => setLevelUpChapter(null)}
      />
      <VictoryModal
        open={victoryOpen}
        state={state}
        onClose={() => setVictoryOpen(false)}
      />
    </div>
  )
}
