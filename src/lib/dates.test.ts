import { describe, expect, it } from 'vitest'
import { defaultProfile as baseProfile } from '../db/defaults'
// логика проверяется без районного этапа: его дату (9.12.2026) проверяет отдельный тест
const defaultProfile = () => { const p = baseProfile(); p.stageDates.municipal = { start: null, end: null, note: '' }; return p }
import { daysBetween, formatStageDate, nextStage, pluralDays } from './dates'

describe('daysBetween', () => {
  it('считает календарные дни, в том числе через Новый год', () => {
    expect(daysBetween('2026-12-02', '2027-01-23')).toBe(52)
    expect(daysBetween('2027-01-23', '2027-01-23')).toBe(0)
  })
})

describe('nextStage', () => {
  it('по умолчанию ведёт отсчёт до регионального этапа', () => {
    const s = nextStage(defaultProfile(), '2026-12-02')
    expect(s).toMatchObject({ kind: 'upcoming', stage: 'regional', days: 52 })
  })

  it('показывает муниципальный, если его дата введена и ещё не прошла', () => {
    const p = defaultProfile()
    p.stageDates.municipal = { start: '2026-12-10', end: null, note: '' }
    expect(nextStage(p, '2026-12-02')).toMatchObject({ stage: 'municipal', days: 8 })
  })

  it('во время этапа сообщает, что он идёт', () => {
    expect(nextStage(defaultProfile(), '2027-01-24')).toMatchObject({ kind: 'ongoing', stage: 'regional' })
  })

  it('после регионального переходит к финалу (23.04.2027 по умолчанию)', () => {
    expect(nextStage(defaultProfile(), '2027-01-26')).toMatchObject({ stage: 'final' })
  })

  it('финал без даты показывается как неизвестный', () => {
    const p = defaultProfile()
    p.stageDates.final = { start: null, end: null, note: '' }
    expect(nextStage(p, '2027-01-26')).toMatchObject({ kind: 'unknown', stage: 'final' })
  })

  it('после финала этапов не остаётся', () => {
    const p = defaultProfile()
    p.stageDates.final = { start: '2027-03-23', end: '2027-03-27', note: '' }
    expect(nextStage(p, '2027-04-01')).toEqual({ kind: 'none' })
  })
})

describe('форматирование', () => {
  it('склоняет дни', () => {
    expect([1, 2, 5, 11, 21, 22, 52].map(pluralDays)).toEqual([
      '1 день', '2 дня', '5 дней', '11 дней', '21 день', '22 дня', '52 дня',
    ])
  })
  it('пишет диапазон дат', () => {
    expect(formatStageDate({ start: '2027-01-23', end: '2027-01-25', note: '' })).toBe('23–25 января 2027')
    expect(formatStageDate({ start: null, end: null, note: 'Март 2027' })).toBe('Март 2027')
  })
})

describe('районный этап 2026', () => {
  it('по умолчанию ближайший этап — районный 9 декабря', () => {
    expect(nextStage(baseProfile(), '2026-12-05')).toMatchObject({ kind: 'upcoming', stage: 'municipal', days: 4 })
  })
})
