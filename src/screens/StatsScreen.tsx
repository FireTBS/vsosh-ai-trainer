import { useLiveQuery } from 'dexie-react-hooks'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { db } from '../db/db'
import Card from '../components/Card'
import { BLOCKS } from '../data/topics'
import type { BlockId } from '../db/types'
import { todayISO } from '../lib/dates'
import { overdueCards } from '../lib/leitner'
import { coverage } from '../lib/topics'
import { accuracyByBlock, activeDaysLastWeek, averageMinutes, mockTrend, readiness, streak } from '../lib/stats'

const pct = (x: number) => `${Math.round(x * 100)}%`

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <p className="text-sm text-slate-600 dark:text-slate-400">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export default function StatsScreen() {
  const d = useLiveQuery(async () => {
    const [topics, tasks, attempts, cards, sessions, activity, profile] = await Promise.all([
      db.topics.toArray(), db.tasks.toArray(), db.attempts.toArray(), db.errorCards.toArray(),
      db.sessions.toArray(), db.activity.toArray(), db.profile.get('me'),
    ])
    return { topics, tasks, attempts, cards, sessions, activity, profile }
  })
  if (!d || !d.profile) return null
  const today = todayISO()
  const cov = coverage(d.topics)
  const acc = accuracyByBlock(d.attempts, d.tasks, d.topics)
  const trend = mockTrend(d.sessions)
  const ready = readiness(d.topics, d.cards, d.sessions, today)
  const overdue = d.cards.length ? overdueCards(d.cards, today).length / d.cards.length : 0
  const practiced = d.activity.filter((a) => a.practiced).map((a) => a.date)
  const visited = d.activity.filter((a) => a.visited).map((a) => a.date)
  const avg = averageMinutes(d.attempts)
  const regional = d.profile.stageDates.regional.start
  const mocksBeforeRegional = trend.filter((t) => !regional || t.date < regional).length

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Статистика</h1>

      <Card title={`Готовность к этапу: ${ready.level}`}>
        <div className="mb-2 grid grid-cols-3 gap-1" aria-hidden="true">
          {(['низкая', 'средняя', 'высокая'] as const).map((l) => (
            <div key={l} className={`rounded py-1 text-center text-sm ${l === ready.level ? 'bg-blue-700 font-semibold text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>{l}</div>
          ))}
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Оценка относительная: уровень тем с учётом приоритета, выполнение повторений и динамика туров.
          Проходной балл неизвестен, поэтому это не вероятность пройти дальше.
        </p>
      </Card>

      <div className="mb-4 grid grid-cols-2 gap-2">
        <Tile label="Покрытие тем" value={pct(cov)} hint="цель к 15.01.2027: 70%" />
        <Tile label="Стрик" value={`${streak(practiced, today)} дн.`} hint="дни подряд с занятиями" />
        <Tile label="Заходы за 7 дней" value={`${activeDaysLastWeek(visited, today)} из 7`} hint="цель: 5+" />
        <Tile label="Среднее время" value={avg === null ? '—' : `${avg} мин`} hint="на задачу" />
        <Tile label="Туров до регионального" value={`${mocksBeforeRegional}`} hint="цель: 3+" />
        <Tile label="Просрочено повторений" value={d.cards.length ? pct(overdue) : '—'} hint="цель: меньше 20%" />
      </div>

      <Card title="Точность по блокам">
        <ul className="space-y-2">
          {(Object.keys(BLOCKS) as BlockId[]).map((b) => {
            const { solved, total } = acc[b]
            const share = total ? solved / total : 0
            return (
              <li key={b}>
                <div className="flex justify-between text-sm">
                  <span>{b}. {BLOCKS[b]}</span>
                  <span>{total ? `${pct(share)} · ${solved} из ${total}` : 'нет попыток'}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700">
                  <div className="h-2 rounded-full bg-blue-600" style={{ width: pct(share) }} />
                </div>
              </li>
            )
          })}
        </ul>
        <p className="mt-2 text-xs text-slate-500">Доля задач, решённых без подсказки, среди всех попыток блока.</p>
      </Card>

      <Card title="Баллы за туры">
        {trend.length === 0 ? (
          <p className="text-slate-600 dark:text-slate-400">Туров с баллом пока нет.</p>
        ) : (
          <>
            <div className="h-56" role="img" aria-label={`Баллы за туры: ${trend.map((t) => `${t.date} — ${t.score}`).join(', ')}`}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                  <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(v: string) => `${Number(v.slice(8))}.${v.slice(5, 7)}`} tick={{ fontSize: 12, fill: 'currentColor' }} stroke="currentColor" strokeOpacity={0.3} />
                  <YAxis tick={{ fontSize: 12, fill: 'currentColor' }} stroke="currentColor" strokeOpacity={0.3} allowDecimals={false} />
                  <Tooltip formatter={(v) => [v, 'балл']} labelFormatter={(l) => `Тур ${l}`} />
                  <Line type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <table className="mt-2 w-full text-sm">
              <caption className="sr-only">Баллы за туры</caption>
              <tbody>{trend.map((t) => <tr key={t.date}><td>{t.date}</td><td className="text-right">{t.score}</td></tr>)}</tbody>
            </table>
          </>
        )}
      </Card>
    </>
  )
}
