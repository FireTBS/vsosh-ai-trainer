import { describe, expect, it } from 'vitest'
import { seedTopics } from '../data/topics'
import { coverage, levelAfterAttempt, topicWeight, weakTopics } from './topics'

describe('стартовая карта тем', () => {
  it('содержит 40–60 тем из четырёх блоков с уникальными id', () => {
    const t = seedTopics()
    expect(t.length).toBeGreaterThanOrEqual(40)
    expect(t.length).toBeLessThanOrEqual(60)
    expect(new Set(t.map((x) => x.id)).size).toBe(t.length)
    expect(new Set(t.map((x) => x.blockId))).toEqual(new Set(['A', 'B', 'C', 'D']))
    for (const x of t) if (x.parentId) expect(t.some((p) => p.id === x.parentId)).toBe(true)
  })
})

describe('покрытие и веса', () => {
  const t = seedTopics()
  it('считает долю тем с уровнем ≥ 2', () => {
    expect(coverage(t)).toBe(0)
    const half = t.map((x, i) => ({ ...x, level: (i % 2 === 0 ? 2 : 1) as 0 | 1 | 2 }))
    expect(coverage(half)).toBeCloseTo(0.5, 1)
  })
  it('вес = приоритет × (4 − уровень) × срочность', () => {
    expect(topicWeight({ ...t[0], priority: 5, level: 1 })).toBe(15)
    expect(topicWeight({ ...t[0], priority: 5, level: 1 }, 5)).toBe(30)
    expect(topicWeight({ ...t[0], priority: 5, level: 3 }, 5)).toBe(5)
  })
  it('слабые темы отсортированы по весу', () => {
    const w = weakTopics(t, 3)
    expect(w.every((x) => x.priority === 5)).toBe(true)
  })
})

describe('автоизменение уровня', () => {
  it('поднимает за решённую задачу сложнее уровня', () => {
    expect(levelAfterAttempt(1, 2, 'solved')).toBe(2)
    expect(levelAfterAttempt(4, 5, 'solved')).toBe(4)
  })
  it('не поднимает за слишком лёгкую задачу и за подсказку', () => {
    expect(levelAfterAttempt(3, 2, 'solved')).toBe(3)
    expect(levelAfterAttempt(1, 3, 'hint')).toBe(1)
  })
  it('опускает за проваленную задачу своего уровня', () => {
    expect(levelAfterAttempt(2, 2, 'failed')).toBe(1)
    expect(levelAfterAttempt(0, 1, 'failed')).toBe(0)
    expect(levelAfterAttempt(1, 4, 'failed')).toBe(1)
  })
})
