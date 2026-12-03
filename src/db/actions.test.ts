import { describe, expect, it } from 'vitest'
import { TrainerDB, ensureSeeded } from './db'
import { addErrorCard, ensureTodayPlan, planFor, recordAttempt, reviewCard } from './actions'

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

describe('план на сегодня', () => {
  it('создаётся один раз, повторения первыми, в выходной — отдых', async () => {
    const db = new TrainerDB('test-plan')
    await ensureSeeded(db)
    await db.tasks.bulkAdd([1, 2, 3].map((i) => ({ id: `t${i}`, source: '', year: null, stage: '', grade: null, topicIds: ['d-linreg'], difficulty: 1 as const, url: 'https://x.ru', notes: '' })))
    await db.errorCards.add({ id: 'c', attemptId: 'a', topicId: null, errorType: 'bug', lesson: '', box: 1, nextReviewDate: '2026-12-01' })
    await ensureTodayPlan(db, '2026-12-03') // четверг
    const items = await planFor('2026-12-03', db)
    expect(items[0].type).toBe('review')
    expect(items.filter((i) => i.type === 'task').length).toBeGreaterThan(0)
    await ensureTodayPlan(db, '2026-12-03')
    expect(await db.planItems.where('date').equals('2026-12-03').count()).toBe(items.length)
    await ensureTodayPlan(db, '2026-12-06') // воскресенье
    expect((await db.planItems.where('date').equals('2026-12-06').toArray()).map((i) => i.type)).toEqual(['rest'])
    expect((await db.activity.toArray()).length).toBe(0)
    db.close()
  })
})
