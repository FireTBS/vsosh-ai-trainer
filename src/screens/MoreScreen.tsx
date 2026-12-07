import { Link } from 'react-router-dom'

const ITEMS = [
  { to: '/plan', icon: '📅', title: 'План подготовки', text: 'Неделя по дням, нагрузка, этапы' },
  { to: '/topics', icon: '🗺️', title: 'Карта тем', text: '56 тем, уровни 0–4, слабые темы' },
  { to: '/mock', icon: '⏱️', title: 'Тренировочный тур', text: 'Вариант на время с таймером' },
  { to: '/stats', icon: '📊', title: 'Статистика', text: 'Покрытие, точность, туры, готовность' },
  { to: '/errors', icon: '🔁', title: 'Ошибки и повторения', text: 'Дневник ошибок, ящики Лайтнера' },
  { to: '/python', icon: '🐍', title: 'Песочница Python', text: 'numpy, pandas, scikit-learn прямо в браузере' },
  { to: '/diagnostic', icon: '🧭', title: 'Входная диагностика', text: 'Стартовые уровни по темам' },
  { to: '/profile', icon: '👤', title: 'Профиль и календарь', text: 'Даты этапов, часы, дни отдыха' },
  { to: '/integrations', icon: '🔌', title: 'Интеграции', text: 'Codeforces, таблица для Google Таблиц, портфолио для GitHub' },
  { to: '/settings', icon: '⚙️', title: 'Настройки и экспорт', text: 'Напоминания, резервная копия, тема, установка' },
]

export default function MoreScreen() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Ещё</h1>
      <ul className="space-y-2">
        {ITEMS.map((i) => (
          <li key={i.to}>
            <Link to={i.to} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              <span aria-hidden="true" className="text-2xl">{i.icon}</span>
              <span>
                <span className="block font-semibold">{i.title}</span>
                <span className="block text-sm text-slate-600 dark:text-slate-400">{i.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
