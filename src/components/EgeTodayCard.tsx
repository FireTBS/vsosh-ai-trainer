import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../db/db'
import Card from './Card'
import { EGE } from '../data/ege'
import { egeToday } from '../lib/ege'
import { todayISO } from '../lib/dates'
import { useBankAvailable } from '../lib/egeBank'

/** «Сегодня»: по одному слабому номеру ЕГЭ на каждый предмет. */
export default function EgeTodayCard() {
  const bank = useBankAvailable('math')
  const data = useLiveQuery(async () => ({ mocks: await db.egeMocks.toArray(), practice: await db.egePractice.toArray() }))
  if (!data) return null
  const items = egeToday(data.mocks, data.practice, todayISO())
  const total = items.reduce((a, i) => a + (i.task ? i.minutes : 0), 0)
  return (
    <Card title={`🎯 ЕГЭ сегодня${total ? ` · ${total} мин` : ''}`}>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {items.map((i) => (
          <li key={i.subject}>
            <Link to={i.task ? (bank ? `/ege/${i.subject}/drill?n=${i.task}` : `/ege/${i.subject}?task=${i.task}`) : `/ege/${i.subject}`}
              className="flex items-center gap-3 py-2.5">
              <span className="w-[5.5rem] shrink-0 truncate text-xs font-bold text-slate-500">{EGE[i.subject].short}{i.minutes ? <span className="block font-normal">{i.minutes} мин</span> : null}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-blue-700 dark:text-blue-400">{i.title}</span>
                <span className="block truncate text-xs text-slate-500">{i.reason}</span>
              </span>
              <span className="shrink-0 text-slate-400">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
