export interface Chapter {
  id: number
  code: string
  title: string
  short: string
  /** Короткая подпись для чипов викторины. */
  quizLabel: string
  /** Цель по выручке от продаж, после которой открывается следующая глава. */
  goal: number
  accent: string
  tip: string
}

export const CHAPTERS: Chapter[] = [
  {
    id: 1,
    code: 'CH-01',
    title: 'Предельные углеводороды',
    short: 'Алканы',
    quizLabel: 'Алканы',
    goal: 250,
    accent: '#22e0ff',
    tip: 'Начни с метана: 1 углерод + 2 водорода. Продай продукт и купи горелку — она откроет реакции с нагревом.',
  },
  {
    id: 2,
    code: 'CH-02',
    title: 'Непредельные и ароматические',
    short: 'Алкены · алкины · арены',
    quizLabel: 'Алкены',
    goal: 1_200,
    accent: '#b6ff3c',
    tip: 'Дегидрирование этана даёт этен — сырьё для спиртов. Ацетилен собирается из метана при 1500 °C.',
  },
  {
    id: 3,
    code: 'CH-03',
    title: 'Спирты и фенолы',
    short: 'Одноатомные · многоатомные · ароматические',
    quizLabel: 'Спирты',
    goal: 3_500,
    accent: '#ff4ecd',
    tip: 'Этен + вода = этанол. Для гидратации нужен каталитический блок, для фенола — горелка III.',
  },
  {
    id: 4,
    code: 'CH-04',
    title: 'Альдегиды и карбоновые кислоты',
    short: 'Окисление · серебряное зеркало · этерификация',
    quizLabel: 'Кислоты',
    goal: 8_000,
    accent: '#ffc94d',
    tip: 'Окисляй спирты и альдегиды постепенно: каждая ступень повышает цену продукта.',
  },
  {
    id: 5,
    code: 'CH-05',
    title: 'Сложные эфиры и азотсодержащие',
    short: 'Эфиры · жиры · амины · аминокислоты',
    quizLabel: 'Эфиры',
    goal: 20_000,
    accent: '#a78bfa',
    tip: 'Этерификация требует холодильника, а анилин получают восстановлением нитробензола.',
  },
]

export const MAX_CHAPTER = CHAPTERS.length

export const chapterById = (id: number): Chapter =>
  CHAPTERS.find((chapter) => chapter.id === id) ?? CHAPTERS[0]
