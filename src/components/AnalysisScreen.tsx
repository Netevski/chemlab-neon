import { useMemo, useState } from 'react'
import { PRODUCTS, RECIPE_BY_ID, type Product } from '../data/recipes'
import { isChapterUnlocked, quizReward } from '../game/logic'
import { money } from '../game/format'
import type { GameState } from '../game/types'
import {
  ArrowLeftIcon,
  CheckIcon,
  CloseIcon,
  FlaskIcon,
  SparkIcon,
} from './Icons'

interface AnalysisScreenProps {
  state: GameState
  onResult: (correct: boolean, reward: number, streak: number) => void
  onBack: () => void
}

type TestId = 'bromine' | 'fecl3' | 'cuoh2' | 'agro' | 'iodine' | 'litmus'

const TESTS: { id: TestId; label: string }[] = [
  { id: 'bromine', label: 'Бромная вода' },
  { id: 'fecl3', label: 'Раствор FeCl₃' },
  { id: 'cuoh2', label: 'Свежий Cu(OH)₂' },
  { id: 'agro', label: 'Аммиачный раствор Ag₂O' },
  { id: 'iodine', label: 'Раствор йода I₂' },
  { id: 'litmus', label: 'Лакмус' },
]

const BROMINE_POSITIVE = new Set(['ethene', 'propene', 'ethyne', 'styrene'])
const SILVER_MIRROR = new Set(['glucose', 'formaldehyde', 'ethanal', 'formicAcid'])
const ACIDS = new Set(['aceticAcid', 'formicAcid'])
const BASES = new Set(['methylamine', 'aniline', 'soap'])

function observation(productId: string, testId: TestId): string {
  switch (testId) {
    case 'bromine':
      if (productId === 'phenol') return 'Выпал белый осадок — фенол бромируется по кольцу'
      return BROMINE_POSITIVE.has(productId)
        ? 'Бромная вода обесцветилась — есть кратная связь C=C или C≡C'
        : 'Бромная вода цвет не изменила'
    case 'fecl3':
      return productId === 'phenol'
        ? 'Фиолетовое окрашивание — качественная реакция на фенол'
        : 'Окраска не изменилась'
    case 'cuoh2':
      return productId === 'glycerin' || productId === 'glucose' || productId === 'ethyleneGlycol'
        ? 'Голубой осадок растворился с образованием ярко-синего раствора'
        : 'Голубой осадок остался без изменений'
    case 'agro':
      return SILVER_MIRROR.has(productId)
        ? 'На стенках пробирки появилось серебряное зеркало'
        : 'Серебряного зеркала нет'
    case 'iodine':
      return productId === 'starch'
        ? 'Сине-фиолетовое окрашивание — йод в спирали крахмала'
        : 'Окраска йода не изменилась'
    case 'litmus':
      if (ACIDS.has(productId)) return 'Лакмус покраснел — кислая среда'
      if (BASES.has(productId)) return 'Лакмус посинел — щелочная среда'
      return 'Лакмус не изменил цвет — среда нейтральная'
  }
}

function shuffled<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const current = copy[i]
    copy[i] = copy[j]
    copy[j] = current
  }
  return copy
}

function pickSample(state: GameState, excludeId?: string): Product {
  const pool = PRODUCTS.filter((product) => isChapterUnlocked(state, product.chapter))
  const filtered = excludeId ? pool.filter((p) => p.id !== excludeId) : pool
  const source = filtered.length > 0 ? filtered : pool
  return source[Math.floor(Math.random() * source.length)]
}

export function AnalysisScreen({ state, onResult, onBack }: AnalysisScreenProps) {
  const [sample, setSample] = useState<Product>(() => pickSample(state))
  const [testId, setTestId] = useState<TestId | null>(null)
  const [guess, setGuess] = useState<string | null>(null)
  const [streak, setStreak] = useState(0)
  const [score, setScore] = useState({ correct: 0, wrong: 0 })

  const options = useMemo(() => {
    const pool = PRODUCTS.filter((product) => isChapterUnlocked(state, product.chapter))
    const sameChapter = pool.filter(
      (product) => product.chapter === sample.chapter && product.id !== sample.id,
    )
    const others = shuffled(sameChapter.length >= 3 ? sameChapter : pool.filter((p) => p.id !== sample.id))
    return shuffled([sample, ...others.slice(0, 3)])
  }, [sample, state])

  const answered = guess !== null
  const isCorrect = answered && guess === sample.id
  const recipe = RECIPE_BY_ID.get(sample.recipeId)

  const chooseTest = (id: TestId) => {
    if (!answered) setTestId(id)
  }

  const chooseGuess = (productId: string) => {
    if (answered) return
    setGuess(productId)
    const correct = productId === sample.id
    if (correct) {
      const reward = quizReward(state, streak, sample.chapter)
      setStreak((value) => value + 1)
      setScore((value) => ({ ...value, correct: value.correct + 1 }))
      onResult(true, reward, streak + 1)
    } else {
      setStreak(0)
      setScore((value) => ({ ...value, wrong: value.wrong + 1 }))
      onResult(false, 0, 0)
    }
  }

  const next = () => {
    setSample(pickSample(state, sample.id))
    setTestId(null)
    setGuess(null)
  }

  return (
    <section className="screen screen--analysis">
      <button type="button" className="back-btn" onClick={onBack}>
        <ArrowLeftIcon size={17} />
        Назад в лабораторию
      </button>

      <header className="screen-head">
        <span className="eyebrow">Качественный анализ</span>
        <h1>Анализ проб</h1>
        <p>
          В колбе неизвестное вещество из открытых глав. Выбери реактив, посмотри
          наблюдение и определи вещество.
        </p>
      </header>

      <article className="analysis-card">
        <div className="analysis-card__head">
          <span className="eyebrow">Проба № · серия {streak}</span>
          <span className="badge">
            верно {score.correct} · ошибок {score.wrong}
          </span>
        </div>

        <div className="analysis-flask" aria-hidden="true">
          <FlaskIcon size={44} />
        </div>
        <h2 className="analysis-card__title">Неизвестное вещество</h2>
        <p className="analysis-card__hint">
          {testId
            ? observation(sample.id, testId)
            : 'Сначала выбери реактив ниже — проба ответит наблюдением.'}
        </p>

        <div className="analysis-tests">
          {TESTS.map((test) => (
            <button
              key={test.id}
              type="button"
              className={`chip${testId === test.id ? ' is-active' : ''}`}
              onClick={() => chooseTest(test.id)}
              disabled={answered}
            >
              {test.label}
            </button>
          ))}
        </div>

        <div className="analysis-options">
          {options.map((product) => {
            const classes = ['quiz-option']
            if (answered) {
              if (product.id === sample.id) classes.push('is-correct')
              else if (product.id === guess) classes.push('is-wrong')
              else classes.push('is-dim')
            }
            return (
              <button
                key={product.id}
                type="button"
                className={classes.join(' ')}
                onClick={() => chooseGuess(product.id)}
                disabled={!testId || answered}
              >
                <span className="formula-chip formula-chip--sm">{product.formula}</span>
                <span>{product.name}</span>
              </button>
            )
          })}
        </div>

        {!testId && !answered && (
          <div className="quiz-hint">
            <SparkIcon size={16} />
            Подсказка: сначала проба с реактивом, потом вариант ответа
          </div>
        )}

        {answered && (
          <div className={`quiz-feedback${isCorrect ? ' is-ok' : ' is-no'}`}>
            <div className="quiz-feedback__head">
              {isCorrect ? (
                <>
                  <CheckIcon size={18} />
                  Верно определено! +{money(quizReward(state, Math.max(0, streak - 1), sample.chapter))}
                </>
              ) : (
                <>
                  <CloseIcon size={18} />
                  Это был другой препарат — смотри разбор ниже
                </>
              )}
            </div>
            <p>
              <b>{sample.name} ({sample.formula}).</b> {recipe?.note}
            </p>
            <button type="button" className="btn btn--primary btn--block" onClick={next}>
              Следующая проба
            </button>
          </div>
        )}
      </article>
    </section>
  )
}
