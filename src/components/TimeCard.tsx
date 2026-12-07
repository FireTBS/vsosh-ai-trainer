import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import Icon from './Icon'
import { db, newId } from '../db/db'
import { todayISO } from '../lib/dates'
import { TRACK_NAMES, dayProgress, entryMinutes, fmtMin, goalStreak, goalsOf, lastDays, minutesOn, subtractPlan } from '../lib/timeLog'
import { useNow } from '../screens/MockScreen'
import { markActivity } from '../db/actions'
import type { TimeTrack } from '../db/types'

const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

export async function stopTimer() {
  const running = await db.timeLog.filter((e) => e.endedAt === null).toArray()
  for (const e of running) await db.timeLog.update(e.id, { endedAt: new Date().toISOString(), minutes: entryMinutes(e) })
}

export async function startTimer(track: TimeTrack) {
  await stopTimer()
  await db.timeLog.add({ id: newId(), track, date: todayISO(), startedAt: new Date().toISOString(), endedAt: null, minutes: 0, label: '' })
  await markActivity('practiced')
}

async function addManual(track: TimeTrack, minutes: number) {
  const now = new Date().toISOString()
  await db.timeLog.add({ id: newId(), track, date: todayISO(), startedAt: now, endedAt: now, minutes, label: 'вручную' })
  await markActivity('practiced')
}

async function subtractManual(track: TimeTrack, minutes: number) {
  const today = await db.timeLog.where('date').equals(todayISO()).toArray()
  const plan = subtractPlan(today, todayISO(), track, minutes)
  let left = minutes
  for (const p of plan) {
    left -= today.find((e) => e.id === p.id)!.minutes - p.minutes
    if (p.minutes === 0) await db.timeLog.delete(p.id)
    else await db.timeLog.update(p.id, { minutes: p.minutes })
  }
  // остаток снимаем с идущего таймера: сдвигаем его старт вперёд, но не дальше текущего момента
  const run = today.find((e) => e.track === track && e.endedAt === null)
  if (left > 0 && run) await db.timeLog.update(run.id, { startedAt: new Date(Math.min(Date.now(), Date.parse(run.startedAt) + left * 60_000)).toISOString() })
}

const STEPS = [-30, -15, -5, 5, 15, 30]

/** Главный экран: цель дня цели дня по олимпиадам и ЕГЭ, таймер, неделя, серия. */
export default function TimeCard() {
  const today = todayISO()
  const days = lastDays(today, 7)
  const data = useLiveQuery(async () => ({
    settings: await db.settings.get('settings'),
    entries: await db.timeLog.where('date').aboveOrEqual(days[0]).toArray(),
    streakEntries: await db.timeLog.toArray(),
  }))
  const [edit, setEdit] = useState<TimeTrack | null>(null)
  const running = data?.entries.find((e) => e.endedAt === null)
  const now = useNow(!!running)
  if (!data) return null
  const goals = goalsOf(data.settings)
  const week = dayProgress(data.entries, days, goals, now)
  const streak = goalStreak(data.streakEntries, today, goals, now)

  return (
    <section aria-label="Время сегодня" className="mb-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-[1rem] font-bold">Время сегодня</h2>
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${streak > 0 ? 'bg-lime-100 text-lime-800 dark:bg-lime-950 dark:text-lime-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>{streak > 0 ? `🔥 ${streak} дн. подряд` : 'серия 0'}</span>
      </div>
      {(['olymp', 'ege'] as TimeTrack[]).map((t) => {
        const done = minutesOn(data.entries, today, t, now)
        const goal = goals[t]
        const pct = Math.min(100, Math.round((done / goal) * 100))
        const isRun = running?.track === t
        return (
          <div key={t}>
          <div className="mb-2.5 flex items-center gap-3">
            <button type="button" aria-label={isRun ? `Стоп: ${TRACK_NAMES[t]}` : `Старт: ${TRACK_NAMES[t]}`} onClick={() => (isRun ? stopTimer() : startTimer(t))}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors ${isRun ? 'bg-rose-500' : 'bg-blue-700'}`}>
              <Icon name={isRun ? 'stop' : 'play'} size={18} />
            </button>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <span className="font-semibold">{TRACK_NAMES[t]}{isRun && <span className="ml-1.5 text-xs font-bold text-rose-500">● {fmtMin(entryMinutes(running!, now))}</span>}</span>
                <span className={`tabular-nums ${done >= goal ? 'font-bold text-lime-700 dark:text-neon' : 'text-slate-500'}`}>{fmtMin(done)} / {fmtMin(goal)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className={`h-full rounded-full transition-all ${done >= goal ? 'bg-lime-500 dark:bg-neon' : 'bg-blue-600'}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
            <button type="button" aria-label={`Поправить время: ${TRACK_NAMES[t]}`} aria-expanded={edit === t} onClick={() => setEdit(edit === t ? null : t)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold ring-1 ${edit === t ? 'bg-blue-700 text-white ring-blue-700' : 'text-slate-500 ring-slate-200 dark:ring-slate-700'}`}>±</button>
          </div>
          {edit === t && (
            <div className="-mt-1 mb-2.5 ml-[3.25rem] flex flex-wrap gap-1.5">
              {STEPS.map((m) => (
                <button key={m} type="button" disabled={m < 0 && done === 0}
                  aria-label={m < 0 ? `Убрать ${-m} минут: ${TRACK_NAMES[t]}` : `Добавить ${m} минут: ${TRACK_NAMES[t]}`}
                  onClick={() => (m < 0 ? subtractManual(t, -m) : addManual(t, m))}
                  className={`min-w-11 rounded-lg px-2 py-1.5 text-xs font-bold disabled:opacity-30 ${m < 0 ? 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300' : 'bg-lime-50 text-lime-800 dark:bg-lime-950 dark:text-lime-300'}`}>
                  {m < 0 ? `−${-m}` : `+${m}`}
                </button>
              ))}
            </div>
          )}
          </div>
        )
      })}
      <div className="mt-1 grid grid-cols-7 gap-1 text-center text-[11px]">
        {week.map((d) => (
          <div key={d.date}>
            <div className={`mx-auto mb-0.5 h-6 w-6 rounded-md text-[11px] font-bold leading-6 ${d.done ? 'bg-lime-400 text-lime-950 dark:bg-neon' : d.olymp + d.ege > 0 ? 'bg-blue-200 text-blue-900 dark:bg-blue-900 dark:text-blue-100' : 'bg-slate-100 text-slate-400 dark:bg-slate-800'}`}>
              {d.done ? '✓' : Math.round((d.olymp + d.ege) / 60) || ''}
            </div>
            <span className={d.date === today ? 'font-bold' : 'text-slate-400'}>{WD[new Date(d.date + 'T00:00:00').getDay()]}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
