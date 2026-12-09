import type { Tab } from '../game/types'
import {
  BookIcon,
  ClipboardIcon,
  FlaskIcon,
  GearIcon,
  MoleculeIcon,
} from './Icons'

interface BottomNavProps {
  tab: Tab
  onChange: (tab: Tab) => void
}

const TABS = [
  { id: 'lab' as const, label: 'Лаборатория', Icon: FlaskIcon },
  { id: 'synthesis' as const, label: 'Синтез', Icon: MoleculeIcon },
  { id: 'orders' as const, label: 'Заказы', Icon: ClipboardIcon },
  { id: 'stand' as const, label: 'Стенд', Icon: GearIcon },
  { id: 'reference' as const, label: 'Справочник', Icon: BookIcon },
]

export function BottomNav({ tab, onChange }: BottomNavProps) {
  return (
    <nav className="bottom-nav bottom-nav--five" aria-label="Разделы игры">
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className={`nav-btn${tab === id ? ' is-active' : ''}`}
          onClick={() => onChange(id)}
          aria-current={tab === id ? 'page' : undefined}
        >
          <span className="nav-btn__icon">
            <Icon size={21} />
          </span>
          <span className="nav-btn__label">{label}</span>
        </button>
      ))}
    </nav>
  )
}
