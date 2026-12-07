import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { db, newId } from '../db/db'
import Card from '../components/Card'
import { EGE, type EgeSubjectId } from '../data/ege'
import { maxPrimary, primaryFor, primaryScore, taskStats, testScore, weakTasks } from '../lib/ege'
import { todayISO } from '../lib/dates'
import { markActivity } from '../db/actions'
import { useBankAvailable } from '../lib/egeBank'

const input = 'rounded-lg border border-slate-300 px-2 py-2 dark:border-slate-700 dark:bg-slate-800'
const btn = 'rounded-xl bg-blue-700 px-4 py-3 font-semibold text-white disabled:opacity-40'

function rateColor(rate: number | null) {
  if (rate === null) return 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
  if (rate >= 0.9) return 'bg-green-600 text-white'
  if (rate >= 0.6) return 'bg-amber-500 text-white'
  return 'bg-red-600 text-white'
}

export default function EgeSubjectScreen() {
  const id = useParams().id as EgeSubjectId
  const [params] = useSearchParams()
  const s = EGE[id]
  const mocks = useLiveQuery(() => db.egeMocks.where('subject').equals(id).toArray(), [id])
  const practice = useLiveQuery(() => db.egePractice.where('subject').equals(id).toArray(), [id])
  const goal = useLiveQuery(() => db.egeGoals.get(id), [id])
  const [task, setTask] = useState<number>(Number(params.get('task')) || 0)
  const [mockOpen, setMockOpen] = useState(false)
  const bank = useBankAvailable(id)
  if (!s) return <p>Нет такого предмета.</p>
  if (!mocks || !practice || !goal) return null
  const today = todayISO()
  const stats = taskStats(id, mocks, practice, today)
  const weak = weakTasks(id, stats, 5)
  const sorted = [...mocks].sort((a, b) => b.date.localeCompare(a.date))
  const need = primaryFor(id, goal.target)

  return (
    <>
      <Link to="/ege" className="text-sm text-blue-700 underline dark:text-blue-400">← ЕГЭ</Link>
      <h1 className="mb-3 mt-1 text-[1.45rem]">{s.name}</h1>

      <div className={`mb-3 grid gap-2 ${bank && id !== 'rus' ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {bank && (
          <Link to={`/ege/${id}/drill${weak[0] ? `?n=${weak[0].n}` : ''}`} className="rounded-2xl bg-blue-700 p-3.5 text-white">
            <span className="block font-bold">✍️ Решать задания</span>
            <span className="block text-xs opacity-80">{weak[0] ? `Начнём с №${weak[0].n}` : 'Банк с решениями'}</span>
          </Link>
        )}
        {id !== 'rus' && (
          <Link to={`/academy/ege-mock?s=${id}`} className="rounded-2xl bg-slate-900 p-3.5 text-white dark:ring-1 dark:ring-slate-800">
            <span className="block font-bold">⏱️ Экспресс-пробник</span>
            <span className="block text-xs text-neon">Первая часть на время</span>
          </Link>
        )}
      </div>

      {task > 0 && <PracticeForm subject={id} task={task} onDone={() => setTask(0)} />}

      <details className="mb-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <summary className="cursor-pointer font-semibold">🎯 Цель {goal.target} · {need === null ? 'выше шкалы' : `нужно ${need} из ${maxPrimary(id)} первичных`}</summary>
        <div className="mt-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">Цель, баллов
            <input type="number" min={0} max={100} className={`${input} w-full`} value={goal.target}
              onChange={(e) => db.egeGoals.update(id, { target: Math.max(0, Math.min(100, Number(e.target.value))) })} />
          </label>
          <label className="text-sm">Дата экзамена
            <input type="date" className={`${input} w-full`} value={goal.examDate ?? ''}
              onChange={(e) => db.egeGoals.update(id, { examDate: e.target.value || null })} />
          </label>
        </div>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {need === null ? 'Цель выше шкалы.' : `Для ${goal.target} нужно ${need} из ${maxPrimary(id)} первичных.`} Расписание ЕГЭ-2027 ещё не опубликовано: впиши дату, когда появится.
        </p>
        </div>
      </details>

      <Card title="Слабые номера">
        {weak.length === 0 ? <p className="text-sm">Все номера на 90%+ 🎉</p> : (
          <ul className="space-y-2">
            {weak.map((w) => (
              <li key={w.n} className="flex items-center justify-between gap-2">
                <span className={`w-11 shrink-0 rounded-md py-0.5 text-center text-xs font-bold ${rateColor(w.rate)}`}>{w.rate === null ? 'нет' : `${Math.round(w.rate * 100)}%`}</span>
                <span className="min-w-0 flex-1 truncate text-sm">№{w.n}. {w.title}</span>
                {bank
                  ? <Link to={`/ege/${id}/drill?n=${w.n}`} className="shrink-0 text-sm font-semibold text-blue-700 dark:text-blue-400">Решать →</Link>
                  : <button type="button" className="shrink-0 text-sm font-semibold text-blue-700 dark:text-blue-400" onClick={() => { setTask(w.n); window.scrollTo(0, 0) }}>Отметить</button>}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm">Где брать задачи: {s.bank.map((b, i) => (
          <span key={b.url}>{i > 0 && ', '}<a href={b.url} target="_blank" rel="noreferrer" className="text-blue-700 underline dark:text-blue-400">{b.title}</a></span>
        ))}.</p>
      </Card>

      <Card title="Все номера">
                <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-9">
          {stats.map((x) => (
            <button key={x.n} type="button" title={`${x.title}: ${x.rate === null ? 'нет данных' : Math.round(x.rate * 100) + '%'}`}
              onClick={() => { setTask(x.n); window.scrollTo(0, 0) }}
              className={`rounded-lg py-2 text-center text-sm font-semibold ${rateColor(x.rate)}`}>
              {x.n}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Нажми на номер, чтобы отметить отработку. Красный — меньше 60%, жёлтый — 60–89%, зелёный — 90%+.</p>
      </Card>

      <Card title="Пробники">
        {mockOpen ? <MockForm subject={id} onDone={() => setMockOpen(false)} />
          : <button type="button" className={`${btn} w-full`} onClick={() => setMockOpen(true)}>Внести пробник</button>}
        <ul className="mt-3 space-y-1">
          {sorted.map((m) => {
            const p = primaryScore(id, m.scores)
            const t = testScore(id, p)
            return (
              <li key={m.id} className="flex justify-between gap-2 text-sm">
                <span>{m.date}{m.note ? ` · ${m.note}` : ''}</span>
                <span className="shrink-0"><b>{t.exact ? '' : '≈'}{t.score}</b> ({p} перв.)
                  <button type="button" aria-label="Удалить пробник" className="ml-2 text-red-700 dark:text-red-400"
                    onClick={() => { if (confirm('Удалить этот пробник?')) db.egeMocks.delete(m.id) }}>✕</button>
                </span>
              </li>
            )
          })}
        </ul>
        <p className="mt-2 text-xs text-slate-500">{s.scaleNote}</p>
      </Card>
    </>
  )
}

function PracticeForm({ subject, task, onDone }: { subject: EgeSubjectId; task: number; onDone: () => void }) {
  const t = EGE[subject].tasks[task - 1]
  const [total, setTotal] = useState(5)
  const [correct, setCorrect] = useState(0)
  const save = async () => {
    await db.egePractice.add({ id: newId(), subject, task, date: todayISO(), total, correct: Math.min(correct, total) })
    await markActivity('practiced')
    onDone()
  }
  return (
    <section className="mb-4 rounded-2xl bg-blue-50 p-4 ring-1 ring-blue-200 dark:bg-blue-950 dark:ring-blue-900">
      <h2 className="mb-1 text-lg font-semibold">Отработка №{task}. {t.title}</h2>
      <p className="mb-3 text-sm">Реши подряд несколько задач этого номера и отметь результат.</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-sm">Решил задач<input type="number" min={1} className={`${input} w-full`} value={total} onChange={(e) => setTotal(Math.max(1, Number(e.target.value)))} /></label>
        <label className="text-sm">Из них верно<input type="number" min={0} max={total} className={`${input} w-full`} value={correct} onChange={(e) => setCorrect(Math.max(0, Number(e.target.value)))} /></label>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" className={btn} onClick={save}>Сохранить</button>
        <button type="button" className="rounded-xl bg-slate-200 px-4 py-3 font-semibold dark:bg-slate-800" onClick={onDone}>Отмена</button>
      </div>
    </section>
  )
}

function MockForm({ subject, onDone }: { subject: EgeSubjectId; onDone: () => void }) {
  const s = EGE[subject]
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [scores, setScores] = useState<Record<number, number>>({})
  const p = primaryScore(subject, scores)
  const t = testScore(subject, p)
  const save = async () => {
    await db.egeMocks.add({ id: newId(), subject, date, scores: Object.fromEntries(s.tasks.map((x) => [x.n, scores[x.n] ?? 0])), note: note.trim() })
    await markActivity('practiced')
    onDone()
  }
  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <label className="text-sm">Дата<input type="date" className={`${input} w-full`} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="text-sm">Заметка<input className={`${input} w-full`} placeholder="Вариант 3" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      </div>
      <p className="mb-2 text-sm">Баллы по номерам (у однобалльных просто нажимай: верно / неверно):</p>
      <ul className="space-y-1">
        {s.tasks.map((x) => (
          <li key={x.n} className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-sm">№{x.n}. {x.title}</span>
            {x.max === 1 ? (
              <button type="button" aria-label={`Задание ${x.n}`}
                className={`w-20 shrink-0 rounded-lg py-1.5 text-sm font-semibold ${scores[x.n] ? 'bg-green-600 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}
                onClick={() => setScores({ ...scores, [x.n]: scores[x.n] ? 0 : 1 })}>
                {scores[x.n] ? '✓ 1' : '0'}
              </button>
            ) : (
              <select aria-label={`Задание ${x.n}`} className={`${input} w-20 shrink-0 py-1.5`} value={scores[x.n] ?? 0}
                onChange={(e) => setScores({ ...scores, [x.n]: Number(e.target.value) })}>
                {Array.from({ length: x.max + 1 }, (_, i) => <option key={i} value={i}>{i} из {x.max}</option>)}
              </select>
            )}
          </li>
        ))}
      </ul>
      <p className="my-3 text-lg">Итого: <b>{p}</b> первичных → <b>{t.exact ? '' : '≈'}{t.score}</b> тестовых</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={btn} onClick={save}>Сохранить</button>
        <button type="button" className="rounded-xl bg-slate-200 px-4 py-3 font-semibold dark:bg-slate-800" onClick={onDone}>Отмена</button>
      </div>
    </div>
  )
}
