import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId } from '../db/db'
import { todayISO } from '../lib/dates'
import { TRACK_NAMES, dayProgress, entryMinutes, fmtMin, goalStreak, goalsOf, lastDays, minutesOn } from '../lib/timeLog'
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

/** Главный экран: цель дня цели дня по олимпиадам и ЕГЭ, таймер, неделя, серия. */
export default function TimeCard() {
  const today = todayISO()
  const days = lastDays(today, 7)
  const data = useLiveQuery(async () => ({
    settings: await db.settings.get('settings'),
    entries: await db.timeLog.where('date').aboveOrEqual(days[0]).toArray(),
    streakEntries: await db.timeLog.toArray(),
  }))
  const running = data?.entries.find((e) => e.endedAt === null)
  const now = useNow(!!running)
  if (!data) return null
  const goals = goalsOf(data.settings)
  const week = dayProgress(data.entries, days, goals, now)
  const streak = goalStreak(data.streakEntries, today, goals, now)

  return (
    <section aria-label="Время сегодня" className="mb-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">Время сегодня</h2>
        <span className="text-sm text-slate-500">{streak > 0 ? `🔥 ${streak} дн. подряд` : 'серия: 0'}</span>
      </div>
      {(['olymp', 'ege'] as TimeTrack[]).map((t) => {
        const done = minutesOn(data.entries, today, t, now)
        const goal = goals[t]
        const pct = Math.min(100, Math.round((done / goal) * 100))
        const isRun = running?.track === t
        return (
          <div key={t} className="mb-4">
            <div className="mb-1 flex justify-between text-sm">
              <span className="font-semibold">{TRACK_NAMES[t]}</span>
              <span className={done >= goal ? 'font-semibold text-green-700 dark:text-green-400' : ''}>{fmtMin(done)} из {fmtMin(goal)}{done >= goal ? ' ✓' : ''}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div className={`h-full rounded-full ${done >= goal ? 'bg-green-600' : 'bg-blue-700'}`} style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => (isRun ? stopTimer() : startTimer(t))}
                className={`flex-1 rounded-xl px-3 py-2 font-semibold text-white ${isRun ? 'bg-red-700' : 'bg-blue-700'}`}>
                {isRun ? `■ Стоп · ${fmtMin(entryMinutes(running!, now))}` : '▶ Старт'}
              </button>
              <button type="button" aria-label={`Добавить 15 минут: ${TRACK_NAMES[t]}`} onClick={() => addManual(t, 15)} className="rounded-xl bg-slate-200 px-3 py-2 text-sm font-semibold dark:bg-slate-800">+15</button>
              <button type="button" aria-label={`Добавить 30 минут: ${TRACK_NAMES[t]}`} onClick={() => addManual(t, 30)} className="rounded-xl bg-slate-200 px-3 py-2 text-sm font-semibold dark:bg-slate-800">+30</button>
            </div>
          </div>
        )
      })}
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {week.map((d) => (
          <div key={d.date}>
            <div className={`mx-auto mb-1 h-7 w-7 rounded-full leading-7 font-semibold ${d.done ? 'bg-green-600 text-white' : d.olymp + d.ege > 0 ? 'bg-amber-400 text-amber-950' : 'bg-slate-200 text-slate-500 dark:bg-slate-800'}`}>
              {d.done ? '✓' : Math.round((d.olymp + d.ege) / 60) || ''}
            </div>
            <span className={d.date === today ? 'font-semibold' : 'text-slate-500'}>{WD[new Date(d.date + 'T00:00:00').getDay()]}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">Таймер идёт, даже если закрыть приложение. Туры из раздела ВсОШ засчитываются сами.</p>
    </section>
  )
}
