import { describe, expect, it } from 'vitest'
import { subtractPlan } from './timeLog'
import type { TimeEntry } from '../db/types'

const e = (id: string, minutes: number, endedAt: string | null, track: 'olymp' | 'ege' = 'olymp', date = '2026-12-07'): TimeEntry =>
  ({ id, track, date, startedAt: '2026-12-07T08:00:00Z', endedAt, minutes, label: '' })

describe('subtractPlan', () => {
  it('списывает с последних записей и не уходит в минус', () => {
    const es = [e('a', 40, '2026-12-07T09:00:00Z'), e('b', 10, '2026-12-07T10:00:00Z'), e('c', 30, null), e('d', 50, '2026-12-07T11:00:00Z', 'ege')]
    expect(subtractPlan(es, '2026-12-07', 'olymp', 15)).toEqual([{ id: 'b', minutes: 0 }, { id: 'a', minutes: 35 }])
    expect(subtractPlan(es, '2026-12-07', 'olymp', 500)).toEqual([{ id: 'b', minutes: 0 }, { id: 'a', minutes: 0 }])
    expect(subtractPlan(es, '2026-12-06', 'olymp', 15)).toEqual([])
  })
})
