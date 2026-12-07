import { describe, expect, it } from 'vitest'
import { cfRecommend, cfStats, dailyCSV, portfolioMd, type CfSubmission } from './integrations'

const sub = (c: number, i: string, v: string, t: number, rating = 1200, tags = ['math']): CfSubmission =>
  ({ creationTimeSeconds: t, verdict: v, problem: { contestId: c, index: i, name: `${c}${i}`, rating, tags } })

describe('Codeforces', () => {
  const now = 1_000_000 * 1000
  const subs = [sub(1, 'A', 'WRONG_ANSWER', 999_000), sub(1, 'A', 'OK', 999_100), sub(1, 'A', 'OK', 999_200), sub(2, 'B', 'OK', 100, 1500, ['dp']), sub(3, 'C', 'TIME_LIMIT_EXCEEDED', 999_300)]
  it('считает решённые по первой OK и активность за неделю', () => {
    const st = cfStats(subs, now)
    expect(st.solved).toBe(2)
    expect(st.attempted).toBe(3)
    expect(st.lastWeek).toBe(1)
    expect(st.byRating).toEqual([[1200, 1], [1500, 1]])
  })
  it('рекомендует нерешённые в диапазоне рейтинга', () => {
    const st = cfStats(subs, now)
    const probs = [{ contestId: 1, index: 'A', name: 'a', rating: 1300, tags: [] }, { contestId: 5, index: 'A', name: 'b', rating: 1300, tags: ['dp'] }, { contestId: 6, index: 'A', name: 'c', rating: 2500, tags: [] }]
    expect(cfRecommend(probs, st, 1250).map((p) => p.contestId)).toEqual([5])
  })
})

describe('выгрузки', () => {
  it('CSV по дням', () => {
    const csv = dailyCSV(
      [{ id: '1', track: 'olymp', date: '2026-12-07', startedAt: '', endedAt: null, minutes: 90, label: '' }],
      [{ id: 'a', qid: 'q', topic: 'ml', level: 1, date: '2026-12-07', at: '', ok: true, mode: 'topic' }, { id: 'b', qid: 'q', topic: 'ml', level: 1, date: '2026-12-06', at: '', ok: false, mode: 'topic' }],
      [], [],
    ).split('\n')
    expect(csv).toHaveLength(3)
    expect(csv[1]).toBe('2026-12-06,0,0,1,0,0,0,0,0')
    expect(csv[2]).toBe('2026-12-07,1.5,0,1,1,100,0,0,0')
  })
  it('портфолио содержит разделы', () => {
    const md = portfolioMd({ name: 'Тест', today: '2026-12-07', certs: [{ id: 'ml-2', topic: 'ml', level: 2, date: '2026-12-01', score: 9, total: 10 }], topicTitle: () => 'Основы ML', codes: [], codeTitle: (x) => x, answers: [], hours: { olymp: 3, ege: 2 }, tours: [], arena: [] })
    expect(md).toContain('| Основы ML | Средний | 9/10 |')
    expect(md).toContain('07.12.2026')
  })
})
