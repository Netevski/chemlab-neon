import type { Conditions } from '../game/types'

export interface Ingredient {
  item: string
  qty: number
}

export interface Recipe {
  id: string
  /** Название получаемого вещества. */
  name: string
  formula: string
  chapter: number
  inputs: Ingredient[]
  output: { item: string; qty: number }
  /** Цена продажи за одну единицу вещества. */
  sell: number
  conditions: Conditions
  /** Длительность синтеза в секундах. */
  duration: number
  /** Побочные продукты — только для обучения, в инвентарь не попадают. */
  byproducts: string[]
  equation: string
  namedReaction: string
  note: string
  /** Доступно для автосинтеза на проточном реакторе (мид-гейм). */
  basic?: boolean
}

export interface Product {
  id: string
  name: string
  formula: string
  sell: number
  chapter: number
  recipeId: string
}

const noConditions: Conditions = {
  heat: 0,
  catalyst: false,
  condenser: false,
  uv: false,
  pressure: false,
}

export const RECIPES: Recipe[] = [
  // ── Глава 1. Алканы ────────────────────────────────────────────────
  {
    id: 'methane',
    name: 'Метан',
    formula: 'CH₄',
    chapter: 1,
    inputs: [
      { item: 'C', qty: 1 },
      { item: 'H2', qty: 2 },
    ],
    output: { item: 'methane', qty: 1 },
    sell: 10,
    conditions: noConditions,
    duration: 6,
    byproducts: [],
    equation: 'C + 2H₂ → CH₄',
    namedReaction: 'Прямой синтез из простых веществ',
    note: 'На установке для получения газов: углерод и водород соединяются при нагревании.',
    basic: true,
  },
  {
    id: 'ethane',
    name: 'Этан',
    formula: 'C₂H₆',
    chapter: 1,
    inputs: [
      { item: 'C', qty: 2 },
      { item: 'H2', qty: 3 },
    ],
    output: { item: 'ethane', qty: 1 },
    sell: 16,
    conditions: noConditions,
    duration: 7,
    byproducts: [],
    equation: '2C + 3H₂ → C₂H₆',
    namedReaction: 'Прямой синтез из простых веществ',
    note: 'Гомолог метана. Газ, входит в состав природного газа.',
    basic: true,
  },
  {
    id: 'propane',
    name: 'Пропан',
    formula: 'C₃H₈',
    chapter: 1,
    inputs: [
      { item: 'C', qty: 3 },
      { item: 'H2', qty: 4 },
    ],
    output: { item: 'propane', qty: 1 },
    sell: 24,
    conditions: noConditions,
    duration: 8,
    byproducts: [],
    equation: '3C + 4H₂ → C₃H₈',
    namedReaction: 'Прямой синтез из простых веществ',
    note: 'Сжиженный углеводород, используется как топливо.',
    basic: true,
  },
  {
    id: 'chloromethane',
    name: 'Хлорметан',
    formula: 'CH₃Cl',
    chapter: 1,
    inputs: [
      { item: 'methane', qty: 1 },
      { item: 'Cl2', qty: 1 },
    ],
    output: { item: 'chloromethane', qty: 1 },
    sell: 30,
    conditions: { ...noConditions, uv: true },
    duration: 7,
    byproducts: ['HCl'],
    equation: 'CH₄ + Cl₂ → CH₃Cl + HCl',
    namedReaction: 'Радикальное хлорирование алканов',
    note: 'УФ-свет запускает цепную радикальную реакцию. Побочно выделяется хлороводород.',
  },
  {
    id: 'dichloromethane',
    name: 'Дихлорметан',
    formula: 'CH₂Cl₂',
    chapter: 1,
    inputs: [
      { item: 'methane', qty: 1 },
      { item: 'Cl2', qty: 2 },
    ],
    output: { item: 'dichloromethane', qty: 1 },
    sell: 40,
    conditions: { ...noConditions, uv: true },
    duration: 8,
    byproducts: ['2 HCl'],
    equation: 'CH₄ + 2Cl₂ → CH₂Cl₂ + 2HCl',
    namedReaction: 'Радикальное хлорирование алканов',
    note: 'При избытке хлора замещаются два атома водорода. Побочно — две молекулы HCl.',
  },

  // ── Глава 2. Алкены, алкины, арены ────────────────────────────────
  {
    id: 'ethene',
    name: 'Этен',
    formula: 'C₂H₄',
    chapter: 2,
    inputs: [{ item: 'ethane', qty: 1 }],
    output: { item: 'ethene', qty: 1 },
    sell: 70,
    conditions: { ...noConditions, heat: 2, catalyst: true },
    duration: 10,
    byproducts: ['H₂'],
    equation: 'C₂H₆ → C₂H₄ + H₂',
    namedReaction: 'Дегидрирование алканов',
    note: 'При 500–600 °C на никелевом катализаторе отщепляется водород.',
  },
  {
    id: 'propene',
    name: 'Пропен',
    formula: 'C₃H₆',
    chapter: 2,
    inputs: [{ item: 'propane', qty: 1 }],
    output: { item: 'propene', qty: 1 },
    sell: 90,
    conditions: { ...noConditions, heat: 2, catalyst: true },
    duration: 10,
    byproducts: ['H₂'],
    equation: 'C₃H₈ → C₃H₆ + H₂',
    namedReaction: 'Дегидрирование алканов',
    note: 'Сырьё для полипропилена и изопропанола.',
  },
  {
    id: 'ethyne',
    name: 'Этин',
    formula: 'C₂H₂',
    chapter: 2,
    inputs: [{ item: 'methane', qty: 2 }],
    output: { item: 'ethyne', qty: 1 },
    sell: 100,
    conditions: { ...noConditions, heat: 3 },
    duration: 12,
    byproducts: ['3 H₂'],
    equation: '2CH₄ → C₂H₂ + 3H₂',
    namedReaction: 'Пиролиз метана',
    note: 'Пиролиз при 1500 °C; в игре — жёсткий нагрев в муфельной печи.',
  },
  {
    id: 'benzene',
    name: 'Бензол',
    formula: 'C₆H₆',
    chapter: 2,
    inputs: [{ item: 'ethyne', qty: 3 }],
    output: { item: 'benzene', qty: 1 },
    sell: 240,
    conditions: { ...noConditions, heat: 3, catalyst: true },
    duration: 16,
    byproducts: [],
    equation: '3C₂H₂ → C₆H₆',
    namedReaction: 'Реакция Бертло (тримеризация ацетилена)',
    note: 'Три молекулы ацетилена замыкаются в ароматическое кольцо на активированном угле.',
  },
  {
    id: 'chlorobenzene',
    name: 'Хлорбензол',
    formula: 'C₆H₅Cl',
    chapter: 2,
    inputs: [
      { item: 'benzene', qty: 1 },
      { item: 'Cl2', qty: 1 },
    ],
    output: { item: 'chlorobenzene', qty: 1 },
    sell: 280,
    conditions: { ...noConditions, catalyst: true },
    duration: 10,
    byproducts: ['HCl'],
    equation: 'C₆H₆ + Cl₂ → C₆H₅Cl + HCl',
    namedReaction: 'Электрофильное хлорирование аренов',
    note: 'Катализатор FeCl₃. Водород кольца уходит в HCl.',
  },

  // ── Глава 3. Спирты и фенолы ──────────────────────────────────────
  {
    id: 'methanol',
    name: 'Метанол',
    formula: 'CH₃OH',
    chapter: 3,
    inputs: [
      { item: 'chloromethane', qty: 1 },
      { item: 'NaOH', qty: 1 },
    ],
    output: { item: 'methanol', qty: 1 },
    sell: 120,
    conditions: { ...noConditions, heat: 2 },
    duration: 8,
    byproducts: ['NaCl'],
    equation: 'CH₃Cl + NaOH → CH₃OH + NaCl',
    namedReaction: 'Щелочной гидролиз галогеналкана',
    note: 'Метанол — сильный яд. Побочный продукт — поваренная соль.',
  },
  {
    id: 'ethanol',
    name: 'Этанол',
    formula: 'C₂H₅OH',
    chapter: 3,
    inputs: [
      { item: 'ethene', qty: 1 },
      { item: 'H2O', qty: 1 },
    ],
    output: { item: 'ethanol', qty: 1 },
    sell: 170,
    conditions: { ...noConditions, heat: 2, catalyst: true },
    duration: 9,
    byproducts: [],
    equation: 'C₂H₄ + H₂O → C₂H₅OH',
    namedReaction: 'Гидратация алкенов (правило Марковникова)',
    note: 'Фосфорная кислота как катализатор. Водород идёт к более гидрированному атому углерода.',
  },
  {
    id: 'propan2ol',
    name: 'Пропанол-2',
    formula: 'C₃H₇OH',
    chapter: 3,
    inputs: [
      { item: 'propene', qty: 1 },
      { item: 'H2O', qty: 1 },
    ],
    output: { item: 'propan2ol', qty: 1 },
    sell: 200,
    conditions: { ...noConditions, heat: 2, catalyst: true },
    duration: 9,
    byproducts: [],
    equation: 'C₃H₆ + H₂O → CH₃–CH(OH)–CH₃',
    namedReaction: 'Гидратация алкенов (правило Марковникова)',
    note: 'Присоединение по Марковникову даёт вторичный спирт.',
  },
  {
    id: 'diethylEther',
    name: 'Диэтиловый эфир',
    formula: 'C₂H₅OC₂H₅',
    chapter: 3,
    inputs: [{ item: 'ethanol', qty: 2 }],
    output: { item: 'diethylEther', qty: 1 },
    sell: 220,
    conditions: { ...noConditions, heat: 2, catalyst: true, condenser: true },
    duration: 10,
    byproducts: ['H₂O'],
    equation: '2C₂H₅OH → C₂H₅OC₂H₅ + H₂O',
    namedReaction: 'Межмолекулярная дегидратация спиртов',
    note: 'При 140 °C и серной кислоте две молекулы спирта соединяются в простой эфир.',
  },
  {
    id: 'phenol',
    name: 'Фенол',
    formula: 'C₆H₅OH',
    chapter: 3,
    inputs: [
      { item: 'chlorobenzene', qty: 1 },
      { item: 'NaOH', qty: 1 },
    ],
    output: { item: 'phenol', qty: 1 },
    sell: 480,
    conditions: { ...noConditions, heat: 3, pressure: true },
    duration: 16,
    byproducts: ['NaCl'],
    equation: 'C₆H₅Cl + NaOH → C₆H₅OH + NaCl',
    namedReaction: 'Щелочной гидролиз хлорбензола',
    note: 'Нужны высокая температура и давление — без автоклава реакция не пойдёт.',
  },

  // ── Глава 4. Альдегиды и карбоновые кислоты ──────────────────────
  {
    id: 'formaldehyde',
    name: 'Формальдегид',
    formula: 'HCHO',
    chapter: 4,
    inputs: [
      { item: 'methanol', qty: 2 },
      { item: 'O2', qty: 1 },
    ],
    output: { item: 'formaldehyde', qty: 2 },
    sell: 260,
    conditions: { ...noConditions, heat: 2, catalyst: true },
    duration: 10,
    byproducts: ['2 H₂O'],
    equation: '2CH₃OH + O₂ → 2HCHO + 2H₂O',
    namedReaction: 'Каталитическое окисление метанола',
    note: 'Серебряный катализатор при нагревании. Выход — две молекулы формальдегида.',
  },
  {
    id: 'ethanal',
    name: 'Этаналь',
    formula: 'CH₃CHO',
    chapter: 4,
    inputs: [
      { item: 'ethanol', qty: 2 },
      { item: 'O2', qty: 1 },
    ],
    output: { item: 'ethanal', qty: 2 },
    sell: 300,
    conditions: { ...noConditions, heat: 2, catalyst: true },
    duration: 10,
    byproducts: ['2 H₂O'],
    equation: '2C₂H₅OH + O₂ → 2CH₃CHO + 2H₂O',
    namedReaction: 'Каталитическое окисление этанола',
    note: 'Мягкое окисление на медном катализаторе. Побочно образуется вода.',
  },
  {
    id: 'formicAcid',
    name: 'Муравьиная кислота',
    formula: 'HCOOH',
    chapter: 4,
    inputs: [
      { item: 'formaldehyde', qty: 2 },
      { item: 'O2', qty: 1 },
    ],
    output: { item: 'formicAcid', qty: 2 },
    sell: 340,
    conditions: { ...noConditions, heat: 2, catalyst: true },
    duration: 12,
    byproducts: [],
    equation: '2HCHO + O₂ → 2HCOOH',
    namedReaction: 'Окисление альдегида',
    note: 'Муравьиная кислота — единственная карбоновая кислота с альдегидной группой.',
  },
  {
    id: 'aceticAcid',
    name: 'Уксусная кислота',
    formula: 'CH₃COOH',
    chapter: 4,
    inputs: [
      { item: 'ethanal', qty: 2 },
      { item: 'O2', qty: 1 },
    ],
    output: { item: 'aceticAcid', qty: 2 },
    sell: 400,
    conditions: { ...noConditions, heat: 2, catalyst: true },
    duration: 12,
    byproducts: [],
    equation: '2CH₃CHO + O₂ → 2CH₃COOH',
    namedReaction: 'Окисление альдегида',
    note: 'Вторая ступень окисления: альдегид превращается в карбоновую кислоту.',
  },

  // ── Глава 5. Сложные эфиры и азотсодержащие ──────────────────────
  {
    id: 'methylAcetate',
    name: 'Метилацетат',
    formula: 'CH₃COOCH₃',
    chapter: 5,
    inputs: [
      { item: 'aceticAcid', qty: 1 },
      { item: 'methanol', qty: 1 },
    ],
    output: { item: 'methylAcetate', qty: 1 },
    sell: 480,
    conditions: { ...noConditions, heat: 2, catalyst: true, condenser: true },
    duration: 12,
    byproducts: ['H₂O'],
    equation: 'CH₃COOH + CH₃OH ⇄ CH₃COOCH₃ + H₂O',
    namedReaction: 'Реакция этерификации',
    note: 'Обратимая реакция; серная кислота — катализатор, вода — побочный продукт.',
  },
  {
    id: 'ethylAcetate',
    name: 'Этилацетат',
    formula: 'CH₃COOC₂H₅',
    chapter: 5,
    inputs: [
      { item: 'aceticAcid', qty: 1 },
      { item: 'ethanol', qty: 1 },
    ],
    output: { item: 'ethylAcetate', qty: 1 },
    sell: 560,
    conditions: { ...noConditions, heat: 2, catalyst: true, condenser: true },
    duration: 12,
    byproducts: ['H₂O'],
    equation: 'CH₃COOH + C₂H₅OH ⇄ CH₃COOC₂H₅ + H₂O',
    namedReaction: 'Реакция этерификации',
    note: 'Классический сложный эфир с фруктовым запахом. Обратный процесс — гидролиз.',
  },
  {
    id: 'methylamine',
    name: 'Метиламин',
    formula: 'CH₃NH₂',
    chapter: 5,
    inputs: [
      { item: 'chloromethane', qty: 1 },
      { item: 'NH3', qty: 2 },
    ],
    output: { item: 'methylamine', qty: 1 },
    sell: 320,
    conditions: { ...noConditions, heat: 2 },
    duration: 9,
    byproducts: ['NH₄Cl'],
    equation: 'CH₃Cl + 2NH₃ → CH₃NH₂ + NH₄Cl',
    namedReaction: 'Алкилирование аммиака',
    note: 'Избыток аммиака подавляет дальнейшее алкилирование. Побочно — хлорид аммония.',
  },
  {
    id: 'nitrobenzene',
    name: 'Нитробензол',
    formula: 'C₆H₅NO₂',
    chapter: 5,
    inputs: [
      { item: 'benzene', qty: 1 },
      { item: 'HNO3', qty: 1 },
    ],
    output: { item: 'nitrobenzene', qty: 1 },
    sell: 430,
    conditions: { ...noConditions, heat: 2, catalyst: true },
    duration: 12,
    byproducts: ['H₂O'],
    equation: 'C₆H₆ + HNO₃ → C₆H₅NO₂ + H₂O',
    namedReaction: 'Нитрование бензола',
    note: 'Нитрующая смесь: концентрированные HNO₃ и H₂SO₄. Вода — побочный продукт.',
  },
  {
    id: 'aniline',
    name: 'Анилин',
    formula: 'C₆H₅NH₂',
    chapter: 5,
    inputs: [
      { item: 'nitrobenzene', qty: 1 },
      { item: 'H2', qty: 3 },
    ],
    output: { item: 'aniline', qty: 1 },
    sell: 650,
    conditions: { ...noConditions, heat: 2, catalyst: true },
    duration: 14,
    byproducts: ['2 H₂O'],
    equation: 'C₆H₅NO₂ + 3H₂ → C₆H₅NH₂ + 2H₂O',
    namedReaction: 'Реакция Зинина',
    note: 'Восстановление нитробензола водородом на катализаторе — промышленный способ получения анилина.',
  },
]

export const RECIPE_BY_ID = new Map(RECIPES.map((recipe) => [recipe.id, recipe]))

export const PRODUCTS: Product[] = RECIPES.map((recipe) => ({
  id: recipe.output.item,
  name: recipe.name,
  formula: recipe.formula,
  sell: recipe.sell,
  chapter: recipe.chapter,
  recipeId: recipe.id,
}))

export const PRODUCT_BY_ID = new Map(PRODUCTS.map((product) => [product.id, product]))

export const recipesByChapter = (chapter: number): Recipe[] =>
  RECIPES.filter((recipe) => recipe.chapter === chapter)
