import { db, newId, type TrainerDB } from './db'
import type { Attempt, AttemptResult } from './types'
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
