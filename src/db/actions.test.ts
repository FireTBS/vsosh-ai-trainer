import { describe, expect, it } from 'vitest'
import { TrainerDB, ensureSeeded } from './db'
import { recordAttempt } from './actions'

describe('recordAttempt', () => {
  it('сохраняет попытку и поднимает уровень темы', async () => {
    const db = new TrainerDB('test-attempt')
    await ensureSeeded(db)
    await db.tasks.add({ id: 'x', source: 'T', year: null, stage: '', grade: null, topicIds: ['d-knn'], difficulty: 1, url: 'https://x.ru', notes: '' })
    await recordAttempt({ taskId: 'x', result: 'solved', minutes: 10 }, db)
    expect(await db.attempts.count()).toBe(1)
    expect((await db.topics.get('d-knn'))?.level).toBe(1)
    db.close()
  })
})
