import { Component, type ReactNode } from 'react'
import { SAVE_KEY } from '../game/logic'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

/** Граница на случай падения рендера: игра не должна встречать игрока белым экраном. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  private handleReload = () => {
    window.location.reload()
  }

  private handleResetSave = () => {
    try {
      window.localStorage.removeItem(SAVE_KEY)
    } catch {
      // reload ниже всё равно даст шанс восстановиться
    }
    window.location.reload()
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="error-boundary" role="alert">
        <h1>Что-то пошло не так в лаборатории</h1>
        <p className="error-boundary__text">
          Произошла непредвиденная ошибка интерфейса. Прогресс в сейве, скорее всего, цел —
          попробуй сначала просто перезагрузить страницу.
        </p>
        <button type="button" className="btn btn--primary" onClick={this.handleReload}>
          Перезагрузить
        </button>
        <button type="button" className="btn btn--ghost" onClick={this.handleResetSave}>
          Сбросить сейв и перезагрузить
        </button>
      </div>
    )
  }
}
