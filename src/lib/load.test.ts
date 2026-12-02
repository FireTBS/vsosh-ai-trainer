import { describe, expect, it } from 'vitest'
import { defaultProfile } from '../db/defaults'
import { effectiveOlympiadHours, externalLoadHours } from './load'

describe('учёт нагрузки ЕГЭ', () => {
  it('без занятого времени даёт все олимпиадные часы', () => {
    expect(effectiveOlympiadHours(defaultProfile())).toBe(8)
  })

  it('при превышении лимита сокращает олимпиадные часы', () => {
    const p = defaultProfile()
    p.loadLimitHours = 15
    p.busySlots = [
      { id: '1', weekday: 1, from: '16:00', to: '20:00', label: 'Репетитор', countsAsLoad: true },
      { id: '2', weekday: 3, from: '16:00', to: '20:00', label: 'Репетитор', countsAsLoad: true },
      { id: '3', weekday: 0, from: '08:30', to: '15:00', label: 'Школа', countsAsLoad: false },
    ]
    expect(externalLoadHours(p)).toBe(8)
    expect(effectiveOlympiadHours(p)).toBe(7)
  })
})
