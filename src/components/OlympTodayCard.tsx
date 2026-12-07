import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../db/db'
import { nextStage, todayISO } from '../lib/dates'
import { sprintPlan } from '../lib/olymp'

/** На главном: пункт спринта на сегодня, если до этапа 14 дней или меньше. */
export default function OlympTodayCard() {
  const data = useLiveQuery(async () => ({ profile: await db.profile.get('me'), topics: await db.topics.toArray() }))
  if (!data?.profile) return null
  const today = todayISO()
  const s = nextStage(data.profile, today)
  if (s.kind !== 'upcoming' || !s.date.start) return null
  const day = sprintPlan(s.stage, s.date.start, today, data.topics).find((d) => d.date === today)
  if (!day) return null
  return (
    <Link to="/vsosh" className="mb-3 block rounded-2xl bg-white p-3.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <span className="block text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">Спринт к ВсОШ · сегодня</span>
      <span className="mt-0.5 block font-bold">{day.title}</span>
      <span className="mt-0.5 block text-[0.8125rem] text-slate-500 dark:text-slate-400">{day.text} →</span>
    </Link>
  )
}
