import { describe, expect, it } from 'vitest'
import { seedTopics } from './topics'
import { starterTasks } from './starterTasks'

describe('стартовый набор задач', () => {
  it('все темы существуют, id уникальны, ссылки https', () => {
    const topicIds = new Set(seedTopics().map((t) => t.id))
    const tasks = starterTasks()
    expect(tasks).toHaveLength(31)
    expect(new Set(tasks.map((t) => t.id)).size).toBe(31)
    for (const t of tasks) {
      expect(t.url.startsWith('https://')).toBe(true)
      for (const id of t.topicIds) expect(topicIds.has(id), id).toBe(true)
    }
  })
})
