import type { GameState } from '../game/types'

export interface Achievement {
  id: string
  name: string
  description: string
  test: (state: GameState) => boolean
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-synth',
    name: 'Первая молекула',
    description: 'Синтезировать первое вещество на газовой установке.',
    test: (s) => s.crafted >= 1,
  },
  {
    id: 'batch-master',
    name: 'Фабрика пачек',
    description: 'Накопить 50 синтезированных единиц варкой пачкой и вручную.',
    test: (s) => s.crafted >= 50,
  },
  {
    id: 'three-flasks',
    name: 'Три колбы',
    description: 'Установить вторую и третью колбы и вести три процесса сразу.',
    test: (s) => s.equipment.flask3,
  },
  {
    id: 'orders-10',
    name: 'Подрядчик',
    description: 'Выполнить 10 заказов лаборатории.',
    test: (s) => s.ordersFilled >= 10,
  },
  {
    id: 'turnover-20k',
    name: 'Оборот 20 000',
    description: 'Заработать 20 000 ₽ продажами и заказами.',
    test: (s) => s.salesEarned + s.orderEarned >= 20_000,
  },
  {
    id: 'biochem',
    name: 'Биохимик',
    description: 'Синтезировать белок — финальное вещество биохимии.',
    test: (s) => (s.synthesized.protein ?? 0) > 0,
  },
  {
    id: 'polymer',
    name: 'Полимерщик',
    description: 'Получить первый полимер: полиэтилен, полипропилен или полистирол.',
    test: (s) =>
      (s.synthesized.polyethylene ?? 0) > 0 ||
      (s.synthesized.polypropylene ?? 0) > 0 ||
      (s.synthesized.polystyrene ?? 0) > 0,
  },
  {
    id: 'scholar',
    name: 'Эрудит',
    description: 'Дать 50 верных ответов в викторине и анализе.',
    test: (s) => s.quiz.correct >= 50,
  },
  {
    id: 'automation',
    name: 'Роботизация',
    description: 'Купить роботизированную линию полной автоматизации.',
    test: (s) => s.equipment.roboticLine,
  },
  {
    id: 'reputation',
    name: 'Надёжная лаборатория',
    description: 'Поднять репутацию до 90 выполнением заказов.',
    test: (s) => s.reputation >= 90,
  },
]

export function unlockedAchievements(state: GameState): Achievement[] {
  return ACHIEVEMENTS.filter((achievement) => achievement.test(state))
}
