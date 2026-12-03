import type { ErrorCard, ErrorType } from '../db/types'

/** Интервалы ящиков Лайтнера в днях (F7): ящик 1 → 1 день, … ящик 5 → 30 дней. */
export const INTERVALS = [1, 3, 7, 14, 30] as const

export const ERROR_TYPES: Record<ErrorType, string> = {
  theory: 'Не знал теорию',
  bug: 'Баг в коде',
  careless: 'Невнимательность',
  time: 'Не хватило времени',
  approach: 'Неверный подход',
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

export function intervalFor(box: ErrorCard['box']): number {
  return INTERVALS[box - 1]
}

/** Новая карточка ошибки: ящик 1, первое повторение завтра. */
export function newCardSchedule(today: string): Pick<ErrorCard, 'box' | 'nextReviewDate'> {
  return { box: 1, nextReviewDate: addDays(today, INTERVALS[0]) }
}

/** Правильный ответ поднимает на ящик выше (максимум 5), неправильный возвращает в первый. */
export function review(card: ErrorCard, correct: boolean, today: string): ErrorCard {
  const box = (correct ? Math.min(5, card.box + 1) : 1) as ErrorCard['box']
  return { ...card, box, nextReviewDate: addDays(today, intervalFor(box)) }
}

/** Карточки к повторению сегодня (включая просроченные), самые старые первыми. */
export function dueCards(cards: ErrorCard[], today: string): ErrorCard[] {
  return cards.filter((c) => c.nextReviewDate <= today).sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate))
}

/** Просроченные: повторение должно было пройти раньше сегодняшнего дня. */
export function overdueCards(cards: ErrorCard[], today: string): ErrorCard[] {
  return cards.filter((c) => c.nextReviewDate < today)
}
