import { describe, expect, it } from 'vitest'
import { TrainerDB, ensureSeeded } from './db'
import { addErrorCard, recordAttempt, reviewCard } from './actions'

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

describe('дневник ошибок', () => {
  it('создаёт карточку, помечает попытку и двигает по ящикам', async () => {
    const db = new TrainerDB('test-errors')
    await ensureSeeded(db)
    await db.tasks.add({ id: 'x', source: 'T', year: null, stage: '', grade: null, topicIds: ['d-knn'], difficulty: 2, url: 'https://x.ru', notes: '' })
    const a = await recordAttempt({ taskId: 'x', result: 'failed', minutes: 30, date: '2026-12-03' }, db)
    const c = await addErrorCard({ attemptId: a.id, topicId: 'd-knn', errorType: 'bug', lesson: 'индексы с нуля', today: '2026-12-03' }, db)
    expect(c).toMatchObject({ box: 1, nextReviewDate: '2026-12-04' })
    expect((await db.attempts.get(a.id))?.errorType).toBe('bug')
    await reviewCard(c.id, true, db, '2026-12-04')
    expect(await db.errorCards.get(c.id)).toMatchObject({ box: 2, nextReviewDate: '2026-12-07' })
    await reviewCard(c.id, false, db, '2026-12-07')
    expect(await db.errorCards.get(c.id)).toMatchObject({ box: 1, nextReviewDate: '2026-12-08' })
    db.close()
  })
})
