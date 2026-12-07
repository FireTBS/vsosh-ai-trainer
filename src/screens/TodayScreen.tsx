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
import Neiry from '../components/Neiry'
import Icon from '../components/Icon'
import { RoadCard } from './RoadScreen'

/** Сегодняшние повторения всегда первыми в плане дня (F7). */
function Reviews() {
  const cards = useLiveQuery(() => db.errorCards.toArray())
  if (!cards) return null
  const due = dueCards(cards, todayISO())
  return (
    due.length === 0 ? null : (
    <Card title={`🔁 Повторения: ${due.length}`}>
        <>
          <ul className="mb-3 space-y-1">
            {due.slice(0, 3).map((c) => (
              <li key={c.id} className="truncate">• {c.lesson} <span className="text-sm text-slate-500">({ERROR_TYPES[c.errorType]})</span></li>
            ))}
          </ul>
          <Link to="/errors" className="block w-full rounded-xl bg-blue-700 px-4 py-2.5 text-center font-semibold text-white">Повторить</Link>
        </>
    </Card>
    )
  )
}

function ActiveMockBanner() {
  const s = useActiveMock()
  const now = useNow(!!s && isRunning(s))
  if (!s) return null
  return (
    <Link to="/mock" className="mb-3 block rounded-2xl bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-50">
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
    <Link to="/settings" className="mb-3 block rounded-2xl bg-slate-100 px-4 py-3 text-sm dark:bg-slate-900">
      💾 Пора сделать резервную копию данных →
    </Link>
  )
}

function StartHint() {
  const started = useLiveQuery(async () =>
    (await db.topics.filter((t) => t.level > 0).count()) > 0 || (await db.sessions.where('type').equals('diagnostic').count()) > 0)
  if (started !== false) return null
  return (
    <Link to="/diagnostic" className="mb-3 flex items-center gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-lg dark:bg-amber-950">🧭</span>
      <span className="min-w-0 flex-1"><b className="block">Входная диагностика</b><span className="block text-xs text-slate-500">10 минут, и план подберёт твои слабые темы</span></span>
      <Icon name="chevron" size={16} className="shrink-0 text-slate-400" />
    </Link>
  )
}

function Countdown() {
  const profile = useLiveQuery(() => db.profile.get('me'))
  if (!profile) return null
  const s = nextStage(profile)

  let big: string
  let small: string
  if (s.kind === 'upcoming') {
    big = s.days === 0 ? 'Сегодня!' : pluralDays(s.days)
    small = `${STAGE_NAMES[s.stage]} · ${formatStageDate(s.date)}`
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

  const h = new Date().getHours()
  const hello = h < 5 ? 'Ночь — время спать' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'
  const mood = h < 5 ? 'sleep' : s.kind === 'upcoming' && s.days <= 3 ? 'fire' : 'happy'
  return (
    <section aria-label="Обратный отсчёт" className="mb-3">
      <div className="flex items-center gap-3">
        <Neiry mood={mood} size={60} />
        <div className="min-w-0 flex-1">
          <p className="text-[0.8125rem] font-semibold text-slate-500 dark:text-slate-400">{hello}</p>
          <h1 className="text-[1.45rem]">Что делаем сегодня</h1>
        </div>
      </div>
      <Link to="/profile" className="mt-3 flex items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-white dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
        <span className="font-display text-[1.6rem] font-semibold leading-none text-neon">{big}</span>
        <span className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-slate-300">{small}<span className="block text-slate-400">{effectiveOlympiadHours(profile)} ч в неделю на олимпиаду</span></span>
        <Icon name="chevron" size={18} className="text-slate-500" />
      </Link>
    </section>
  )
}

export default function TodayScreen() {
  return (
    <>
      <Countdown />
      <ActiveMockBanner />
      <TimeCard />
      <RoadCard />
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
