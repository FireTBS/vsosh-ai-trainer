import { describe, expect, it } from 'vitest'
import { seedTopics } from '../data/topics'
import type { ErrorCard, Session } from '../db/types'
import { activeDaysLastWeek, averageMinutes, mockTrend, readiness, streak } from './stats'

describe('статистика', () => {
  it('стрик считает дни подряд до сегодня или вчера', () => {
    expect(streak(['2026-12-01', '2026-12-02', '2026-12-03'], '2026-12-03')).toBe(3)
    expect(streak(['2026-12-01', '2026-12-02'], '2026-12-03')).toBe(2)
    expect(streak(['2026-12-01'], '2026-12-03')).toBe(0)
  })
  it('дни активности за неделю', () => {
    expect(activeDaysLastWeek(['2026-11-26', '2026-11-27', '2026-12-03', '2026-12-03'], '2026-12-03')).toBe(2)
  })
  it('среднее время', () => {
    expect(averageMinutes([])).toBeNull()
  })
  it('готовность: низкая в начале, высокая при уровнях 4, штраф за просрочку', () => {
    const t = seedTopics()
    expect(readiness(t, [], [], '2026-12-03').level).toBe('низкая')
    const strong = t.map((x) => ({ ...x, level: 4 as const }))
    expect(readiness(strong, [], [], '2026-12-03').level).toBe('высокая')
    const overdue: ErrorCard[] = [{ id: '1', attemptId: '', topicId: null, errorType: 'bug', lesson: '', box: 1, nextReviewDate: '2026-11-01' }]
    expect(readiness(strong, overdue, [], '2026-12-03').score).toBeCloseTo(0.85)
  })
  it('тренд туров по дате', () => {
    const s = (d: string, score: number): Session => ({ id: d, type: 'mock', taskIds: [], plannedMinutes: 180, startedAt: `${d}T10:00:00Z`, endedAt: null, totalScore: score, notes: '', resultsSaved: true })
    expect(mockTrend([s('2026-12-10', 50), s('2026-12-01', 40)]).map((x) => x.score)).toEqual([40, 50])
  })
})
