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
    <Link to="/vsosh" className="mb-4 block rounded-2xl bg-amber-100 p-4 text-amber-950 dark:bg-amber-900/60 dark:text-amber-50">
      <span className="block text-sm opacity-80">Спринт к ВсОШ · сегодня</span>
      <span className="block text-lg font-semibold">{day.title}</span>
      <span className="block text-sm">{day.text} →</span>
    </Link>
  )
}
