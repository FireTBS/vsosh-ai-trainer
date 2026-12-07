import { describe, expect, it } from 'vitest'
import { buildTour, scoreTour } from './tour'
import type { Question } from './academy'
import type { CodeTask } from '../data/academy/codeTypes'

const q = (id: string, topic: string, level: 1 | 2 | 3): Question => ({ id, topic, level, q: id, opts: ['a', 'b'], ans: 0, why: '' })
const bank: Question[] = [
  ...Array.from({ length: 20 }, (_, i) => q(`h${i}`, `t${i % 8}`, 2)),
  ...Array.from({ length: 20 }, (_, i) => q(`gen-x-${i}`, `t${i % 8}`, 3)),
  q('easy', 't0', 1),
]
const task = (id: string, level: 1 | 2 | 3): CodeTask => ({ id, title: id, level, topic: 'algo', statement: '', starter: '', solution: '', tests: [{ in: '', out: '' }, { in: '', out: '' }], tol: null, why: '' })
const tasks = [task('a', 3), task('b', 1), task('c', 2), task('d', 2)]

describe('пробный тур', () => {
  it('собирает 12 разных вопросов уровня 2–3, не больше двух на тему, и 3 задачи, сначала нерешённые', () => {
    const t = buildTour(bank, tasks, new Set(['b']), 90)
    expect(t.qids).toHaveLength(12)
    expect(new Set(t.qids).size).toBe(12)
    expect(t.qids).not.toContain('easy')
    const per = new Map<string, number>()
    for (const id of t.qids) { const top = bank.find((x) => x.id === id)!.topic; per.set(top, (per.get(top) ?? 0) + 1) }
    expect(Math.max(...per.values())).toBeLessThanOrEqual(2)
    expect(t.codeIds).toHaveLength(3)
    expect(t.codeIds).not.toContain('b')
  })
  it('считает баллы: 100 за вопросы и по 100 за задачу пропорционально тестам', () => {
    const t = { startedAt: '2026-12-07T10:00:00.000Z', minutes: 60, qids: ['h0', 'h1', 'h2', 'h3'], codeIds: ['a', 'c'], answers: { h0: 0, h1: 0, h2: 1 }, code: { a: { passed: 1, total: 2 } }, finishedAt: '2026-12-07T10:30:00.000Z' }
    const r = scoreTour(t, bank)
    expect(r.quiz).toEqual([2, 4])
    expect(r.score).toBe(50 + 50 + 0)
    expect(r.max).toBe(300)
    expect(r.usedMin).toBe(30)
  })
})
