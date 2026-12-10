import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { CHAPTERS, chapterById } from '../data/chapters'
import { QUIZ_QUESTIONS, quizByChapter, type QuizQuestion } from '../data/quiz'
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
  TimerIcon,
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

  type ExamPhase = 'idle' | 'run' | 'done'
  const [examPhase, setExamPhase] = useState<ExamPhase>('idle')
  const [examQuestions, setExamQuestions] = useState<QuizQuestion[]>([])
  const [examIndex, setExamIndex] = useState(0)
  const [examResults, setExamResults] = useState<boolean[]>([])
  const [examStreak, setExamStreak] = useState(0)
  const [examEarned, setExamEarned] = useState(0)
  const [examTimeLeft, setExamTimeLeft] = useState(180)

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

  const examQuestion = examQuestions[examIndex]
  const examOptions = useMemo(() => {
    if (!examQuestion) return []
    const list = examQuestion.options.map((text, index) => ({
      text,
      correct: index === examQuestion.correct,
    }))
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      const current = list[i]
      list[i] = list[j]
      list[j] = current
    }
    return list
  }, [examQuestion?.id])

  useEffect(() => {
    if (examPhase !== 'run') return
    const timer = window.setInterval(() => {
      setExamTimeLeft((value) => {
        if (value <= 1) {
          setExamPhase('done')
          return 0
        }
        return value - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [examPhase])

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
      const reward = quizReward(state, streak, chapterId)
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

  const startExam = () => {
    const pool = QUIZ_QUESTIONS.filter((item) => isChapterUnlocked(state, item.chapter))
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 20)
    setExamQuestions(shuffled)
    setExamIndex(0)
    setExamResults([])
    setExamStreak(0)
    setExamEarned(0)
    setExamTimeLeft(180)
    setExamPhase('run')
  }

  const answerExam = (correct: boolean) => {
    if (examPhase !== 'run' || !examQuestion) return
    const reward = correct ? quizReward(state, examStreak, examQuestion.chapter) : 0
    onAnswer(correct, reward, correct ? examStreak + 1 : 0)
    setExamEarned((value) => value + reward)
    setExamStreak(correct ? examStreak + 1 : 0)
    setExamResults((value) => [...value, correct])
    if (examIndex >= examQuestions.length - 1) {
      setExamPhase('done')
    } else {
      setExamIndex((value) => value + 1)
    }
  }

  if (examPhase === 'run' && examQuestion) {
    const minutes = Math.floor(examTimeLeft / 60)
    const seconds = String(examTimeLeft % 60).padStart(2, '0')
    return (
      <section className="screen screen--quiz screen--exam">
        <header className="screen-head">
          <span className="eyebrow">Экзамен · без подсказок</span>
          <h1>Экзамен</h1>
          <p>
            Вопрос {examIndex + 1} из {examQuestions.length}. Правильные ответы платят
            как в обычной викторине.
          </p>
        </header>

        <div className="exam-timer">
          <span>
            <TimerIcon size={16} /> Осталось времени
          </span>
          <b>
            {minutes}:{seconds}
          </b>
        </div>
        <div className="progress">
          <div className="progress__track">
            <div
              className="progress__fill"
              style={{ width: `${((examIndex + 1) / examQuestions.length) * 100}%` }}
            />
          </div>
        </div>

        <article className="quiz-card">
          <h2 className="quiz-card__question">{examQuestion.question}</h2>
          <div className="quiz-options">
            {examOptions.map((option, index) => (
              <button
                key={option.text}
                type="button"
                className="quiz-option"
                onClick={() => answerExam(option.correct)}
              >
                <span className="quiz-option__letter">{LETTERS[index]}</span>
                <span>{option.text}</span>
              </button>
            ))}
          </div>
          <p className="quiz-note">Разбор ответов откроется после экзамена.</p>
        </article>
      </section>
    )
  }

  if (examPhase === 'done') {
    const score = examResults.filter(Boolean).length
    const total = examQuestions.length
    const rank =
      score >= Math.ceil(total * 0.9)
        ? 'Отлично — лабораторный разряд V'
        : score >= Math.ceil(total * 0.7)
          ? 'Хорошо — разряд IV'
          : score >= Math.ceil(total * 0.5)
            ? 'Удовлетворительно — разряд III'
            : 'Пока пересдача — загляни в справочник'
    return (
      <section className="screen screen--quiz screen--exam">
        <header className="screen-head">
          <span className="eyebrow">Экзамен завершён</span>
          <h1>{rank}</h1>
          <p>
            Верных ответов: {score} из {total}. Заработано на экзамене:{' '}
            {money(examEarned)}.
          </p>
        </header>
        <div className="exam-done-actions">
          <button type="button" className="btn btn--primary" onClick={startExam}>
            Пройти ещё раз
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setExamPhase('idle')}
          >
            Обычная викторина
          </button>
        </div>
      </section>
    )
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
          Вопросы по реакциям, условиям и побочным продуктам. Награда растёт с главой
          вопроса и серией верных ответов.
        </p>
      </header>

      <div className="exam-banner">
        <span className="exam-banner__icon">
          <TimerIcon size={20} />
        </span>
        <div>
          <b>Экзамен</b>
          <small>20 вопросов на время по всем открытым главам</small>
        </div>
        <button type="button" className="btn btn--ghost btn--xs" onClick={startExam}>
          Начать
        </button>
      </div>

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
            Награда за эту главу: {money(quizReward(state, streak, chapterId))}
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
