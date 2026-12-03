import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { db } from '../db/db'
import { ensureTodayPlan, planFor, recordAttempt } from '../db/actions'
import type { AttemptResult, PlanItem } from '../db/types'
import Card from './Card'
import { taskTitle } from './TaskPicker'
import { todayISO } from '../lib/dates'

const small = 'rounded-lg px-2 py-1 text-sm'

export default function TodayPlan() {
  const today = todayISO()
  const navigate = useNavigate()
  useEffect(() => { ensureTodayPlan(db, today) }, [today])
  const data = useLiveQuery(async () => {
    const [items, tasks, topics, attempts, mocks] = await Promise.all([
      planFor(today), db.tasks.toArray(), db.topics.toArray(),
      db.attempts.where('date').equals(today).toArray(), db.sessions.where('type').equals('mock').toArray(),
    ])
    return { items, tasks: new Map(tasks.map((t) => [t.id, t])), topics: new Map(topics.map((t) => [t.id, t])), attempts, mocks }
  }, [today])
  if (!data) return null
  const { items, tasks, topics, attempts, mocks } = data

  const isDone = (i: PlanItem) =>
    i.status === 'done' ||
    (i.type === 'task' && !!i.refId && attempts.some((a) => a.taskId === i.refId)) ||
    (i.type === 'mock' && mocks.some((s) => (s.startedAt ?? '').slice(0, 10) === today))
  const visible = items.filter((i) => i.type !== 'review')
  const total = items.reduce((s, i) => s + i.plannedMinutes, 0)
  const next = visible.find((i) => !isDone(i) && i.status !== 'skipped' && i.type !== 'rest')

  const start = () => {
    if (!next) return
    if (next.type === 'mock') return navigate('/mock')
    const task = next.refId ? tasks.get(next.refId) : undefined
    if (task) window.open(task.url, '_blank', 'noopener')
    else navigate(`/tasks?topic=${next.topicId ?? ''}`)
  }
  const mark = (i: PlanItem, result: AttemptResult) =>
    i.refId && recordAttempt({ taskId: i.refId, result, minutes: i.plannedMinutes, note: 'план дня' })

  if (items.length === 1 && items[0].type === 'rest') {
    return (
      <Card title="2. План на сегодня">
        <p>Сегодня день отдыха. Отдых тоже часть подготовки 🙂</p>
      </Card>
    )
  }

  return (
    <Card title={`2. План на сегодня · ${total} мин`}>
      {visible.length === 0 && <p className="text-slate-600 dark:text-slate-400">Только повторения. Остального времени сегодня нет.</p>}
      <ol className="space-y-2">
        {visible.map((i) => {
          const done = isDone(i)
          const task = i.refId ? tasks.get(i.refId) : undefined
          const topic = i.topicId ? topics.get(i.topicId) : undefined
          return (
            <li key={i.id} className={`rounded-xl border border-slate-200 p-3 dark:border-slate-700 ${done || i.status === 'skipped' ? 'opacity-60' : ''}`}>
              {i.type === 'mock' && (
                <p><Link to="/mock" className="font-semibold text-blue-700 underline dark:text-blue-400">Тренировочный тур</Link> · {i.plannedMinutes} мин {done && '✓'}</p>
              )}
              {i.type === 'task' && task && (
                <>
                  <p>
                    {done && '✓ '}
                    <a href={task.url} target="_blank" rel="noreferrer" className="text-blue-700 underline dark:text-blue-400">{taskTitle(task)}</a>
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{topic?.name} · сложн. {task.difficulty} · ~{i.plannedMinutes} мин</p>
                  {!done && i.status !== 'skipped' && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      <button type="button" className={`${small} bg-emerald-700 text-white`} onClick={() => mark(i, 'solved')}>Решил</button>
                      <button type="button" className={`${small} bg-amber-600 text-white`} onClick={() => mark(i, 'hint')}>С подсказкой</button>
                      <button type="button" className={`${small} bg-slate-600 text-white`} onClick={() => mark(i, 'failed')}>Не решил</button>
                      <button type="button" className={`${small} bg-slate-200 dark:bg-slate-800`} onClick={() => db.planItems.update(i.id, { status: 'skipped' })}>Не сегодня</button>
                    </div>
                  )}
                </>
              )}
              {i.type === 'task' && !task && (
                <p>
                  {topic ? <>Тема «{topic.name}»: в банке нет задач. <Link to={`/tasks?topic=${topic.id}`} className="text-blue-700 underline dark:text-blue-400">Найди 1–2 и добавь</Link> (~{i.plannedMinutes} мин).</> : 'Задача удалена из банка'}
                </p>
              )}
            </li>
          )
        })}
      </ol>
      <button type="button" disabled={!next} onClick={start}
        className="mt-3 w-full rounded-xl bg-blue-700 px-4 py-3 font-semibold text-white disabled:opacity-40">
        {next ? 'Начать' : 'На сегодня всё 🎉'}
      </button>
      <button type="button" className="mt-2 w-full text-sm text-slate-600 underline dark:text-slate-400" onClick={() => ensureTodayPlan(db, today, true)}>
        Пересобрать план (если поменялись задачи или время)
      </button>
    </Card>
  )
}
