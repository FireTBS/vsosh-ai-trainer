import { describe, expect, it } from 'vitest'
import { EGE } from '../data/ege'
import { egeToday, maxPrimary, primaryFor, primaryScore, taskStats, testScore, weakTasks } from './ege'
import type { EgeMock, EgePractice } from '../db/types'

const mock = (subject: EgeMock['subject'], scores: Record<number, number>, date = '2026-12-01'): EgeMock => ({ id: date + subject, subject, date, scores, note: '' })

describe('ЕГЭ', () => {
  it('максимум первичных баллов совпадает с форматом', () => {
    expect(maxPrimary('math')).toBe(32)
    expect(maxPrimary('inf')).toBe(29)
    expect(maxPrimary('rus')).toBe(50)
    expect(EGE.inf.tasks).toHaveLength(27)
    expect(EGE.math.tasks).toHaveLength(19)
  })

  it('первичный балл обрезается по максимуму задания', () => {
    expect(primaryScore('inf', { 1: 1, 26: 5, 27: 2 })).toBe(5)
  })

  it('шкала: точные точки и интерполяция', () => {
    expect(testScore('inf', 19)).toEqual({ score: 75, exact: true })
    expect(testScore('rus', 38)).toEqual({ score: 70, exact: false })
    expect(primaryFor('inf', 75)).toBe(19)
  })

  it('слабые номера и задание на сегодня', () => {
    const mocks = [mock('inf', { 1: 1, 2: 0, 3: 1, 26: 1 })]
    const practice: EgePractice[] = [{ id: 'p', subject: 'inf', task: 2, date: '2026-12-02', total: 4, correct: 1 }]
    const st = taskStats('inf', mocks, practice, '2026-12-03')
    expect(st[1].rate).toBeCloseTo(0.2)
    expect(weakTasks('inf', st, 2).map((w) => w.n)).toEqual([2, 26])
    const today = egeToday(mocks, practice, '2026-12-03')
    expect(today.find((x) => x.subject === 'inf')?.task).toBe(2)
    expect(today.find((x) => x.subject === 'math')?.task).toBeNull()
  })
})
