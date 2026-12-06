import { Suspense, lazy } from 'react'
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import TodayScreen from './screens/TodayScreen'
import ProfileScreen from './screens/ProfileScreen'
import TopicsScreen from './screens/TopicsScreen'
import TasksScreen from './screens/TasksScreen'
import MockScreen from './screens/MockScreen'
import DiagnosticScreen from './screens/DiagnosticScreen'
import MoreScreen from './screens/MoreScreen'
import ErrorsScreen from './screens/ErrorsScreen'
import PlanScreen from './screens/PlanScreen'
import SettingsScreen from './screens/SettingsScreen'
import EgeScreen from './screens/EgeScreen'
import OlympScreen from './screens/OlympScreen'
import EgeSubjectScreen from './screens/EgeSubjectScreen'

// песочница тяжёлая (редактор), грузим её отдельно, чтобы главный экран открывался быстро
const SandboxScreen = lazy(() => import('./screens/SandboxScreen'))
const StatsScreen = lazy(() => import('./screens/StatsScreen'))
const EgeDrillScreen = lazy(() => import('./screens/EgeDrillScreen'))

// HashRouter: работает на GitHub Pages и офлайн без настройки сервера.
const NAV = [
  { to: '/', label: 'Сегодня', icon: '☀️' },
  { to: '/plan', label: 'План', icon: '📅' },
  { to: '/vsosh', label: 'ВсОШ', icon: '🏆' },
  { to: '/tasks', label: 'Задачи', icon: '📚' },
  { to: '/ege', label: 'ЕГЭ', icon: '🎯' },
  { to: '/more', label: 'Ещё', icon: '☰' },
]

export default function App() {
  return (
    <HashRouter>
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
        <main className="flex-1 px-4 pt-4 pb-24">
          <Routes>
            <Route path="/" element={<TodayScreen />} />
            <Route path="/topics" element={<TopicsScreen />} />
            <Route path="/tasks" element={<TasksScreen />} />
            <Route path="/mock" element={<MockScreen />} />
            <Route path="/diagnostic" element={<DiagnosticScreen />} />
            <Route path="/more" element={<MoreScreen />} />
            <Route path="/errors" element={<ErrorsScreen />} />
            <Route path="/plan" element={<PlanScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="/stats" element={<Suspense fallback={<p>Загрузка…</p>}><StatsScreen /></Suspense>} />
            <Route path="/python" element={<Suspense fallback={<p>Загрузка…</p>}><SandboxScreen /></Suspense>} />
            <Route path="/vsosh" element={<OlympScreen />} />
            <Route path="/ege" element={<EgeScreen />} />
            <Route path="/ege/:id" element={<EgeSubjectScreen />} />
            <Route path="/ege/:id/drill" element={<Suspense fallback={<p>Загрузка…</p>}><EgeDrillScreen /></Suspense>} />
            <Route path="/profile" element={<ProfileScreen />} />
          </Routes>
        </main>
        <nav
          aria-label="Основная навигация"
          className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95"
        >
          <ul className="mx-auto flex max-w-2xl justify-around">
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  end
                  className={({ isActive }) =>
                    `flex flex-col items-center px-1 py-2 text-xs sm:px-3 sm:text-sm ${
                      isActive ? 'font-semibold text-blue-700 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'
                    }`
                  }
                >
                  <span aria-hidden="true" className="text-xl">{n.icon}</span>
                  {n.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </HashRouter>
  )
}
