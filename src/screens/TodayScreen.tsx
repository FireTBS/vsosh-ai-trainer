import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../db/db'
import Card from '../components/Card'
import TodayPlan from '../components/TodayPlan'
import EgeTodayCard from '../components/EgeTodayCard'
import OlympTodayCard from '../components/OlympTodayCard'
import TimeCard from '../components/TimeCard'
import AcademyTodayCard from '../components/AcademyTodayCard'
import { STAGE_NAMES, formatStageDate, nextStage, pluralDays } from '../lib/dates'
import { effectiveOlympiadHours } from '../lib/load'
import { useActiveMock, useNow } from './MockScreen'
import { formatDuration, isRunning, remainingMs } from '../lib/session'
import { ERROR_TYPES, dueCards } from '../lib/leitner'
import { todayISO } from '../lib/dates'
import { isBackupDue } from '../lib/backup'

/** Сегодняшние повторения всегда первыми в плане дня (F7). */
function Reviews() {
  const cards = useLiveQuery(() => db.errorCards.toArray())
  if (!cards) return null
  const due = dueCards(cards, todayISO())
  return (
    <Card title={due.length ? `1. Повторения: ${due.length}` : '1. Повторения'}>
      {due.length === 0 ? (
        <p className="text-slate-600 dark:text-slate-400">На сегодня повторений нет.</p>
      ) : (
        <>
          <ul className="mb-3 space-y-1">
            {due.slice(0, 3).map((c) => (
              <li key={c.id} className="truncate">• {c.lesson} <span className="text-sm text-slate-500">({ERROR_TYPES[c.errorType]})</span></li>
            ))}
          </ul>
          <Link to="/errors" className="block w-full rounded-xl bg-blue-700 px-4 py-3 text-center font-semibold text-white">Повторить</Link>
        </>
      )}
    </Card>
  )
}

function ActiveMockBanner() {
  const s = useActiveMock()
  const now = useNow(!!s && isRunning(s))
  if (!s) return null
  return (
    <Link to="/mock" className="mb-4 block rounded-2xl bg-amber-100 p-4 font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-50">
      {isRunning(s) ? `⏱ Идёт тур, осталось ${formatDuration(remainingMs(s, now))}. Вернуться →` : 'Тур завершён: введи результаты →'}
    </Link>
  )
}

function BackupHint() {
  const due = useLiveQuery(async () => {
    const s = await db.settings.get('settings')
    return s ? isBackupDue(s, todayISO()) : false
  })
  if (!due) return null
  return (
    <Link to="/settings" className="mb-4 block rounded-2xl bg-slate-200 p-4 dark:bg-slate-800">
      💾 Пора сделать резервную копию данных →
    </Link>
  )
}

function StartHint() {
  const started = useLiveQuery(async () =>
    (await db.topics.filter((t) => t.level > 0).count()) > 0 || (await db.sessions.where('type').equals('diagnostic').count()) > 0)
  if (started !== false) return null
  return (
    <Card title="С чего начать">
      <p>Пройди входную диагностику или хотя бы оцени себя по блокам: от этого зависят слабые темы и план.</p>
      <Link to="/diagnostic" className="mt-3 block w-full rounded-xl bg-blue-700 px-4 py-3 text-center font-semibold text-white">Перейти к диагностике</Link>
    </Card>
  )
}

function Countdown() {
  const profile = useLiveQuery(() => db.profile.get('me'))
  if (!profile) return null
  const s = nextStage(profile)

  let big: string
  let small: string
  if (s.kind === 'upcoming') {
    big = s.days === 0 ? 'Сегодня!' : `через ${pluralDays(s.days)}`
    small = `${STAGE_NAMES[s.stage]}, ${formatStageDate(s.date)}`
  } else if (s.kind === 'ongoing') {
    big = 'Идёт сейчас'
    small = `${STAGE_NAMES[s.stage]}, ${formatStageDate(s.date)}. Удачи!`
  } else if (s.kind === 'unknown') {
    big = 'Дата не объявлена'
    small = `${STAGE_NAMES[s.stage]}: ${s.date.note || 'введи дату в профиле, когда её опубликуют'}`
  } else {
    big = 'Все этапы позади'
    small = 'Обнови даты в профиле, если начался новый сезон'
  }

  return (
    <section
      aria-label="Обратный отсчёт"
      className="mb-4 rounded-2xl bg-blue-700 p-5 text-white shadow-md dark:bg-blue-800"
    >
      <p className="text-sm opacity-90">Ближайший этап</p>
      <p className="text-3xl font-bold">{big}</p>
      <p className="mt-1">{small}</p>
      <p className="mt-3 text-sm opacity-90">
        Бюджет на олимпиаду: {effectiveOlympiadHours(profile)} ч в неделю.{' '}
        <Link to="/profile" className="underline">Изменить даты и часы</Link>
      </p>
    </section>
  )
}

export default function TodayScreen() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Что делать сегодня</h1>
      <ActiveMockBanner />
      <Countdown />
      <TimeCard />
      <AcademyTodayCard />
      <OlympTodayCard />
      <StartHint />
      <Reviews />
      <TodayPlan />
      <EgeTodayCard />
      <BackupHint />
    </>
  )
}
