import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { chapterById } from './data/chapters'
import { EQUIPMENT_BY_ID } from './data/equipment'
import { RAW_BY_ID } from './data/rawMaterials'
import { PRODUCTS, PRODUCT_BY_ID, RECIPE_BY_ID } from './data/recipes'
import {
  MAX_CHAPTER,
  canCraft,
  completedChapters,
  equipmentLockReason,
  hasEquipment,
  reducer,
  sellUnitPrice,
} from './game/logic'
import { loadState, saveState } from './game/storage'
import { money } from './game/format'
import { playSfx } from './game/sound'
import type { Tab, ToastKind } from './game/types'
import { BottomNav } from './components/BottomNav'
import { Header } from './components/Header'
import { LabScreen } from './components/LabScreen'
import { ShopScreen } from './components/ShopScreen'
import { SynthesisScreen } from './components/SynthesisScreen'
import { QuizScreen } from './components/QuizScreen'
import { IntroModal, LevelUpModal, VictoryModal } from './components/Modals'

interface Toast {
  id: number
  text: string
  kind: ToastKind
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [tab, setTab] = useState<Tab>('lab')
  const [toast, setToast] = useState<Toast | null>(null)
  const [introOpen, setIntroOpen] = useState(!state.seenIntro)
  const [levelUpChapter, setLevelUpChapter] = useState<number | null>(null)
  const [victoryOpen, setVictoryOpen] = useState(false)

  const toastId = useRef(0)
  const completed = completedChapters(state)
  const previousCompleted = useRef(completed)

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (completed > previousCompleted.current) {
      previousCompleted.current = completed
      if (completed < MAX_CHAPTER) setLevelUpChapter(completed + 1)
    }
  }, [completed])

  useEffect(() => {
    if (completed >= MAX_CHAPTER && !state.victorySeen) {
      dispatch({ type: 'SEEN_VICTORY' })
      setVictoryOpen(true)
    }
  }, [completed, state.victorySeen])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [tab])

  const notify = useCallback((text: string, kind: ToastKind = 'ok') => {
    toastId.current += 1
    setToast({ id: toastId.current, text, kind })
  }, [])

  const sfx = useCallback(
    (name: 'click' | 'ok' | 'error' | 'coin' | 'correct') => {
      playSfx(name, state.sound)
    },
    [state.sound],
  )

  const handleBuyRaw = (id: string, qty: number) => {
    const raw = RAW_BY_ID.get(id)
    if (!raw) return
    const cost = raw.price * qty
    if (state.money < cost) {
      notify('Не хватает кредитов — пройди викторину', 'err')
      sfx('error')
      return
    }
    dispatch({ type: 'BUY_RAW', id, qty })
    notify(`${raw.name} ×${qty} — на склад`, 'ok')
    sfx('click')
  }

  const handleCraft = (recipeId: string) => {
    const recipe = RECIPE_BY_ID.get(recipeId)
    if (!recipe) return
    const check = canCraft(state, recipe)
    if (!check.ok) {
      notify(check.reason ?? 'Синтез недоступен', 'err')
      sfx('error')
      return
    }
    dispatch({ type: 'CRAFT', recipeId })
    notify(
      `Синтез завершён: ${recipe.name}${recipe.output.qty > 1 ? ` ×${recipe.output.qty}` : ''}`,
      'ok',
    )
    sfx('ok')
  }

  const handleSell = (productId: string, qty: number) => {
    const product = PRODUCT_BY_ID.get(productId)
    const have = state.inventory[productId] ?? 0
    if (!product || have <= 0) return
    const amount = Math.min(qty, have)
    const unit = sellUnitPrice(state, productId)
    dispatch({ type: 'SELL', productId, qty: amount })
    notify(`${product.name} ×${amount} → +${money(unit * amount)}`, 'ok')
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

  const handleBuyEquipment = (id: string) => {
    const def = EQUIPMENT_BY_ID.get(id)
    if (!def || hasEquipment(state, def)) return
    const lock = equipmentLockReason(state, def)
    if (lock) {
      notify(lock, 'err')
      sfx('error')
      return
    }
    if (state.money < def.cost) {
      notify('Не хватает кредитов — пройди викторину', 'err')
      sfx('error')
      return
    }
    dispatch({ type: 'BUY_EQUIPMENT', id })
    notify(`Установлено: ${def.name}`, 'ok')
    sfx('ok')
  }

  const handleQuizAnswer = (correct: boolean, reward: number, streak: number) => {
    dispatch({ type: 'ANSWER_QUIZ', correct, reward, streak })
    sfx(correct ? 'correct' : 'error')
  }

  const handleReset = () => {
    const confirmed = window.confirm(
      'Сбросить весь прогресс? Кредиты, склад и оборудование будут обнулены.',
    )
    if (!confirmed) return
    dispatch({ type: 'RESET' })
    previousCompleted.current = 0
    setTab('lab')
    setLevelUpChapter(null)
    setVictoryOpen(false)
    notify('Прогресс сброшен. Новая смена!', 'info')
  }

  const closeIntro = () => {
    setIntroOpen(false)
    dispatch({ type: 'SKIP_INTRO' })
  }

  const changeTab = (next: Tab) => {
    setTab(next)
    sfx('click')
  }

  return (
    <div className="app">
      <div className="app-fx" aria-hidden="true" />

      <Header
        money={state.money}
        sound={state.sound}
        onToggleSound={() => dispatch({ type: 'TOGGLE_SOUND' })}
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
          />
        )}
        {tab === 'synthesis' && <SynthesisScreen state={state} onCraft={handleCraft} />}
        {tab === 'shop' && (
          <ShopScreen
            state={state}
            onBuyRaw={handleBuyRaw}
            onBuyEquipment={handleBuyEquipment}
          />
        )}
        {tab === 'quiz' && <QuizScreen state={state} onAnswer={handleQuizAnswer} />}
      </main>

      <BottomNav tab={tab} onChange={changeTab} />

      {toast && (
        <div key={toast.id} className={`toast toast--${toast.kind}`} role="status">
          {toast.text}
        </div>
      )}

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
