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
    <section className="mb-4 rounded-2xl bg-gradient-to-br from-indigo-700 to-blue-600 p-4 text-white shadow-md">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">🧠 Академия {d.done && '✅'}</h2>
        <span className="text-sm font-semibold">🔥 {pluralDays(streak)}</span>
      </div>
      <p className="mt-1 text-sm opacity-90">
        Вопросы {Math.min(d.answers, DAILY.answers)}/{DAILY.answers} · логика {d.logic ? '✓' : '—'}{due ? ` · ошибок к повтору: ${due}` : ''}
      </p>
      <div className="mt-3 grid grid-cols-[2fr_1fr] gap-2">
        <Link to="/academy/quiz?mode=warmup" className="rounded-xl bg-white py-3 text-center font-bold text-blue-800">▶ Разминка · 10</Link>
        <Link to="/academy/logic" className="rounded-xl bg-white/20 py-3 text-center font-semibold">🧩 Задача дня</Link>
      </div>
    </section>
  )
}
