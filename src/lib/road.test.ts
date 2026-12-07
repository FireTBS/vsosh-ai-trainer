import { describe, expect, it } from 'vitest'
import { currentPhase, roadToday, weakestTopic } from './road'
import { CODE_TASKS } from '../data/academy/codeTasks'
import { defaultProfile as baseProfile } from '../db/defaults'
import type { QuizAnswer } from '../db/types'

const prof = () => {
  const p = baseProfile()
  p.stageDates.municipal = { start: '2026-12-09', end: null, note: '' }
  p.stageDates.regional = { start: '2027-01-23', end: null, note: '' }
  p.stageDates.final = { start: null, end: null, note: '' }
  return p
}
const input = (today: string, answers: QuizAnswer[] = []) => ({ today, profile: prof(), answers, cards: [], codes: [], log: [], tasks: CODE_TASKS, topicTitle: (s: string) => s, lastDistrict: null, goals: { olymp: 240, ege: 30 } })

describe('дорога к БВИ', () => {
  it('фазы по датам этапов', () => {
    expect(currentPhase(prof(), '2026-12-07')).toMatchObject({ daysLeft: 2, phase: { id: 'district' } })
    expect(currentPhase(prof(), '2026-12-09').phase.id).toBe('district')
    expect(currentPhase(prof(), '2026-12-10')).toMatchObject({ daysLeft: 44, phase: { id: 'regional', goals: { olymp: 240, ege: 90 } } })
    expect(currentPhase(prof(), '2027-02-01')).toMatchObject({ daysLeft: null, phase: { id: 'final' } })
  })
  it('план района: тур, задача прошлых лет, слабая тема, время', () => {
    const ids = roadToday(input('2026-12-07')).map((i) => i.id)
    expect(ids).toEqual(['warmup', 'district', 'past', 'weak', 'time', 'ege'])
    expect(roadToday(input('2026-12-08')).map((i) => i.id)).toContain('light')
    expect(roadToday(input('2026-12-09')).map((i) => i.id)).toEqual(['stage'])
    expect(roadToday(input('2026-12-15')).map((i) => i.id)).toContain('data')
  })
  it('сборы Яндекса: занятие вместо своих задач, в пробный РЭ ничего лишнего', () => {
    const base = roadToday(input('2026-12-20')).map((i) => i.id)
    expect(base).toContain('camp')
    expect(base).not.toContain('code')
    expect(roadToday(input('2026-12-20'))[1].sub).toMatch(/очно/)
    expect(roadToday(input('2027-01-12')).map((i) => i.id)).toEqual(['warmup', 'camp'])
    expect(roadToday(input('2027-01-17')).map((i) => i.id)).toContain('code')
  })
  it('слабая тема: сначала нетронутая или с низким рейтингом', () => {
    const a = (topic: string, correct: boolean, i: number): QuizAnswer => ({ id: i, qid: `q${i}`, topic, date: '2026-12-07', at: `2026-12-07T10:${String(i % 60).padStart(2, '0')}`, ok: correct, level: 1, mode: 'quiz' } as unknown as QuizAnswer)
    const ans = [...Array.from({ length: 8 }, (_, i) => a('algo', true, i)), ...Array.from({ length: 8 }, (_, i) => a('py', false, 100 + i))]
    expect(weakestTopic(['algo', 'py'], ans)).toBe('py')
    expect(weakestTopic(['algo', 'math'], ans)).toBe('math')
  })
})
