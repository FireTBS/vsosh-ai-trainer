import { Link } from 'react-router-dom'
import Icon from '../components/Icon'

const ITEMS = [
  { to: '/tasks', icon: '📚', title: 'Задачи олимпиад', text: 'Архив задач прошлых лет, статусы, попытки' },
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
      <h1 className="mb-4 text-[1.45rem]">Ещё</h1>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
        {ITEMS.map((i) => (
          <li key={i.to}>
            <Link to={i.to} className="flex items-center gap-3 px-3.5 py-2.5 active:bg-slate-50 dark:active:bg-slate-800">
              <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg dark:bg-slate-800">{i.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] font-semibold">{i.title}</span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{i.text}</span>
              </span>
              <Icon name="chevron" size={16} className="text-slate-400" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
