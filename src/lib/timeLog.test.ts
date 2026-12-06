import { describe, expect, it } from 'vitest'
import { dayProgress, entryMinutes, fmtMin, goalStreak, lastDays, minutesOn } from './timeLog'
import type { TimeEntry } from '../db/types'

const e = (date: string, track: TimeEntry['track'], minutes: number): TimeEntry => ({ id: date + track + minutes, track, date, startedAt: date + 'T10:00:00Z', endedAt: date + 'T12:00:00Z', minutes, label: '' })
const goals = { olymp: 180, ege: 120 }

describe('учёт времени', () => {
  it('идущий таймер считается до текущего момента', () => {
    const run: TimeEntry = { ...e('2026-12-07', 'olymp', 0), endedAt: null, startedAt: '2026-12-07T10:00:00Z' }
    expect(entryMinutes(run, Date.parse('2026-12-07T10:45:30Z'))).toBe(45)
  })

  it('минуты за день и цели', () => {
    const log = [e('2026-12-07', 'olymp', 100), e('2026-12-07', 'olymp', 80), e('2026-12-07', 'ege', 60)]
    expect(minutesOn(log, '2026-12-07', 'olymp')).toBe(180)
    expect(dayProgress(log, ['2026-12-07'], goals)[0]).toMatchObject({ olymp: 180, ege: 60, done: false })
  })

  it('серия дней с выполненными целями', () => {
    const log = ['2026-12-05', '2026-12-06'].flatMap((d) => [e(d, 'olymp', 180), e(d, 'ege', 120)])
    expect(goalStreak(log, '2026-12-07', goals)).toBe(2)
    expect(goalStreak([...log, e('2026-12-07', 'olymp', 180), e('2026-12-07', 'ege', 120)], '2026-12-07', goals)).toBe(3)
    expect(lastDays('2026-12-07', 3)).toEqual(['2026-12-05', '2026-12-06', '2026-12-07'])
    expect(fmtMin(150)).toBe('2 ч 30 мин')
  })
})
