import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { db, newId } from '../db/db'
import Card from '../components/Card'
import { starterTasks } from '../data/starterTasks'
import { LEVEL_NAMES } from '../lib/topics'
import { STAGE_NAMES, formatStageDate, nextStage, pluralDays, todayISO } from '../lib/dates'
import { PRESETS, STAGE_FORMAT, sprintPlan, stageWeakTopics, type Preset, type SprintDay } from '../lib/olymp'
import { isRunning } from '../lib/session'
import type { StageKey } from '../db/types'

const KIND_ICON: Record<SprintDay['kind'], string> = { stage: '🏁', light: '🌙', review: '🔍', tour: '⏱️', topic: '📘' }
const WEEKDAY = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']
const short = (d: string) => `${WEEKDAY[new Date(d + 'T00:00:00').getDay()]}, ${Number(d.slice(8))}.${d.slice(5, 7)}`

/** Запускает тур из архива: недостающие задачи добавляются в банк, затем открывается таймер. */
export async function startPreset(p: Preset, minutes: number) {
  const active = (await db.sessions.where('type').equals('mock').toArray()).find((s) => isRunning(s) || (s.endedAt && !s.resultsSaved))
  if (active) return false
  const have = new Set(await db.tasks.toCollection().primaryKeys())
  const missing = starterTasks().filter((t) => p.taskIds.includes(t.id) && !have.has(t.id))
  if (missing.length) await db.tasks.bulkAdd(missing)
  await db.sessions.add({
    id: newId(), type: 'mock', taskIds: p.taskIds, plannedMinutes: minutes,
    startedAt: new Date().toISOString(), endedAt: null, totalScore: null, notes: p.title,
  })
  return true
}

function PresetRow({ p }: { p: Preset }) {
  const [minutes, setMinutes] = useState(p.minutes)
  const [msg, setMsg] = useState('')
  const navigate = useNavigate()
  return (
    <li className="rounded-xl p-3 ring-1 ring-slate-200 dark:ring-slate-800">
      <p className="font-semibold">{p.title}</p>
      <div className="mt-2 flex items-center gap-2">
        <input type="number" min={15} step={15} value={minutes} aria-label={`Минут на ${p.title}`}
          onChange={(e) => setMinutes(Math.max(15, Number(e.target.value) || 0))}
          className="w-20 rounded-lg border border-slate-300 px-2 py-2 dark:border-slate-700 dark:bg-slate-800" />
        <span className="text-sm">мин</span>
        <button type="button" className="ml-auto rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white"
          onClick={async () => { if (await startPreset(p, minutes)) navigate('/mock'); else setMsg('Сначала заверши текущий тур.') }}>
          Начать
        </button>
      </div>
      {!p.minutesKnown && <p className="mt-1 text-xs text-slate-500">Точная длительность этого тура не известна, поставь свою.</p>}
      {msg && <p className="mt-1 text-sm text-red-700 dark:text-red-400">{msg}</p>}
    </li>
  )
}

export default function OlympScreen() {
  const profile = useLiveQuery(() => db.profile.get('me'))
  const topics = useLiveQuery(() => db.topics.toArray())
  const [stageChoice, setStageChoice] = useState<StageKey | null>(null)
  if (!profile || !topics) return null
  const today = todayISO()
  const next = nextStage(profile, today)
  const auto: StageKey = next.kind === 'none' ? 'regional' : next.stage
  const stage = stageChoice ?? auto
  const fmt = STAGE_FORMAT[stage]
  const date = profile.stageDates[stage]
  const days = date.start ? Math.round((Date.parse(date.start) - Date.parse(today)) / 86_400_000) : null
  const plan = date.start ? sprintPlan(stage, date.start, today, topics) : []
  const weak = stageWeakTopics(stage, topics, days)

  return (
    <>
      <h1 className="mb-3 text-[1.45rem]">ВсОШ по ИИ</h1>

      <div role="tablist" className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-200 p-1 dark:bg-slate-800">
        {(['municipal', 'regional', 'final'] as StageKey[]).map((k) => (
          <button key={k} role="tab" aria-selected={stage === k} type="button" onClick={() => setStageChoice(k)}
            className={`rounded-lg py-2 text-sm font-semibold ${stage === k ? 'bg-white shadow dark:bg-slate-950' : 'text-slate-600 dark:text-slate-400'}`}>
            {k === 'municipal' ? 'Район' : k === 'regional' ? 'Регион' : 'Финал'}
          </button>
        ))}
      </div>

      <section className="mb-4 rounded-2xl bg-slate-900 p-4 text-white dark:ring-1 dark:ring-slate-800">
        <p className="text-sm opacity-90">{STAGE_NAMES[stage]}</p>
        <p className="font-display text-[1.7rem] font-semibold text-neon">
          {days === null ? 'Дата не объявлена' : days > 0 ? `через ${pluralDays(days)}` : days === 0 ? 'Сегодня!' : 'Прошёл'}
        </p>
        <p className="mt-1">{date.start ? formatStageDate(date) : date.note}</p>
      </section>

      {plan.length > 0 && (
        <Card title={`Спринт до этапа: ${plan.length} ${plan.length === 1 ? 'день' : 'дн.'}`}>
          <ol className="space-y-2">
            {plan.map((d) => (
              <li key={d.date} className={`rounded-xl p-3 ${d.date === today ? 'bg-blue-50 ring-2 ring-blue-600 dark:bg-blue-950' : 'ring-1 ring-slate-200 dark:ring-slate-800'}`}>
                <p className="text-sm text-slate-500">{d.date === today ? 'Сегодня' : short(d.date)}</p>
                <p className="font-semibold">{KIND_ICON[d.kind]} {d.title}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">{d.text}</p>
                {d.date === today && d.presetId && <ul className="mt-2"><PresetRow p={PRESETS[d.presetId]} /></ul>}
                {d.date === today && d.topicId && <Link to="/tasks" className="mt-2 inline-block text-sm text-blue-700 underline dark:text-blue-400">Задачи по теме →</Link>}
                {d.date === today && d.kind === 'review' && <Link to="/errors" className="mt-2 inline-block text-sm text-blue-700 underline dark:text-blue-400">Дневник ошибок →</Link>}
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Card title="Формат этапа">
        <ul className="list-disc space-y-1 pl-5 text-sm">{fmt.facts.map((f) => <li key={f}>{f}</li>)}</ul>
      </Card>

      <Card title="Туры из архива">
        <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">Таймер, ссылки на условия и ввод результатов. Задачи добавятся в банк сами.</p>
        <ul className="space-y-2">{fmt.presets.map((id) => <PresetRow key={id} p={PRESETS[id]} />)}</ul>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer">Другие туры</summary>
          <ul className="mt-2 space-y-2">
            {Object.values(PRESETS).filter((p) => !fmt.presets.includes(p.id)).map((p) => <PresetRow key={p.id} p={p} />)}
          </ul>
        </details>
      </Card>

      <Card title="Слабые темы для этого этапа">
        <ul className="space-y-1">
          {weak.map((t) => (
            <li key={t.id} className="flex justify-between gap-2 text-sm">
              <span className="min-w-0 truncate">{t.name}</span>
              <span className="shrink-0 text-slate-500">{LEVEL_NAMES[t.level]}</span>
            </li>
          ))}
        </ul>
        <Link to="/topics" className="mt-2 inline-block text-sm text-blue-700 underline dark:text-blue-400">Вся карта тем →</Link>
      </Card>

      <Card title="Памятка на день этапа">
        <ul className="space-y-2 text-sm">{fmt.memo.map((m) => <li key={m}>☐ {m}</li>)}</ul>
      </Card>

      <Card title="Архивы и разборы">
        <ul className="space-y-1 text-sm">
          <li><a className="text-blue-700 underline dark:text-blue-400" target="_blank" rel="noreferrer" href="https://olymp.academtalant.ru/archivedistrictvseros">Район СПб: архив заданий</a></li>
          <li><a className="text-blue-700 underline dark:text-blue-400" target="_blank" rel="noreferrer" href="https://olymp.academtalant.ru/vseros_district_razbor">Район СПб: видеоразборы</a></li>
          <li><a className="text-blue-700 underline dark:text-blue-400" target="_blank" rel="noreferrer" href="https://vsosh.yandex.ru/ai/archive/regional-final">Регион и финал: архив vsosh.yandex.ru</a></li>
          <li><a className="text-blue-700 underline dark:text-blue-400" target="_blank" rel="noreferrer" href="https://education.yandex.ru/handbook/ml">Учебник по ML от ШАД</a></li>
        </ul>
      </Card>
    </>
  )
}
