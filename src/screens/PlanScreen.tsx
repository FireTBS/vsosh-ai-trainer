import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../db/db'
import { loadSchedule } from '../db/actions'
import Card from '../components/Card'
import { STAGE_NAMES, daysBetween, formatStageDate, pluralDays, todayISO } from '../lib/dates'
import { effectiveOlympiadHours } from '../lib/load'
import { weekStart, type DaySchedule } from '../lib/planner'
import type { StageKey } from '../db/types'

const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const KIND: Record<DaySchedule['kind'], { label: string; cls: string }> = {
  study: { label: 'занятия', cls: 'bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-100' },
  mock: { label: 'тур', cls: 'bg-violet-100 text-violet-900 dark:bg-violet-900/60 dark:text-violet-50' },
  rest: { label: 'отдых', cls: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100' },
  stage: { label: 'ЭТАП', cls: 'bg-red-100 text-red-900 dark:bg-red-900/60 dark:text-red-50' },
}
const fmtH = (m: number) => (m % 60 === 0 ? `${m / 60} ч` : `${Math.floor(m / 60)} ч ${m % 60} мин`)
const dm = (iso: string) => `${Number(iso.slice(8))}.${iso.slice(5, 7)}`

function Week({ days, today }: { days: DaySchedule[]; today: string }) {
  const total = days.reduce((s, d) => s + d.minutes, 0)
  return (
    <>
      <ul className="space-y-1">
        {days.map((d) => (
          <li key={d.date} className={`flex items-center justify-between rounded-lg px-3 py-2 ${KIND[d.kind].cls} ${d.date === today ? 'ring-2 ring-blue-600' : ''}`}>
            <span>{WD[d.weekday]} {dm(d.date)}</span>
            <span className="text-sm">
              {d.kind === 'stage' ? STAGE_NAMES[d.stage!] : KIND[d.kind].label}
              {d.minutes > 0 && ` · ${fmtH(d.minutes)}`}
              {d.tapered && ' · лёгкий день'}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Всего за неделю: {fmtH(total)}</p>
    </>
  )
}

export default function PlanScreen() {
  const today = todayISO()
  const [mode, setMode] = useState<'week' | 'month'>('week')
  const data = useLiveQuery(async () => {
    const s = await loadSchedule(db, weekStart(today), 6)
    // live-зависимость от сессий и профиля
    await db.sessions.count()
    return s
  }, [today])
  if (!data) return null
  const { profile, weeks } = data
  const budget = Math.round(effectiveOlympiadHours(profile) * 60)

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">План</h1>

      <Card title="Вехи">
        <ul className="space-y-1">
          {(['municipal', 'regional', 'final'] as StageKey[]).map((k) => {
            const s = profile.stageDates[k]
            const left = s.start ? daysBetween(today, s.start) : null
            return (
              <li key={k} className="flex justify-between gap-2">
                <span>{STAGE_NAMES[k]}</span>
                <span className="text-right text-sm text-slate-600 dark:text-slate-400">
                  {formatStageDate(s)}{left !== null && left >= 0 && ` · через ${pluralDays(left)}`}{left !== null && left < 0 && ' · прошёл'}
                </span>
              </li>
            )
          })}
        </ul>
      </Card>

      <div className="mb-3 grid grid-cols-2 gap-1" role="tablist">
        {(['week', 'month'] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
            className={`rounded-lg py-2 font-semibold ${mode === m ? 'bg-blue-700 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}>
            {m === 'week' ? 'Неделя' : '6 недель'}
          </button>
        ))}
      </div>

      {mode === 'week' ? (
        <>
          <Card title="Эта неделя"><Week days={weeks[0]} today={today} /></Card>
          <Card title="Следующая неделя"><Week days={weeks[1]} today={today} /></Card>
        </>
      ) : (
        <Card title="Ближайшие 6 недель">
          <div className="grid grid-cols-7 gap-1 text-center text-xs" aria-label="Календарь">
            {WD.map((w) => <div key={w} className="font-semibold">{w}</div>)}
            {weeks.flat().map((d) => (
              <div key={d.date} title={`${d.date}: ${KIND[d.kind].label}${d.minutes ? ', ' + fmtH(d.minutes) : ''}`}
                className={`rounded p-1 ${KIND[d.kind].cls} ${d.date === today ? 'ring-2 ring-blue-600' : ''}`}>
                <div>{Number(d.date.slice(8))}</div>
                <div className="truncate">{d.kind === 'stage' ? 'этап' : d.kind === 'mock' ? 'тур' : d.minutes ? `${Math.round(d.minutes / 6) / 10}ч` : '—'}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
        Бюджет: {fmtH(budget)} в неделю (часы из профиля с учётом лимита общей нагрузки). Тур раз в две недели, за 7 дней до этапа нагрузка вдвое меньше.
        Пропустил день — план просто перестроится, догонять не нужно.
      </p>
    </>
  )
}
