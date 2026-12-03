import { describe, expect, it } from 'vitest'
import type { ErrorCard } from '../db/types'
import { addDays, dueCards, newCardSchedule, overdueCards, review } from './leitner'

const card = (p: Partial<ErrorCard> = {}): ErrorCard => ({
  id: 'c', attemptId: 'a', topicId: null, errorType: 'theory', lesson: '', box: 1, nextReviewDate: '2026-12-04', ...p,
})

describe('ящики Лайтнера', () => {
  it('новая карточка: ящик 1, повторение завтра', () => {
    expect(newCardSchedule('2026-12-31')).toEqual({ box: 1, nextReviewDate: '2027-01-01' })
  })
  it('правильный ответ поднимает по интервалам 1, 3, 7, 14, 30', () => {
    let c = card()
    const dates: string[] = []
    for (let i = 0; i < 5; i++) {
      c = review(c, true, '2026-12-10')
      dates.push(`${c.box}:${c.nextReviewDate}`)
    }
    expect(dates).toEqual(['2:2026-12-13', '3:2026-12-17', '4:2026-12-24', '5:2027-01-09', '5:2027-01-09'])
  })
  it('неправильный ответ возвращает в первый ящик', () => {
    expect(review(card({ box: 4 }), false, '2026-12-10')).toMatchObject({ box: 1, nextReviewDate: '2026-12-11' })
  })
  it('сегодняшние и просроченные повторения, старые первыми', () => {
    const cards = [card({ id: '1', nextReviewDate: '2026-12-05' }), card({ id: '2', nextReviewDate: '2026-12-03' }), card({ id: '3', nextReviewDate: '2026-12-09' })]
    expect(dueCards(cards, '2026-12-05').map((c) => c.id)).toEqual(['2', '1'])
    expect(overdueCards(cards, '2026-12-05').map((c) => c.id)).toEqual(['2'])
  })
  it('addDays переходит через год', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
  })
})
