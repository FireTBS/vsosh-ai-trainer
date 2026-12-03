import { db, newId, type TrainerDB } from './db'
import type { Attempt, AttemptResult, ErrorCard, ErrorType, PlanItem } from './types'
import { dailyPlan, daysToNextStage, scheduleWeeks, weekStart } from '../lib/planner'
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
  await database.transaction('rw', [database.attempts, database.tasks, database.topics, database.activity], async () => {
    await markActivity('practiced', database, attempt.date)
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
  await markActivity('practiced', database, today)
}

/** Отмечает заход или занятие в этот день. */
export async function markActivity(kind: 'visited' | 'practiced', database: TrainerDB = db, date: string = todayISO()) {
  const cur = (await database.activity.get(date)) ?? { date, visited: false, practiced: false }
  if (cur[kind]) return
  await database.activity.put({ ...cur, [kind]: true })
}

/** Расписание недели и день с учётом прошедших туров. */
export async function loadSchedule(database: TrainerDB, monday: string, weeks = 1) {
  const profile = (await database.profile.get('me'))!
  const mocks = await database.sessions.where('type').equals('mock').toArray()
  const dates = mocks.map((s) => s.startedAt?.slice(0, 10)).filter((d): d is string => !!d && d < monday).sort()
  return { profile, weeks: scheduleWeeks(profile, monday, weeks, { lastMockDate: dates.at(-1) ?? null, mockMinutes: 180 }) }
}

/** Создаёт план на сегодня, если его ещё нет. force — пересобрать невыполненные пункты. */
export async function ensureTodayPlan(database: TrainerDB = db, today: string = todayISO(), force = false): Promise<void> {
  const existing = await database.planItems.where('date').equals(today).toArray()
  if (existing.length > 0 && !force) return
  const { profile, weeks } = await loadSchedule(database, weekStart(today))
  const day = weeks[0].find((d) => d.date === today)!
  // тур на этой неделе уже был → не ставим второй, просто учебный день
  const mocksThisWeek = (await database.sessions.where('type').equals('mock').toArray()).filter((s) => (s.startedAt ?? '') >= weekStart(today) && (s.startedAt ?? '').slice(0, 10) < today)
  if (day.kind === 'mock' && mocksThisWeek.length > 0) day.kind = 'study'
  const [topics, tasks, attempts, cards] = await Promise.all([
    database.topics.toArray(), database.tasks.toArray(), database.attempts.toArray(), database.errorCards.toArray(),
  ])
  const keep = existing.filter((i) => i.status !== 'planned')
  const kept = new Set(keep.map((i) => i.refId))
  const items = dailyPlan({ day, topics, tasks, attempts, cards, daysToStage: daysToNextStage(profile, today) })
    .filter((i) => !('refId' in i) || !kept.has(i.refId))
    .map((i, n): PlanItem => ({
      id: newId(),
      order: keep.length + n,
      date: today,
      type: i.type === 'topic' ? 'task' : i.type,
      refId: 'refId' in i ? i.refId : null,
      plannedMinutes: i.minutes,
      status: 'planned',
      ...('topicId' in i ? { topicId: i.topicId } : {}),
    }))
  await database.transaction('rw', database.planItems, async () => {
    await database.planItems.bulkDelete(existing.filter((i) => i.status === 'planned').map((i) => i.id))
    await database.planItems.bulkAdd(items)
  })
}

/** Пункты плана на дату в правильном порядке. */
export async function planFor(date: string, database: TrainerDB = db): Promise<PlanItem[]> {
  const items = await database.planItems.where('date').equals(date).toArray()
  return items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}
