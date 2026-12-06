import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../db/db'
import Card from './Card'
import { EGE } from '../data/ege'
import { egeToday } from '../lib/ege'
import { todayISO } from '../lib/dates'
import { openSprint, useSprintAvailable } from '../lib/sprint'

/** «Сегодня»: по одному слабому номеру ЕГЭ на каждый предмет. */
export default function EgeTodayCard() {
  const sprint = useSprintAvailable()
  const data = useLiveQuery(async () => ({ mocks: await db.egeMocks.toArray(), practice: await db.egePractice.toArray() }))
  if (!data) return null
  const items = egeToday(data.mocks, data.practice, todayISO())
  const total = items.reduce((a, i) => a + (i.task ? i.minutes : 0), 0)
  return (
    <Card title={`3. ЕГЭ сегодня${total ? ` · ${total} мин` : ''}`}>
      <ul className="space-y-2">
        {items.map((i) => (
          <li key={i.subject}>
            <Link to={i.task ? `/ege/${i.subject}?task=${i.task}` : `/ege/${i.subject}`}
              className="block rounded-xl p-3 ring-1 ring-slate-200 dark:ring-slate-800">
              <span className="block text-sm text-slate-500">{EGE[i.subject].short}{i.minutes ? ` · ${i.minutes} мин` : ''}</span>
              <span className="block font-semibold text-blue-700 dark:text-blue-400">{i.title}</span>
              <span className="block text-sm text-slate-600 dark:text-slate-400">{i.reason}</span>
            </Link>
          </li>
        ))}
      </ul>
      {sprint && <button type="button" onClick={openSprint} className="mt-3 w-full rounded-xl bg-orange-600 px-4 py-3 font-semibold text-white">⚡ Решать в ЕГЭ Спринте</button>}
    </Card>
  )
}
