export type EquipmentEffect =
  | { kind: 'heat'; level: number }
  | { kind: 'catalyst' }
  | { kind: 'condenser' }
  | { kind: 'purity'; level: number }
  | { kind: 'analyzer' }

export interface EquipmentDef {
  id: string
  name: string
  tag: string
  description: string
  cost: number
  effect: EquipmentEffect
  /** id оборудования, которое нужно купить раньше. */
  requires?: string
}

export const EQUIPMENT: EquipmentDef[] = [
  {
    id: 'burner-1',
    name: 'Горелка «Спектр-I»',
    tag: 'НАГРЕВ I',
    description: 'Нагрев до 400 °C. Открывает реакции, которым нужен нагрев I.',
    cost: 120,
    effect: { kind: 'heat', level: 1 },
  },
  {
    id: 'catalyst',
    name: 'Каталитический блок «KAT»',
    tag: 'КАТАЛИЗ',
    description: 'Ускоряет реакции: дегидратация, окисление, нитрование, этерификация.',
    cost: 300,
    effect: { kind: 'catalyst' },
  },
  {
    id: 'burner-2',
    name: 'Горелка «Спектр-II»',
    tag: 'НАГРЕВ II',
    description: 'Нагрев до 900 °C. Нужен для пиролиза и тримеризации.',
    cost: 550,
    effect: { kind: 'heat', level: 2 },
    requires: 'burner-1',
  },
  {
    id: 'purity-1',
    name: 'Модуль очистки «Purity-I»',
    tag: 'ОЧИСТКА I',
    description: 'Очистка продукта: все продажи дороже на 15%.',
    cost: 700,
    effect: { kind: 'purity', level: 1 },
  },
  {
    id: 'condenser',
    name: 'Дефлегматор «Рефлюкс»',
    tag: 'РЕФЛЮКС',
    description: 'Обратный холодильник. Без него не идёт этерификация.',
    cost: 800,
    effect: { kind: 'condenser' },
  },
  {
    id: 'burner-3',
    name: 'Горелка «Спектр-III»',
    tag: 'НАГРЕВ III',
    description: 'Нагрев до 1400 °C и высокое давление. Открывает синтез фенола.',
    cost: 1_600,
    effect: { kind: 'heat', level: 3 },
    requires: 'burner-2',
  },
  {
    id: 'purity-2',
    name: 'Модуль очистки «Purity-II»',
    tag: 'ОЧИСТКА II',
    description: 'Двойная очистка: все продажи дороже на 30% вместо 15%.',
    cost: 2_000,
    effect: { kind: 'purity', level: 2 },
    requires: 'purity-1',
  },
  {
    id: 'analyzer',
    name: 'Нейро-анализатор «Q-Boost»',
    tag: 'ВИКТОРИНА',
    description: 'Подсказывает реакции: награда за верный ответ в викторине +50%.',
    cost: 900,
    effect: { kind: 'analyzer' },
  },
]

export const EQUIPMENT_BY_ID = new Map(EQUIPMENT.map((item) => [item.id, item]))

export const HEAT_LABELS = ['', 'I', 'II', 'III']
