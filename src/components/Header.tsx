import { fmt } from '../game/format'
import type { GameState } from '../game/types'
import { AtomMark, GearIcon, QuizIcon, SoundOffIcon, SoundOnIcon } from './Icons'
import { NewsTicker } from './NewsTicker'

interface HeaderProps {
  state: GameState
  money: number
  sound: boolean
  onToggleSound: () => void
  onOpenQuiz: () => void
  onOpenSettings: () => void
}

export function Header({
  state,
  money,
  sound,
  onToggleSound,
  onOpenQuiz,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand__mark">
          <AtomMark size={26} />
        </span>
        <span className="brand__name">
          ХИМЛАБ<span className="brand__slash">//</span>
          <span className="brand__neon">НЕОН</span>
        </span>
      </div>

      <div className="topbar__right">
        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          aria-label="Настройки оформления"
          title="Настройки оформления"
        >
          <GearIcon size={20} />
        </button>
        <button
          type="button"
          className="icon-btn icon-btn--quiz"
          onClick={onOpenQuiz}
          aria-label="Открыть викторину"
          title="Викторина"
        >
          <QuizIcon size={20} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleSound}
          aria-label={sound ? 'Выключить звук' : 'Включить звук'}
          title={sound ? 'Выключить звук' : 'Включить звук'}
        >
          {sound ? <SoundOnIcon size={20} /> : <SoundOffIcon size={20} />}
        </button>
        <div className="wallet" title="Кредиты лаборатории">
          <span className="wallet__sign">₽</span>
          <span className="wallet__value" key={money}>
            {fmt(money)}
          </span>
        </div>
      </div>

      {state.settings.ticker && <NewsTicker state={state} />}
    </header>
  )
}
