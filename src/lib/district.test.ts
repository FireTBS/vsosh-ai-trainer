import { describe, expect, it } from 'vitest'
import { buildDistrict, itemPoints, scoreDistrict } from './district'
import { csvCorrect, makeCsvTask, parseNumbers } from './csvTask'
import { CODE_TASKS } from '../data/academy/codeTasks'
import { generated } from '../data/academy/gen'
import type { Question } from './academy'

const bank = generated(60) as Question[]
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647) })()

describe('тур как район', () => {
  it('9 задач A–I нужных типов, без повторов, без КЕГЭ и задач прошлых туров', () => {
    const t = buildDistrict(bank, CODE_TASKS, new Set(), 240, rnd)
    expect(t.items.map((i) => i.letter).join('')).toBe('ABCDEFGHI')
    expect(t.items.map((i) => i.kind)).toEqual(['code', 'answer', 'answer', 'answer', 'code', 'code', 'code', 'code', 'csv'])
    const refs = t.items.map((i) => i.ref)
    expect(new Set(refs).size).toBe(9)
    for (const it of t.items.filter((i) => i.kind === 'code')) {
      const c = CODE_TASKS.find((x) => x.id === it.ref)!
      expect(c.topic).not.toBe('ege-inf')
      expect(it.ref).not.toMatch(/^(spb25|msk25)-/)
    }
    expect(CODE_TASKS.find((x) => x.id === t.items[7].ref)!.level).toBe(3)
  })
  it('баллы: код по доле тестов, ответ 100/0, CSV по 50 за число', () => {
    const t = buildDistrict(bank, CODE_TASKS, new Set(), 240, rnd)
    const byId = new Map(bank.map((q) => [q.id, q]))
    const b = byId.get(t.items[1].ref)!
    const csv = makeCsvTask(Number(t.items[8].ref))
    const s = { ...t, code: { [t.items[0].ref]: { passed: 3, total: 4 } }, answers: { B: (b.ans as string[])[0], C: 'abc', I: `${csv.answer[0]} 0.123456789` } }
    expect(itemPoints(t.items[0], s, byId)).toBe(75)
    expect(itemPoints(t.items[1], s, byId)).toBe(100)
    expect(itemPoints(t.items[2], s, byId)).toBe(0)
    expect(itemPoints(t.items[8], s, byId)).toBe(csv.answer[1] === 0.123457 ? 100 : 50)
    expect(scoreDistrict(s, bank).max).toBe(900)
  })
  it('CSV: файлы с заголовком, ответ проверяется с точностью и запятой', () => {
    for (const seed of [1, 2, 3, 4, 11, 12]) {
      const c = makeCsvTask(seed)
      expect(c.files).toHaveLength(2)
      for (const f of c.files) expect(f.text.split('\n')[0]).toContain(';')
      expect(c.answer).toHaveLength(2)
      expect(csvCorrect(c, c.answer.map((x) => String(x).replace('.', ',')).join(' '))).toBe(2)
    }
    expect(parseNumbers(' 1,5  -2 ')).toEqual([1.5, -2])
  })
})
