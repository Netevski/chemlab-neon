export interface NamedReactionInfo {
  name: string
  scientists?: string
  essence: string
  conditions: string
  byproducts: string
  example: string
  chapter: number
}

/** Именные реакции и ключевые превращения, которые встречаются в игре. */
export const NAMED_REACTIONS: NamedReactionInfo[] = [
  {
    name: 'Прямой синтез из простых веществ',
    essence: 'Соединение углерода и водорода в газовой установке с образованием алкана.',
    conditions: 'Нагревание, никелевый катализатор (в игре — газовая установка).',
    byproducts: 'Нет',
    example: 'C + 2H₂ → CH₄',
    chapter: 1,
  },
  {
    name: 'Радикальное хлорирование алканов',
    essence: 'Замещение атома водорода на хлор под действием света. Реакция идёт по цепному механизму.',
    conditions: 'УФ-облучение (или свет), хлор.',
    byproducts: 'HCl',
    example: 'CH₄ + Cl₂ → CH₃Cl + HCl',
    chapter: 1,
  },
  {
    name: 'Дегидрирование алканов',
    essence: 'Отщепление водорода от алкана с образованием алкена. Обратная реакция — гидрирование.',
    conditions: '500–600 °C, никелевый или хромовый катализатор.',
    byproducts: 'H₂',
    example: 'C₂H₆ → C₂H₄ + H₂',
    chapter: 2,
  },
  {
    name: 'Пиролиз метана',
    essence: 'Разложение метана при очень высокой температуре с образованием ацетилена.',
    conditions: 'Около 1500 °C (в игре — муфельная печь).',
    byproducts: 'H₂',
    example: '2CH₄ → C₂H₂ + 3H₂',
    chapter: 2,
  },
  {
    name: 'Реакция Бертло (тримеризация ацетилена)',
    scientists: 'М. Бертло',
    essence: 'Три молекулы ацетилена замыкаются в бензольное кольцо.',
    conditions: '600 °C, активированный уголь.',
    byproducts: 'Нет',
    example: '3C₂H₂ → C₆H₆',
    chapter: 2,
  },
  {
    name: 'Электрофильное хлорирование аренов',
    essence: 'Замещение водорода ароматического кольца на хлор в присутствии кислоты Льюиса.',
    conditions: 'Катализатор FeCl₃, без сильного нагрева.',
    byproducts: 'HCl',
    example: 'C₆H₆ + Cl₂ → C₆H₅Cl + HCl',
    chapter: 2,
  },
  {
    name: 'Гидратация алкенов (правило Марковникова)',
    scientists: 'В. В. Марковников',
    essence: 'Присоединение воды по двойной связи. Водород идёт к более гидрированному атому углерода.',
    conditions: 'Катализатор H₃PO₄, нагревание.',
    byproducts: 'Нет',
    example: 'C₂H₄ + H₂O → C₂H₅OH',
    chapter: 3,
  },
  {
    name: 'Щелочной гидролиз галогеналкана',
    essence: 'Замена галогена на гидроксильную группу под действием щёлочи.',
    conditions: 'Водный раствор NaOH, нагревание.',
    byproducts: 'NaCl',
    example: 'CH₃Cl + NaOH → CH₃OH + NaCl',
    chapter: 3,
  },
  {
    name: 'Межмолекулярная дегидратация спиртов',
    essence: 'Две молекулы спирта соединяются в простой эфир с отщеплением воды.',
    conditions: '140 °C, концентрированная H₂SO₄, холодильник.',
    byproducts: 'H₂O',
    example: '2C₂H₅OH → C₂H₅OC₂H₅ + H₂O',
    chapter: 3,
  },
  {
    name: 'Щелочной гидролиз хлорбензола',
    essence: 'Замена хлора в ароматическом кольце на OH. Промышленный способ получения фенола.',
    conditions: 'Высокая температура и давление, NaOH (автоклав).',
    byproducts: 'NaCl',
    example: 'C₆H₅Cl + NaOH → C₆H₅OH + NaCl',
    chapter: 3,
  },
  {
    name: 'Каталитическое окисление спиртов',
    essence: 'Спирт окисляется до альдегида, альдегид — до карбоновой кислоты.',
    conditions: 'Cu или Ag, нагревание, кислород.',
    byproducts: 'H₂O',
    example: '2C₂H₅OH + O₂ → 2CH₃CHO + 2H₂O',
    chapter: 4,
  },
  {
    name: 'Реакция этерификации',
    essence: 'Карбоновая кислота и спирт образуют сложный эфир. Реакция обратима.',
    conditions: 'Концентрированная H₂SO₄, нагревание, обратный холодильник.',
    byproducts: 'H₂O',
    example: 'CH₃COOH + C₂H₅OH ⇄ CH₃COOC₂H₅ + H₂O',
    chapter: 5,
  },
  {
    name: 'Алкилирование аммиака',
    essence: 'Галогеналкан реагирует с избытком аммиака, образуя первичный амин.',
    conditions: 'Избыток NH₃, нагревание.',
    byproducts: 'NH₄Cl',
    example: 'CH₃Cl + 2NH₃ → CH₃NH₂ + NH₄Cl',
    chapter: 5,
  },
  {
    name: 'Нитрование бензола',
    essence: 'Введение нитрогруппы NO₂ в ароматическое кольцо.',
    conditions: 'Нитрующая смесь HNO₃ + H₂SO₄, нагревание.',
    byproducts: 'H₂O',
    example: 'C₆H₆ + HNO₃ → C₆H₅NO₂ + H₂O',
    chapter: 5,
  },
  {
    name: 'Реакция Зинина',
    scientists: 'Н. Н. Зинин',
    essence: 'Восстановление нитробензола до анилина — способ получения ароматических аминов.',
    conditions: 'Водород, металлический катализатор, нагревание.',
    byproducts: 'H₂O',
    example: 'C₆H₅NO₂ + 3H₂ → C₆H₅NH₂ + 2H₂O',
    chapter: 5,
  },
  {
    name: 'Спиртовое брожение',
    essence: 'Дрожжи расщепляют глюкозу на этанол и углекислый газ без доступа воздуха.',
    conditions: 'Дрожжи, температура около 30 °C, отсутствие кислорода.',
    byproducts: 'CO₂',
    example: 'C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂',
    chapter: 6,
  },
  {
    name: 'Омыление жиров',
    essence: 'Щелочной гидролиз жира: образуются мыло (соли высших кислот) и глицерин.',
    conditions: 'NaOH, нагревание.',
    byproducts: 'глицерин',
    example: 'Жир + 3NaOH → мыло + глицерин',
    chapter: 6,
  },
  {
    name: 'Полимеризация алкенов',
    essence: 'Мономеры с двойной связью сшиваются в длинную цепь: π-связь раскрывается, σ-связи C–C сохраняются.',
    conditions: 'Катализатор, нагревание; для полиэтилена — давление.',
    byproducts: 'Нет',
    example: 'nCH₂=CH₂ → (–CH₂–CH₂–)ₙ',
    chapter: 7,
  },
]

export interface FunctionalGroup {
  name: string
  formula: string
  className: string
  example: string
}

export const FUNCTIONAL_GROUPS: FunctionalGroup[] = [
  { name: 'Гидроксильная', formula: '–OH', className: 'Спирты, фенолы', example: 'C₂H₅OH' },
  { name: 'Альдегидная', formula: '–CHO', className: 'Альдегиды', example: 'CH₃CHO' },
  { name: 'Карбоксильная', formula: '–COOH', className: 'Карбоновые кислоты', example: 'CH₃COOH' },
  { name: 'Сложноэфирная', formula: '–COO–', className: 'Сложные эфиры', example: 'CH₃COOC₂H₅' },
  { name: 'Аминогруппа', formula: '–NH₂', className: 'Амины, аминокислоты', example: 'CH₃NH₂' },
  { name: 'Двойная связь', formula: 'C=C', className: 'Алкены', example: 'C₂H₄' },
  { name: 'Тройная связь', formula: 'C≡C', className: 'Алкины', example: 'C₂H₂' },
  { name: 'Ароматическое кольцо', formula: 'C₆H₅–', className: 'Арены', example: 'C₆H₆' },
]

export interface FormulaRow {
  className: string
  formula: string
  example: string
}

export const FORMULA_ROWS: FormulaRow[] = [
  { className: 'Алканы', formula: 'CₙH₂ₙ₊₂', example: 'CH₄, C₂H₆' },
  { className: 'Алкены', formula: 'CₙH₂ₙ', example: 'C₂H₄, C₃H₆' },
  { className: 'Алкины', formula: 'CₙH₂ₙ₋₂', example: 'C₂H₂' },
  { className: 'Арены', formula: 'CₙH₂ₙ₋₆', example: 'C₆H₆' },
  { className: 'Предельные спирты', formula: 'CₙH₂ₙ₊₁OH', example: 'C₂H₅OH' },
  { className: 'Альдегиды', formula: 'CₙH₂ₙO', example: 'CH₃CHO' },
  { className: 'Карбоновые кислоты', formula: 'CₙH₂ₙO₂', example: 'CH₃COOH' },
  { className: 'Сложные эфиры', formula: 'CₙH₂ₙO₂', example: 'CH₃COOC₂H₅' },
]
