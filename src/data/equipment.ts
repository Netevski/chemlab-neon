import type { EquipmentState, HeatLevel } from '../game/types'

export type EquipmentId = keyof EquipmentState

export type EquipmentEffect =
  | { kind: 'gas' }
  | { kind: 'heat'; level: Exclude<HeatLevel, 0> }
  | { kind: 'uv' }
  | { kind: 'catalyst' }
  | { kind: 'condenser' }
  | { kind: 'pressure' }
  | { kind: 'purity' }
  | { kind: 'analyzer' }
  | { kind: 'autoBasic' }
  | { kind: 'autoAll' }

export interface EquipmentDef {
  id: EquipmentId
  name: string
  tag: string
  description: string
  cost: number
  effect: EquipmentEffect
  /** id оборудования, которое нужно купить раньше. */
  requires?: EquipmentId
  installedAtStart?: boolean
}

export const HEAT_LABELS = ['Без нагрева', 'Спиртовка', 'Горелка', 'Муфель']
export const HEAT_SHORT = ['0', 'I', 'II', 'III']
export const HEAT_TEMPS = ['—', '≈ 200 °C', '≈ 600 °C', '≈ 1000 °C']

export const EQUIPMENT: EquipmentDef[] = [
  {
    id: 'gasGenerator',
    name: 'Установка для получения газов',
    tag: 'ГАЗОВЫЙ СТЕНД',
    description:
      'Базовая стеклянная установка с газометром. На ней получают метан, этан и пропан из простых веществ.',
    cost: 0,
    effect: { kind: 'gas' },
    installedAtStart: true,
  },
  {
    id: 'burner',
    name: 'Спиртовка',
    tag: 'НАГРЕВ I',
    description: 'Нагрев до 300 °C. Подходит для мягкого нагревания и ускорения реакций.',
    cost: 200,
    effect: { kind: 'heat', level: 1 },
  },
  {
    id: 'uv',
    name: 'УФ-лампа',
    tag: 'ФОТОХИМИЯ',
    description: 'Источник ультрафиолета. Инициирует радикальное хлорирование алканов.',
    cost: 700,
    effect: { kind: 'uv' },
    requires: 'gasGenerator',
  },
  {
    id: 'bunsen',
    name: 'Газовая горелка Бунзена',
    tag: 'НАГРЕВ II',
    description: 'Нагрев до 800 °C. Нужна для дегидрирования алканов и большинства органических синтезов.',
    cost: 2_000,
    effect: { kind: 'heat', level: 2 },
    requires: 'burner',
  },
  {
    id: 'catalyst',
    name: 'Каталитический реактор',
    tag: 'КАТАЛИЗ',
    description:
      'Блок с никелем, медью и кислотными катализаторами. Без него не идут дегидрирование, окисление и этерификация.',
    cost: 4_500,
    effect: { kind: 'catalyst' },
  },
  {
    id: 'condenser',
    name: 'Обратный холодильник',
    tag: 'КОНДЕНСАЦИЯ',
    description: 'Дефлегматор для кипящих реакционных смесей. Обязателен для этерификации и простых эфиров.',
    cost: 6_500,
    effect: { kind: 'condenser' },
  },
  {
    id: 'muffle',
    name: 'Муфельная печь',
    tag: 'НАГРЕВ III',
    description: 'Нагрев до 1100 °C. Пиролиз метана, тримеризация ацетилена и жёсткие условия.',
    cost: 12_000,
    effect: { kind: 'heat', level: 3 },
    requires: 'bunsen',
  },
  {
    id: 'autoclave',
    name: 'Автоклав',
    tag: 'ДАВЛЕНИЕ',
    description: 'Реактор высокого давления. Открывает щелочной гидролиз хлорбензола в фенол.',
    cost: 22_000,
    effect: { kind: 'pressure' },
    requires: 'bunsen',
  },
  {
    id: 'distiller',
    name: 'Роторный испаритель',
    tag: 'ОЧИСТКА',
    description: 'Очищает продукт от примесей: все продажи дороже на 15%.',
    cost: 16_000,
    effect: { kind: 'purity' },
    requires: 'condenser',
  },
  {
    id: 'chromatograph',
    name: 'Газовый хроматограф',
    tag: 'АНАЛИЗ',
    description: 'Анализирует продукты и подсказывает реакции: награда викторины +50%.',
    cost: 35_000,
    effect: { kind: 'analyzer' },
  },
  {
    id: 'flowReactor',
    name: 'Проточный реактор',
    tag: 'АВТОМАТИЗАЦИЯ I',
    description:
      'Непрерывная подача реагентов. Автоматически синтезирует базовые вещества (метан, этан, пропан), пока вы заняты сложными реакциями.',
    cost: 45_000,
    effect: { kind: 'autoBasic' },
    requires: 'catalyst',
  },
  {
    id: 'roboticLine',
    name: 'Роботизированная линия',
    tag: 'АВТОМАТИЗАЦИЯ II',
    description:
      'Полный цикл без оператора: автоматизирует любые открытые реакции, если хватает сырья или денег на его закупку.',
    cost: 150_000,
    effect: { kind: 'autoAll' },
    requires: 'flowReactor',
  },
]

export const EQUIPMENT_BY_ID = new Map<EquipmentId, EquipmentDef>(
  EQUIPMENT.map((item) => [item.id, item]),
)

export const INITIAL_EQUIPMENT: EquipmentState = {
  gasGenerator: true,
  burner: false,
  uv: false,
  bunsen: false,
  catalyst: false,
  condenser: false,
  muffle: false,
  autoclave: false,
  distiller: false,
  chromatograph: false,
  flowReactor: false,
  roboticLine: false,
}
