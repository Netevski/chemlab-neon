import { HEAT_LABELS } from './equipment'

export interface Ingredient {
  item: string
  qty: number
}

export interface RecipeRequirement {
  heat?: number
  catalyst?: boolean
  condenser?: boolean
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
  requires: RecipeRequirement
  equation: string
  note: string
}

export interface Product {
  id: string
  name: string
  formula: string
  sell: number
  chapter: number
  recipeId: string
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
    sell: 20,
    requires: {},
    equation: 'C + 2H₂ → CH₄',
    note: 'Синтез из простых веществ идёт при нагревании на никелевом катализаторе.',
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
    sell: 34,
    requires: {},
    equation: '2C + 3H₂ → C₂H₆',
    note: 'Гомолог метана, входит в состав природного газа.',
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
    sell: 50,
    requires: {},
    equation: '3C + 4H₂ → C₃H₈',
    note: 'Сжиженный газ: используется как топливо.',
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
    sell: 65,
    requires: { heat: 1 },
    equation: 'CH₄ + Cl₂ →(hν) CH₃Cl + HCl',
    note: 'Радикальное замещение: свет запускает цепную реакцию.',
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
    sell: 95,
    requires: { heat: 1 },
    equation: 'CH₄ + 2Cl₂ →(hν) CH₂Cl₂ + 2HCl',
    note: 'Хороший растворитель, но токсичен.',
  },

  // ── Глава 2. Алкены, алкины, арены ────────────────────────────────
  {
    id: 'ethene',
    name: 'Этен',
    formula: 'C₂H₄',
    chapter: 2,
    inputs: [{ item: 'ethane', qty: 1 }],
    output: { item: 'ethene', qty: 1 },
    sell: 110,
    requires: { heat: 1 },
    equation: 'C₂H₆ →(t, Ni) C₂H₄ + H₂',
    note: 'Дегидрирование этана — промышленный способ получения алкена.',
  },
  {
    id: 'propene',
    name: 'Пропен',
    formula: 'C₃H₆',
    chapter: 2,
    inputs: [{ item: 'propane', qty: 1 }],
    output: { item: 'propene', qty: 1 },
    sell: 150,
    requires: { heat: 1 },
    equation: 'C₃H₈ →(t, Ni) C₃H₆ + H₂',
    note: 'Сырьё для полипропилена и изопропанола.',
  },
  {
    id: 'ethyne',
    name: 'Этин',
    formula: 'C₂H₂',
    chapter: 2,
    inputs: [{ item: 'methane', qty: 2 }],
    output: { item: 'ethyne', qty: 1 },
    sell: 170,
    requires: { heat: 2 },
    equation: '2CH₄ →(1500 °C) C₂H₂ + 3H₂',
    note: 'Пиролиз метана при 1500 °C — классический способ.',
  },
  {
    id: 'benzene',
    name: 'Бензол',
    formula: 'C₆H₆',
    chapter: 2,
    inputs: [{ item: 'ethyne', qty: 3 }],
    output: { item: 'benzene', qty: 1 },
    sell: 480,
    requires: { heat: 2, catalyst: true },
    equation: '3C₂H₂ →(C, 600 °C) C₆H₆',
    note: 'Тримеризация ацетилена на активированном угле.',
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
    sell: 560,
    requires: { catalyst: true },
    equation: 'C₆H₆ + Cl₂ →(FeCl₃) C₆H₅Cl + HCl',
    note: 'Электрофильное замещение в ароматическом кольце.',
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
    sell: 190,
    requires: { heat: 1 },
    equation: 'CH₃Cl + NaOH →(H₂O, t) CH₃OH + NaCl',
    note: 'Гидролиз хлорметана — лабораторный способ. Метанол — сильный яд.',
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
    sell: 260,
    requires: { catalyst: true },
    equation: 'C₂H₄ + H₂O →(H₃PO₄) C₂H₅OH',
    note: 'Гидратация этена идёт в присутствии фосфорной кислоты.',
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
    sell: 320,
    requires: { catalyst: true },
    equation: 'C₃H₆ + H₂O →(H₃PO₄) CH₃–CH(OH)–CH₃',
    note: 'Присоединение по Марковникову даёт вторичный спирт.',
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
    sell: 720,
    requires: { heat: 3, catalyst: true },
    equation: 'C₆H₅Cl + NaOH →(t, p) C₆H₅OH + NaCl',
    note: 'Щелочной гидролиз хлорбензола требует высокой температуры и давления.',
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
    sell: 330,
    requires: { heat: 1, catalyst: true },
    equation: '2CH₃OH + O₂ →(Ag, t) 2HCHO + 2H₂O',
    note: 'Окисление метанола на серебряном катализаторе.',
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
    sell: 390,
    requires: { heat: 1, catalyst: true },
    equation: '2C₂H₅OH + O₂ →(Cu, t) 2CH₃CHO + 2H₂O',
    note: 'Мягкое окисление этанола медью при нагревании.',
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
    sell: 470,
    requires: { catalyst: true },
    equation: '2HCHO + O₂ →(кат.) 2HCOOH',
    note: 'Муравьиная кислота — единственная карбоновая с альдегидной группой.',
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
    sell: 540,
    requires: { catalyst: true },
    equation: '2CH₃CHO + O₂ →(кат.) 2CH₃COOH',
    note: 'Стадия окисления этаналя в производстве уксусной кислоты.',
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
    sell: 680,
    requires: { catalyst: true, condenser: true },
    equation: 'CH₃COOH + CH₃OH ⇄(H₂SO₄) CH₃COOCH₃ + H₂O',
    note: 'Реакция этерификации обратима; серная кислота — катализатор.',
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
    sell: 790,
    requires: { catalyst: true, condenser: true },
    equation: 'CH₃COOH + C₂H₅OH ⇄(H₂SO₄) CH₃COOC₂H₅ + H₂O',
    note: 'Классический сложный эфир с фруктовым запахом.',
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
    sell: 430,
    requires: { heat: 1 },
    equation: 'CH₃Cl + 2NH₃ → CH₃NH₂ + NH₄Cl',
    note: 'Алкилирование аммиака хлорметаном.',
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
    sell: 640,
    requires: { heat: 1, catalyst: true },
    equation: 'C₆H₆ + HNO₃ →(H₂SO₄) C₆H₅NO₂ + H₂O',
    note: 'Нитрование бензола смесью концентрированных кислот.',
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
    sell: 900,
    requires: { heat: 1, catalyst: true },
    equation: 'C₆H₅NO₂ + 3H₂ →(кат., t) C₆H₅NH₂ + 2H₂O',
    note: 'Восстановление нитробензола — реакция Зинина.',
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

export function requirementLabels(requires: RecipeRequirement): string[] {
  const labels: string[] = []
  if (requires.heat) labels.push(`Нагрев ${HEAT_LABELS[requires.heat]}`)
  if (requires.catalyst) labels.push('Катализатор')
  if (requires.condenser) labels.push('Холодильник')
  return labels
}
