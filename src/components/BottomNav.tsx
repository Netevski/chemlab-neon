import type { Tab } from '../game/types'
import { CartIcon, FlaskIcon, MoleculeIcon, QuizIcon } from './Icons'

interface BottomNavProps {
  tab: Tab
  onChange: (tab: Tab) => void
}

const TABS = [
  { id: 'lab' as const, label: 'Лаборатория', Icon: FlaskIcon },
  { id: 'synthesis' as const, label: 'Синтез', Icon: MoleculeIcon },
  { id: 'shop' as const, label: 'Магазин', Icon: CartIcon },
  { id: 'quiz' as const, label: 'Викторина', Icon: QuizIcon },
]

export function BottomNav({ tab, onChange }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Разделы игры">
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className={`nav-btn${tab === id ? ' is-active' : ''}`}
          onClick={() => onChange(id)}
          aria-current={tab === id ? 'page' : undefined}
        >
          <span className="nav-btn__icon">
            <Icon size={22} />
          </span>
          <span className="nav-btn__label">{label}</span>
        </button>
      ))}
    </nav>
  )
}
