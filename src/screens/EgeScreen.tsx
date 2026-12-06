import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../db/db'
import Card from '../components/Card'
import { EGE, EGE_IDS } from '../data/ege'
import { daysUntil, primaryScore, testScore } from '../lib/ege'
import { pluralDays, todayISO } from '../lib/dates'
import { openSprint, useSprintAvailable } from '../lib/sprint'

/** Общий экран ЕГЭ: три предмета, последний пробник, цель, дни до экзамена. */
export default function EgeScreen() {
  const mocks = useLiveQuery(() => db.egeMocks.orderBy('date').reverse().toArray())
  const goals = useLiveQuery(() => db.egeGoals.toArray())
  const sprint = useSprintAvailable()
  if (!mocks || !goals) return null
  const today = todayISO()
  return (
    <>
      <h1 className="mb-1 text-2xl font-bold">ЕГЭ</h1>
      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">Вноси пробники и отработку по номерам: приложение покажет слабые номера и что решать сегодня.</p>
      {sprint && (
        <button type="button" onClick={openSprint} className="mb-4 block w-full rounded-2xl bg-orange-600 p-4 text-left text-white shadow-md">
          <span className="block text-lg font-bold">⚡ Открыть ЕГЭ Спринт</span>
          <span className="block text-sm opacity-90">Задания, зубрилка, шпаргалки, пробники. Таймер ЕГЭ включится сам. Вернуться — кнопкой «Назад».</span>
        </button>
      )}
      {EGE_IDS.map((id) => {
        const s = EGE[id]
        const last = mocks.find((m) => m.subject === id)
        const goal = goals.find((g) => g.id === id)
        const days = daysUntil(today, goal?.examDate ?? null)
        const res = last ? testScore(id, primaryScore(id, last.scores)) : null
        return (
          <Link key={id} to={`/ege/${id}`} className="mb-3 block rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-lg font-semibold">{s.name}</span>
              <span className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                {res ? `${res.exact ? '' : '≈'}${res.score}` : '—'}
                <span className="text-sm font-normal text-slate-500"> / {goal?.target ?? 100}</span>
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {last ? `Последний пробник ${last.date}` : 'Пробников пока нет'} · минимум ИТМО {s.itmoMin} ·{' '}
              {days === null ? 'дата экзамена не объявлена' : days >= 0 ? `экзамен через ${pluralDays(days)}` : 'экзамен прошёл'}
            </p>
          </Link>
        )
      })}
      <Card title="Как заниматься">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>Раз в неделю решай пробник по предмету на время и вноси баллы по номерам.</li>
          <li>Каждый день открывай «Сегодня»: там один слабый номер по каждому предмету.</li>
          <li>Решай 5–10 задач этого номера в открытом банке и отмечай, сколько верно.</li>
        </ol>
      </Card>
    </>
  )
}
