import { describe, expect, it } from 'vitest'
import { seedTopics } from '../data/topics'
import type { Attempt, Session, Task } from '../db/types'
import { diagnosticLevels, elapsedMinutes, formatDuration, isRunning, pickDiagnosticTasks, remainingMs } from './session'

const base: Session = {
  id: 's', type: 'mock', taskIds: [], plannedMinutes: 180, startedAt: null, endedAt: null, totalScore: null, notes: '',
}

describe('таймер тура', () => {
  it('считает остаток от времени старта, а не от тиков (фон и перезагрузка)', () => {
    const s = { ...base, startedAt: '2026-12-03T10:00:00.000Z' }
    expect(remainingMs(s, Date.parse('2026-12-03T10:00:00Z'))).toBe(180 * 60_000)
    expect(remainingMs(s, Date.parse('2026-12-03T12:30:00Z'))).toBe(30 * 60_000)
    expect(remainingMs(s, Date.parse('2026-12-03T14:00:00Z'))).toBe(0)
    expect(isRunning(s)).toBe(true)
    expect(elapsedMinutes({ ...s, endedAt: '2026-12-03T11:15:00.000Z' })).toBe(75)
  })
  it('форматирует время', () => {
    expect(formatDuration(3 * 3600_000)).toBe('3:00:00')
    expect(formatDuration(65_000)).toBe('01:05')
    expect(formatDuration(500)).toBe('00:01')
  })
})

const topics = seedTopics()
const mk = (id: string, topicIds: string[], difficulty: Task['difficulty']): Task => ({
  id, source: '', year: null, stage: '', grade: null, topicIds, difficulty, url: 'https://x.ru', notes: '',
})

describe('входная диагностика', () => {
  it('берёт задачи из всех блоков, по возможности разных тем', () => {
    const tasks = [mk('1', ['a-comb'], 1), mk('2', ['a-comb'], 2), mk('3', ['a-prob'], 3), mk('4', ['d-knn'], 2), mk('5', ['c-bs'], 1)]
    const picked = pickDiagnosticTasks(tasks, topics, 2).map((t) => t.id)
    expect(picked).toEqual(['1', '3', '5', '4'])
  })
  it('не берёт одну задачу дважды, даже если она в двух блоках', () => {
    const tasks = [mk('1', ['a-comb', 'c-dp'], 1), mk('2', ['c-bs'], 2)]
    expect(pickDiagnosticTasks(tasks, topics, 2).map((t) => t.id)).toEqual(['1', '2'])
  })
  it('выставляет стартовые уровни', () => {
    const tasks = [mk('1', ['a-comb'], 2), mk('2', ['a-comb'], 4), mk('3', ['d-knn'], 3), mk('4', ['c-bs'], 5)]
    const at = (taskId: string, result: Attempt['result']): Attempt =>
      ({ id: taskId, taskId, date: '2026-12-03', result, minutes: 10, errorType: null, note: '' })
    const lv = diagnosticLevels([at('1', 'solved'), at('2', 'failed'), at('3', 'hint'), at('4', 'solved')], tasks)
    expect(lv.get('a-comb')).toBe(2)
    expect(lv.get('d-knn')).toBe(2)
    expect(lv.get('c-bs')).toBe(4)
  })
})
