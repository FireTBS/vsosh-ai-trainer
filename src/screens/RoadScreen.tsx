// «Дорога к БВИ»: фазы до района, региона и финала, план на сегодня и карта навыков под этап.
import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../db/db'
import { todayISO } from '../lib/dates'
import { topicSkills, levelOfRating, LEVEL_NAME, START_RATING } from '../lib/academy'
import { QUIZ_TOPICS } from '../data/academy/topics'
import { CODE_TASKS } from '../data/academy/codeTasks'
import { currentPhase, phases, roadToday, PHASE_TOPICS, type RoadItem } from '../lib/road'
import { districtHistory, getDistrict } from '../lib/district'
import { goalsOf, fmtMin } from '../lib/timeLog'
import Neiry from '../components/Neiry'
import Icon from '../components/Icon'

const card = 'rounded-2xl bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'
const title = (id: string) => QUIZ_TOPICS.find((t) => t.id === id)?.title ?? id
const fmtDate = (d: string | null) => (d ? d.split('-').reverse().slice(0, 2).join('.') : 'дата не объявлена')

/** данные для «Дороги»: используется и на экране, и в карточке на «Сегодня» */
export function useRoad() {
  const today = todayISO()
  return useLiveQuery(async () => {
    const [profile, settings, answers, cards, codes, log] = await Promise.all([
      db.profile.get('me'), db.settings.get('settings'), db.quizAnswers.toArray(), db.quizCards.toArray(), db.codeSolutions.toArray(), db.timeLog.where('date').equals(today).toArray(),
    ])
    if (!profile) return null
    const cur = getDistrict()
    const lastDistrict = cur?.startedAt.slice(0, 10) ?? districtHistory()[0]?.date ?? null
    const goals = goalsOf(settings)
    const items = roadToday({ today, profile, answers, cards, codes, log, tasks: CODE_TASKS, topicTitle: title, lastDistrict, goals })
    return { today, profile, settings, answers, items, cur: currentPhase(profile, today), goals }
  }, [today])
}

/** при смене фазы один раз ставим её цели по времени (потом их можно поменять в настройках) */
export function useApplyPhaseGoals() {
  const road = useRoad()
  useEffect(() => {
    if (!road?.settings) return
    const id = road.cur.phase.id
    let applied: string | null = null
    try { applied = localStorage.getItem('road-phase-applied') } catch { /* нет хранилища */ }
    if (applied === id) return
    try { localStorage.setItem('road-phase-applied', id) } catch { /* нет хранилища */ }
    void db.settings.update('settings', { dailyGoals: road.cur.phase.goals })
  }, [road])
}

function ItemRow({ it }: { it: RoadItem }) {
  return (
    <Link to={it.to} className="flex items-center gap-3 px-3.5 py-2.5">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-lg ${it.done ? 'bg-lime-100 dark:bg-lime-950' : 'bg-slate-100 dark:bg-slate-800'}`}>{it.done ? '✓' : it.icon}</span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate font-semibold ${it.done ? 'text-slate-400 line-through' : ''}`}>{it.title}</span>
        <span className="block truncate text-xs text-slate-500">{it.sub}</span>
      </span>
      <Icon name="chevron" size={16} className="shrink-0 text-slate-400" />
    </Link>
  )
}

/** карточка на «Сегодня»: фаза, сколько сделано, ближайшие дела */
export function RoadCard() {
  const road = useRoad()
  useApplyPhaseGoals()
  if (!road) return null
  const done = road.items.filter((i) => i.done).length
  const todo = road.items.filter((i) => !i.done).slice(0, 3)
  return (
    <section className={`${card} mb-3 overflow-hidden`}>
      <Link to="/road" className="flex items-center justify-between px-3.5 pb-1 pt-3">
        <span>
          <span className="block text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">Дорога к БВИ · {road.cur.phase.title}</span>
          <span className="block text-[1rem] font-bold">План на сегодня: {done}/{road.items.length}</span>
        </span>
        <span className="text-sm font-semibold text-blue-700 dark:text-blue-400">Весь план →</span>
      </Link>
      <div className="mx-3.5 my-1.5 flex gap-1">
        {road.items.map((i) => <span key={i.id} className={`h-1.5 flex-1 rounded-full ${i.done ? 'bg-lime-500 dark:bg-neon' : 'bg-slate-200 dark:bg-slate-800'}`} />)}
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {todo.length ? todo.map((it) => <ItemRow key={it.id} it={it} />) : <p className="px-3.5 py-3 text-sm font-semibold text-lime-700 dark:text-neon">Всё на сегодня сделано 🔥</p>}
      </div>
    </section>
  )
}

export default function RoadScreen() {
  const road = useRoad()
  useApplyPhaseGoals()
  if (!road) return null
  const { cur, profile, answers, items, goals } = road
  const ph = phases(profile)
  const done = items.filter((i) => i.done).length
  const skills = topicSkills(answers)
  const focusTopics = cur.phase.id === 'after' ? [] : cur.phase.topics
  const nextTopics = cur.phase.id === 'district' ? PHASE_TOPICS.regional.filter((t) => !focusTopics.includes(t)) : cur.phase.id === 'regional' ? PHASE_TOPICS.final.filter((t) => !focusTopics.includes(t)) : []
  const rows = (ids: string[]) => [...ids].sort((a, b) => (skills.get(a)?.rating ?? START_RATING - 1) - (skills.get(b)?.rating ?? START_RATING - 1))
  return (
    <>
      <section className="mb-3 flex items-center gap-3 rounded-2xl bg-slate-900 p-3.5 text-white dark:ring-1 dark:ring-slate-800">
        <Neiry mood={cur.daysLeft !== null && cur.daysLeft <= 2 ? 'fire' : 'happy'} size={52} />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-400">Дорога к БВИ · сейчас</p>
          <h1 className="text-[1.3rem] text-white">{cur.phase.title}</h1>
          <p className="font-display text-neon">{cur.daysLeft === null ? 'дата этапа не объявлена' : cur.daysLeft === 0 ? 'этап сегодня!' : `до этапа ${cur.daysLeft} дн.`}</p>
        </div>
      </section>

      <ol className={`${card} mb-3 grid grid-cols-3 p-1.5 text-center`}>
        {ph.map((p, i) => (
          <li key={p.id} className={`rounded-xl px-1 py-2 ${i === cur.index ? 'bg-blue-700 text-white' : i < cur.index ? 'text-slate-400' : ''}`}>
            <span className="block text-sm font-bold">{i < cur.index ? '✓ ' : ''}{p.title}</span>
            <span className={`block text-[11px] ${i === cur.index ? 'text-white/80' : 'text-slate-500'}`}>{fmtDate(p.until)}</span>
          </li>
        ))}
      </ol>
      <p className="mb-3 px-1 text-sm text-slate-600 dark:text-slate-400">{cur.phase.focus} Цель дня: олимпиада {fmtMin(goals.olymp)}{goals.ege ? `, ЕГЭ ${fmtMin(goals.ege)}` : ''}.</p>

      {(cur.phase.id === 'district' || cur.phase.id === 'regional') && road.today <= '2027-01-15' && (
        <section className={`${card} mb-3 p-3.5`}>
          <h2 className="text-[1rem] font-bold">🏕️ Сборы Яндекса к региону</h2>
          <ul className="mt-1 space-y-0.5 text-sm">
            <li><b>19–27.12</b> базовый поток: будни онлайн, выходные очно на ФКН ВШЭ</li>
            <li><b>3–15.01</b> продвинутый: пробные РЭ, сложная математика и ML</li>
            <li><b>11–14.01</b> финальный пробный РЭ</li>
          </ul>
          <p className="mt-1 text-xs text-slate-500">В дни сборов план не добавляет своих туров и задач с кодом, время занятий засчитывай таймером олимпиады.</p>
        </section>
      )}

      <section className={`${card} mb-3`}>
        <div className="flex items-baseline justify-between px-3.5 pt-3">
          <h2 className="text-[1rem] font-bold">Сегодня</h2>
          <span className="text-sm text-slate-500">{done}/{items.length}</span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((it) => <ItemRow key={it.id} it={it} />)}
        </div>
      </section>

      <section className={`${card} mb-3 p-3.5`}>
        <h2 className="text-[1rem] font-bold">Карта навыков под этап</h2>
        <p className="mb-2 text-xs text-slate-500">Уровень по твоим ответам в квизах (рейтинг как в шахматах). Сверху самые слабые: их план и берёт первыми. Нажми на тему, чтобы потренировать.</p>
        <SkillRows ids={rows(focusTopics)} skills={skills} />
        {nextTopics.length > 0 && <>
          <p className="mb-1 mt-3 text-xs font-bold uppercase tracking-wider text-slate-500">Понадобится на следующем этапе</p>
          <SkillRows ids={rows(nextTopics)} skills={skills} />
        </>}
      </section>
      <p className="px-1 text-xs text-slate-500">Даты этапов берутся из профиля: <Link to="/profile" className="font-semibold text-blue-700 dark:text-blue-400">поправить</Link>. Цели по времени фаза ставит сама один раз, дальше их можно менять в настройках.</p>
    </>
  )
}

function SkillRows({ ids, skills }: { ids: string[]; skills: ReturnType<typeof topicSkills> }) {
  return (
    <ul className="space-y-2">
      {ids.map((id) => {
        const s = skills.get(id)
        const t = QUIZ_TOPICS.find((x) => x.id === id)
        const r = s?.rating ?? START_RATING
        const pct = Math.max(4, Math.min(100, ((r - 850) / 600) * 100))
        const lvl = levelOfRating(r)
        return (
          <li key={id}>
            <Link to={`/academy/quiz?mode=topic&topic=${id}`} className="block">
              <span className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate">{t?.icon} {t?.title}</span>
                <span className="shrink-0 text-xs text-slate-500">{s ? `${LEVEL_NAME[lvl]} · ${s.recent}/${s.recentTotal}` : 'не начата'}</span>
              </span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <span className={`block h-full rounded-full ${!s ? 'bg-slate-300 dark:bg-slate-700' : lvl === 3 ? 'bg-lime-500' : lvl === 2 ? 'bg-blue-600' : 'bg-rose-500'}`} style={{ width: `${pct}%` }} />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
