import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../db/db'
import { EGE, EGE_IDS } from '../data/ege'
import { daysUntil, primaryScore, taskStats, testScore, weakTasks } from '../lib/ege'
import { pluralDays, todayISO } from '../lib/dates'
import Neiry from '../components/Neiry'
import Icon from '../components/Icon'

const ICON: Record<string, string> = { math: '📐', inf: '💾', rus: '📝' }
const TINT: Record<string, string> = {
  math: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  inf: 'bg-lime-100 text-lime-800 dark:bg-lime-950 dark:text-lime-300',
  rus: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
}
const card = 'rounded-2xl bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'

/** Общий экран ЕГЭ: три предмета с баллом к цели и слабым номером, быстрые действия. */
export default function EgeScreen() {
  const mocks = useLiveQuery(() => db.egeMocks.orderBy('date').reverse().toArray())
  const goals = useLiveQuery(() => db.egeGoals.toArray())
  const practice = useLiveQuery(() => db.egePractice.toArray())
  if (!mocks || !goals || !practice) return null
  const today = todayISO()
  const anyMock = mocks.length > 0
  return (
    <>
      <section className="mb-3 flex items-center gap-3 rounded-2xl bg-slate-900 p-3.5 text-white dark:ring-1 dark:ring-slate-800">
        <Neiry mood={anyMock ? 'happy' : 'think'} size={48} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[1.25rem] text-white">ЕГЭ</h1>
          <p className="text-[13px] text-slate-400">Цель: 90+ по каждому. Слабый номер каждого предмета — в «Сегодня».</p>
        </div>
      </section>

      <ul className={`${card} mb-3 divide-y divide-slate-100 dark:divide-slate-800`}>
        {EGE_IDS.map((id) => {
          const s = EGE[id]
          const last = mocks.find((m) => m.subject === id)
          const goal = goals.find((g) => g.id === id)
          const target = goal?.target ?? 100
          const days = daysUntil(today, goal?.examDate ?? null)
          const res = last ? testScore(id, primaryScore(id, last.scores)) : null
          const weak = weakTasks(id, taskStats(id, mocks, practice, today), 3).find((w) => w.rate !== null)
          const pct = res ? Math.min(100, (res.score / target) * 100) : 0
          return (
            <li key={id}>
              <Link to={`/ege/${id}`} className="flex items-center gap-3 p-3.5">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg ${TINT[id]}`}>{ICON[id]}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-semibold">{s.name}</span>
                    <span className="shrink-0 font-display text-[1.05rem]">{res ? `${res.exact ? '' : '≈'}${res.score}` : '—'}<span className="text-xs font-normal text-slate-500"> / {target}</span></span>
                  </span>
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <span className="block h-full rounded-full bg-blue-600" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="mt-1 block truncate text-xs text-slate-500">
                    {weak ? `Слабое место: №${weak.n} ${weak.title}` : last ? `Пробник ${last.date.split('-').reverse().join('.')}` : 'Пробников пока нет'}
                    {days !== null && days >= 0 ? ` · ${pluralDays(days)}` : ''}
                  </span>
                </span>
                <Icon name="chevron" size={16} className="shrink-0 text-slate-400" />
              </Link>
            </li>
          )
        })}
      </ul>

      <div className="mb-3 grid grid-cols-3 gap-2">
        <Link to="/academy/ege-mock?s=math" className={`${card} p-3 text-center`}><span className="block text-xl">⏱️</span><span className="block text-xs font-semibold">Пробник<br />математика</span></Link>
        <Link to="/academy/ege-mock?s=inf" className={`${card} p-3 text-center`}><span className="block text-xl">⏱️</span><span className="block text-xs font-semibold">Пробник<br />информатика</span></Link>
        <Link to="/academy/essay" className={`${card} p-3 text-center`}><span className="block text-xl">✍️</span><span className="block text-xs font-semibold">Сочинение<br />по русскому</span></Link>
      </div>

      <details className={`${card} p-3.5 text-sm`}>
        <summary className="cursor-pointer font-semibold">Как заниматься</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-600 dark:text-slate-400">
          <li>Раз в неделю — пробник по предмету на время, баллы вносишь по номерам.</li>
          <li>Каждый день в «Сегодня» — один слабый номер по каждому предмету.</li>
          <li>Решаешь 5–10 задач этого номера в банке, точность считается сама.</li>
        </ol>
      </details>
    </>
  )
}
