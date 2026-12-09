export interface Chapter {
  id: number
  code: string
  title: string
  short: string
  /** Короткая подпись для чипов викторины и фильтров. */
  quizLabel: string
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
    accent: '#22e0ff',
    tip: 'Собери метан из углерода и водорода прямо на газовой установке. Формулы и условия реакций — в справочнике.',
  },
  {
    id: 2,
    code: 'CH-02',
    title: 'Непредельные и ароматические',
    short: 'Алкены · алкины · арены',
    quizLabel: 'Алкены',
    accent: '#b6ff3c',
    tip: 'Дегидрирование этана требует горелки и катализатора. Для бензола понадобится муфельная печь.',
  },
  {
    id: 3,
    code: 'CH-03',
    title: 'Спирты и фенолы',
    short: 'Одноатомные · многоатомные · ароматические',
    quizLabel: 'Спирты',
    accent: '#ff4ecd',
    tip: 'Одинаковые реагенты при разных условиях дают разные продукты: 140 °C — эфир, высокая температура — этен.',
  },
  {
    id: 4,
    code: 'CH-04',
    title: 'Альдегиды и карбоновые кислоты',
    short: 'Окисление · серебряное зеркало · этерификация',
    quizLabel: 'Кислоты',
    accent: '#ffc94d',
    tip: 'Окисляй спирты и альдегиды ступенчато: каждая ступень повышает цену продукта и открывает новые заказы.',
  },
  {
    id: 5,
    code: 'CH-05',
    title: 'Сложные эфиры и азотсодержащие',
    short: 'Эфиры · жиры · амины · аминокислоты',
    quizLabel: 'Эфиры',
    accent: '#a78bfa',
    tip: 'Этерификация требует холодильника и катализатора, а анилин получают по реакции Зинина.',
  },
]

export const MAX_CHAPTER = CHAPTERS.length

export const chapterById = (id: number): Chapter =>
  CHAPTERS.find((chapter) => chapter.id === id) ?? CHAPTERS[0]
