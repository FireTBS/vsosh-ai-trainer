import { Suspense, lazy, type ReactNode } from 'react'
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import Icon from './components/Icon'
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
// Академия: каждый экран отдельным куском, банк вопросов и тексты учебников грузятся по требованию
const AcademyScreen = lazy(() => import('./screens/academy/AcademyScreen'))
const QuizScreen = lazy(() => import('./screens/academy/QuizScreen'))
const TopicScreen = lazy(() => import('./screens/academy/TopicScreen'))
const BooksScreen = lazy(() => import('./screens/academy/BooksScreen'))
const BookScreen = lazy(() => import('./screens/academy/BooksScreen').then((m) => ({ default: m.BookScreen })))
const ChapterScreen = lazy(() => import('./screens/academy/BooksScreen').then((m) => ({ default: m.ChapterScreen })))
const LogicScreen = lazy(() => import('./screens/academy/LogicScreen'))
const CodeListScreen = lazy(() => import('./screens/academy/CodeScreen'))
const CodeTaskRoute = lazy(() => import('./screens/academy/CodeScreen').then((m) => ({ default: m.CodeTaskRoute })))
const TourScreen = lazy(() => import('./screens/academy/TourScreen'))
import RoadScreen from './screens/RoadScreen'
const DistrictScreen = lazy(() => import('./screens/academy/DistrictScreen'))
const EssayScreen = lazy(() => import('./screens/academy/EssayScreen'))
const CardsScreen = lazy(() => import('./screens/academy/CardsScreen'))
const ArenaScreen = lazy(() => import('./screens/academy/ArenaScreen'))
const NotebookScreen = lazy(() => import('./screens/academy/NotebookScreen'))
const EgeMockScreen = lazy(() => import('./screens/academy/EgeMockScreen'))
const IntegrationsScreen = lazy(() => import('./screens/IntegrationsScreen'))
const GlossaryScreen = lazy(() => import('./screens/academy/GlossaryScreen'))
const KaggleScreen = lazy(() => import('./screens/academy/KaggleScreen'))
const VsoshGuide = () => <BookScreen id="vsosh" />
const lazyEl = (el: ReactNode) => <Suspense fallback={<p className="py-10 text-center text-slate-500">Загрузка…</p>}>{el}</Suspense>

// HashRouter: работает на GitHub Pages и офлайн без настройки сервера.
const NAV = [
  { to: '/', label: 'Сегодня', icon: 'today' },
  { to: '/academy', label: 'Академия', icon: 'academy' },
  { to: '/vsosh', label: 'ВсОШ', icon: 'trophy' },
  { to: '/ege', label: 'ЕГЭ', icon: 'target' },
  { to: '/more', label: 'Ещё', icon: 'more' },
]

export default function App() {
  return (
    <HashRouter>
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
        <main className="flex-1 px-4 pt-3 pb-24">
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
            <Route path="/road" element={<RoadScreen />} />
            <Route path="/ege" element={<EgeScreen />} />
            <Route path="/ege/:id" element={<EgeSubjectScreen />} />
            <Route path="/ege/:id/drill" element={<Suspense fallback={<p>Загрузка…</p>}><EgeDrillScreen /></Suspense>} />
            <Route path="/profile" element={<ProfileScreen />} />
            <Route path="/academy" element={lazyEl(<AcademyScreen />)} />
            <Route path="/academy/quiz" element={lazyEl(<QuizScreen />)} />
            <Route path="/academy/topic/:id" element={lazyEl(<TopicScreen />)} />
            <Route path="/academy/books" element={lazyEl(<BooksScreen />)} />
            <Route path="/academy/books/:book" element={lazyEl(<BookScreen />)} />
            <Route path="/academy/books/:book/:ch" element={lazyEl(<ChapterScreen />)} />
            <Route path="/academy/vsosh" element={lazyEl(<VsoshGuide />)} />
            <Route path="/academy/logic" element={lazyEl(<LogicScreen />)} />
            <Route path="/academy/code" element={lazyEl(<CodeListScreen />)} />
            <Route path="/academy/code/:id" element={lazyEl(<CodeTaskRoute />)} />
            <Route path="/academy/tour" element={lazyEl(<TourScreen />)} />
            <Route path="/academy/district" element={lazyEl(<DistrictScreen />)} />
            <Route path="/academy/essay" element={lazyEl(<EssayScreen />)} />
            <Route path="/academy/cards" element={lazyEl(<CardsScreen />)} />
            <Route path="/academy/cards/:deck" element={lazyEl(<CardsScreen />)} />
            <Route path="/academy/arena" element={lazyEl(<ArenaScreen />)} />
            <Route path="/academy/arena/:id" element={lazyEl(<ArenaScreen />)} />
            <Route path="/academy/notebook" element={lazyEl(<NotebookScreen />)} />
            <Route path="/academy/ege-mock" element={lazyEl(<EgeMockScreen />)} />
            <Route path="/integrations" element={lazyEl(<IntegrationsScreen />)} />
            <Route path="/academy/glossary" element={lazyEl(<GlossaryScreen />)} />
            <Route path="/academy/kaggle" element={lazyEl(<KaggleScreen />)} />
          </Routes>
        </main>
        <nav
          aria-label="Основная навигация"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200/80 bg-white/90 pb-[var(--sab)] backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/90"
        >
          <ul className="mx-auto flex max-w-2xl justify-around px-1">
            {NAV.map((n) => (
              <li key={n.to} className="flex-1">
                <NavLink
                  to={n.to}
                  end={n.to === '/'}
                  className={({ isActive }) =>
                    `group flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors ${
                      isActive ? 'text-blue-700 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${isActive ? 'bg-blue-100 dark:bg-blue-950' : ''}`}>
                        <Icon name={n.icon} size={21} />
                      </span>
                      {n.label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </HashRouter>
  )
}
