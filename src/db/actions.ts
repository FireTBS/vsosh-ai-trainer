import { db, newId, type TrainerDB } from './db'
import type { Attempt, AttemptResult, ErrorCard, ErrorType } from './types'
import { newCardSchedule, review } from '../lib/leitner'
import { levelAfterAttempt } from '../lib/topics'
import { todayISO } from '../lib/dates'

/** Записывает попытку и автоматически меняет уровень тем задачи (F2). */
export async function recordAttempt(
  input: { taskId: string; result: AttemptResult; minutes: number; note?: string; date?: string; applyLevel?: boolean },
  database: TrainerDB = db,
): Promise<Attempt> {
  const attempt: Attempt = {
    id: newId(),
    taskId: input.taskId,
    date: input.date ?? todayISO(),
    result: input.result,
    minutes: input.minutes,
    errorType: null,
    note: input.note ?? '',
  }
  await database.transaction('rw', database.attempts, database.tasks, database.topics, async () => {
    const task = await database.tasks.get(input.taskId)
    if (!task) throw new Error('Задача не найдена')
    await database.attempts.add(attempt)
    if (input.applyLevel === false) return
    for (const topicId of task.topicIds) {
      const topic = await database.topics.get(topicId)
      if (!topic) continue
      const level = levelAfterAttempt(topic.level, task.difficulty, input.result)
      if (level !== topic.level) await database.topics.update(topicId, { level })
    }
  })
  return attempt
}

/** Записывает ошибку в дневник (F7) и помечает тип ошибки у попытки. */
export async function addErrorCard(
  input: { attemptId: string; topicId: string | null; errorType: ErrorType; lesson: string; today?: string },
  database: TrainerDB = db,
): Promise<ErrorCard> {
  const card: ErrorCard = {
    id: newId(),
    attemptId: input.attemptId,
    topicId: input.topicId,
    errorType: input.errorType,
    lesson: input.lesson,
    ...newCardSchedule(input.today ?? todayISO()),
  }
  await database.transaction('rw', database.errorCards, database.attempts, async () => {
    await database.errorCards.add(card)
    await database.attempts.update(input.attemptId, { errorType: input.errorType })
  })
  return card
}

/** Повторение карточки: правильно — ящик выше, неправильно — в первый. */
export async function reviewCard(id: string, correct: boolean, database: TrainerDB = db, today: string = todayISO()) {
  const card = await database.errorCards.get(id)
  if (!card) return
  await database.errorCards.put(review(card, correct, today))
}
