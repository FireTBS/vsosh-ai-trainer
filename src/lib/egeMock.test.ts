import { describe, expect, it } from 'vitest'
import { generated } from '../data/academy/gen'
import { MOCK_MAP, buildMock, scoreMock } from './egeMock'
import { rng } from '../data/academy/gen'

describe('экспресс-пробник ЕГЭ', () => {
  const bank = generated(20)
  it('каждый номер карты покрыт генератором', () => {
    for (const s of ['math', 'inf'] as const) {
      const items = buildMock(bank, s, rng(1))
      expect(items.map((x) => x.n)).toEqual(MOCK_MAP[s].map((x) => x.n))
    }
  })
  it('верные ответы дают максимум, пустые — ноль', () => {
    const items = buildMock(bank, 'math', rng(2))
    const byId = new Map(bank.map((q) => [q.id, q]))
    const answers = Object.fromEntries(items.map((it) => { const a = byId.get(it.qid)!.ans; return [it.qid, Array.isArray(a) ? a[0] : ''] }))
    const m = { subject: 'math' as const, startedAt: 0, minutes: 90, items, answers }
    const r = scoreMock(m, bank)
    expect(r.got).toBe(r.max)
    expect(r.max).toBe(13)
    expect(scoreMock({ ...m, answers: {} }, bank).got).toBe(0)
  })
})
