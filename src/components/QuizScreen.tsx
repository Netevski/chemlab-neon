import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { CHAPTERS, chapterById } from '../data/chapters'
import { quizByChapter, type QuizQuestion } from '../data/quiz'
import { currentChapter, isChapterUnlocked, quizReward } from '../game/logic'
import { money } from '../game/format'
import type { GameState } from '../game/types'
import {
  ArrowLeftIcon,
  CheckIcon,
  CloseIcon,
  FireIcon,
  LockIcon,
  SparkIcon,
} from './Icons'

interface QuizScreenProps {
  state: GameState
  onAnswer: (correct: boolean, reward: number, streak: number) => void
  onBack: () => void
}

const LETTERS = ['А', 'Б', 'В', 'Г']

function pickQuestion(chapter: number, excludeId?: string): QuizQuestion {
  const pool = quizByChapter(chapter)
  const filtered = excludeId ? pool.filter((question) => question.id !== excludeId) : pool
  const source = filtered.length > 0 ? filtered : pool
  return source[Math.floor(Math.random() * source.length)]
}

export function QuizScreen({ state, onAnswer, onBack }: QuizScreenProps) {
  const initialChapter = currentChapter(state).id
  const [chapterId, setChapterId] = useState(initialChapter)
  const [question, setQuestion] = useState<QuizQuestion>(() => pickQuestion(initialChapter))
  const [answer, setAnswer] = useState<number | null>(null)
  const [lastReward, setLastReward] = useState(0)
  const [streak, setStreak] = useState(0)
  const [session, setSession] = useState({ correct: 0, wrong: 0, earned: 0 })
  const feedbackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (answer === null) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    feedbackRef.current?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'nearest',
    })
  }, [answer])

  const options = useMemo(() => {
    const list = question.options.map((text, index) => ({
      text,
      correct: index === question.correct,
    }))
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      const current = list[i]
      list[i] = list[j]
      list[j] = current
    }
    return list
  }, [question])

  const chapter = chapterById(chapterId)
  const answered = answer !== null
  const isCorrectAnswer = answer !== null && options[answer].correct

  const handleChapter = (id: number) => {
    if (id === chapterId || !isChapterUnlocked(state, id)) return
    setChapterId(id)
    setQuestion(pickQuestion(id))
    setAnswer(null)
    setLastReward(0)
  }

  const handleAnswer = (index: number) => {
    if (answered) return
    setAnswer(index)
    const correct = options[index].correct
    if (correct) {
      const reward = quizReward(state, streak)
      setLastReward(reward)
      setStreak((value) => value + 1)
      setSession((value) => ({
        ...value,
        correct: value.correct + 1,
        earned: value.earned + reward,
      }))
      onAnswer(true, reward, streak + 1)
    } else {
      setStreak(0)
      setSession((value) => ({ ...value, wrong: value.wrong + 1 }))
      onAnswer(false, 0, 0)
    }
  }

  const nextQuestion = () => {
    setQuestion(pickQuestion(chapterId, question.id))
    setAnswer(null)
    setLastReward(0)
  }

  return (
    <section className="screen screen--quiz">
      <button type="button" className="back-btn" onClick={onBack}>
        <ArrowLeftIcon size={17} />
        Назад в лабораторию
      </button>

      <header className="screen-head">
        <span className="eyebrow">Дополнительный доход</span>
        <h1>Викторина</h1>
        <p>
          Вопросы по реакциям, условиям и побочным продуктам. Серия верных ответов
          увеличивает награду.
        </p>
      </header>

      <div className="chip-row" role="tablist" aria-label="Тема викторины">
        {CHAPTERS.map((item) => {
          const unlocked = isChapterUnlocked(state, item.id)
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={chapterId === item.id}
              className={`chip${chapterId === item.id ? ' is-active' : ''}`}
              disabled={!unlocked}
              onClick={() => handleChapter(item.id)}
            >
              {!unlocked && <LockIcon size={12} />}
              {item.quizLabel}
            </button>
          )
        })}
      </div>

      <article className="quiz-card" style={{ '--accent': chapter.accent } as CSSProperties}>
        <div className="quiz-card__head">
          <span className="eyebrow">
            Глава {chapter.id} · {chapter.quizLabel}
          </span>
          <span className={`streak${streak > 0 ? ' is-hot' : ''}`}>
            <FireIcon size={14} />
            серия {streak}
          </span>
        </div>

        <h2 className="quiz-card__question">{question.question}</h2>

        <div className="quiz-options">
          {options.map((option, index) => {
            const classes = ['quiz-option']
            if (answered) {
              if (option.correct) classes.push('is-correct')
              else if (index === answer) classes.push('is-wrong')
              else classes.push('is-dim')
            }
            return (
              <button
                key={option.text}
                type="button"
                className={classes.join(' ')}
                onClick={() => handleAnswer(index)}
                disabled={answered}
              >
                <span className="quiz-option__letter">{LETTERS[index]}</span>
                <span>{option.text}</span>
              </button>
            )
          })}
        </div>

        {answered ? (
          <div
            ref={feedbackRef}
            className={`quiz-feedback${isCorrectAnswer ? ' is-ok' : ' is-no'}`}
          >
            <div className="quiz-feedback__head">
              {isCorrectAnswer ? (
                <>
                  <CheckIcon size={18} />
                  Верно! +{money(lastReward)}
                </>
              ) : (
                <>
                  <CloseIcon size={18} />
                  Неверно
                </>
              )}
            </div>
            <p>{question.explanation}</p>
            <button type="button" className="btn btn--primary btn--block" onClick={nextQuestion}>
              Следующий вопрос
            </button>
          </div>
        ) : (
          <div className="quiz-hint">
            <SparkIcon size={16} />
            Награда: {money(quizReward(state, streak))} за верный ответ
            {state.equipment.chromatograph && ' · хроматограф активен'}
          </div>
        )}
      </article>

      <div className="quiz-session">
        <div>
          <b>{session.correct}</b>
          <span>верно</span>
        </div>
        <div>
          <b>{session.wrong}</b>
          <span>ошибок</span>
        </div>
        <div>
          <b>{money(session.earned)}</b>
          <span>за сессию</span>
        </div>
        <div>
          <b>{money(state.quizEarned)}</b>
          <span>всего</span>
        </div>
      </div>

      <p className="quiz-note">
        {state.quiz.correct + state.quiz.wrong > 0
          ? `Отвечено вопросов: ${state.quiz.correct + state.quiz.wrong} · лучшая серия: ${state.quiz.bestStreak}`
          : 'Вопросы соответствуют курсу органической химии 10 класса.'}
      </p>
    </section>
  )
}
