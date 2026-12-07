// Карточка Академии на «Сегодня»: серия, задание дня и быстрый старт разминки одной кнопкой.
import { Link } from 'react-router-dom'
import { pluralDays, todayISO } from '../lib/dates'
import { DAILY, academyStreak, dailyState } from '../lib/academy'
import { useAcademyData } from '../lib/useAcademy'

export default function AcademyTodayCard() {
  const data = useAcademyData()
  if (!data) return null
  const today = todayISO()
  const d = dailyState(today, data.answers, data.logic, data.reads)
  const streak = academyStreak(today, data.answers, data.logic)
  const due = data.cards.filter((c) => c.due <= today).length
  return (
    <section className="mb-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex items-center justify-between">
        <h2 className="text-[1rem] font-bold">Академия {d.done && <span className="text-lime-600 dark:text-neon">✓</span>}</h2>
        <span className="text-xs font-bold text-slate-500">🔥 {pluralDays(streak)}</span>
      </div>
      <div className="mt-2 flex gap-1">
        {Array.from({ length: DAILY.answers }, (_, k) => <span key={k} className={`h-1.5 flex-1 rounded-full ${k < d.answers ? 'bg-blue-600' : 'bg-slate-100 dark:bg-slate-800'}`} />)}
      </div>
      <p className="mt-1.5 text-xs text-slate-500">Вопросы {Math.min(d.answers, DAILY.answers)}/{DAILY.answers} · логика {d.logic ? '✓' : '—'}{due ? ` · к повтору ${due}` : ''}</p>
      <div className="mt-3 grid grid-cols-[2fr_1fr] gap-2">
        <Link to="/academy/quiz?mode=warmup" className="rounded-xl bg-blue-700 py-2.5 text-center text-sm font-bold text-white">▶ Разминка · 10</Link>
        <Link to="/academy/logic" className="rounded-xl py-2.5 text-center text-sm font-semibold ring-1 ring-slate-200 dark:ring-slate-700">🧩 Логика</Link>
      </div>
    </section>
  )
}
