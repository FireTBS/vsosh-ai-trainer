// Логика и смекалка: задача дня и архив. Можно ввести ответ или открыть его и оценить себя честно.
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { db } from '../../db/db'
import { todayISO } from '../../lib/dates'
import { XP } from '../../lib/academy'
import { useAcademyData } from '../../lib/useAcademy'
import { LOGIC, checkLogic, puzzleOfDay, type LogicPuzzle } from '../../data/academy/logic'
import Md from '../../components/Md'
import { markActivity } from '../../db/actions'

function Puzzle({ p, solved }: { p: LogicPuzzle; solved?: { ok: boolean; hint: boolean } }) {
  const [hint, setHint] = useState(false)
  const [text, setText] = useState('')
  const [shown, setShown] = useState(!!solved)
  const [verdict, setVerdict] = useState<boolean | null>(solved ? solved.ok : null)
  const [wrong, setWrong] = useState(0)

  const save = async (ok: boolean) => {
    setVerdict(ok)
    setShown(true)
    await db.logicSolved.put({ id: p.id, date: todayISO(), ok, hint })
    await markActivity('practiced')
  }
  const submit = () => {
    if (!text.trim()) return
    if (checkLogic(p, text)) save(true)
    else setWrong((w) => w + 1)
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-400">{p.kind}</p>
      <Md text={p.q} className="text-[17px]" />
      {hint && !shown && <p className="mt-3 rounded-xl bg-violet-50 p-3 text-sm text-violet-900 dark:bg-violet-950 dark:text-violet-200">💡 {p.hint}</p>}

      {!shown && (
        <>
          {p.accept.length > 0 && (
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); submit() }}>
              <input aria-label="Ответ" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" placeholder="Твой ответ"
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-3 text-lg dark:border-slate-700 dark:bg-slate-800" />
              <button type="submit" disabled={!text.trim()} className="rounded-xl bg-violet-700 px-4 font-semibold text-white disabled:opacity-40">OK</button>
            </form>
          )}
          {wrong > 0 && <p className="mt-2 text-sm text-red-700 dark:text-red-400">Пока не то{wrong > 1 ? ` (попыток: ${wrong})` : ''}. Подумай ещё или возьми подсказку.</p>}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setHint(true)} disabled={hint} className="rounded-xl py-3 font-semibold ring-1 ring-slate-300 disabled:opacity-40 dark:ring-slate-700">💡 Подсказка</button>
            <button type="button" onClick={() => setShown(true)} className="rounded-xl py-3 font-semibold ring-1 ring-slate-300 dark:ring-slate-700">👁 Ответ</button>
          </div>
          <p className="mt-2 text-xs text-slate-500">Без подсказки +{XP.logic} опыта, с подсказкой +{XP.logicHint}.</p>
        </>
      )}

      {shown && (
        <div className="mt-4">
          <p className={`rounded-xl p-3 font-semibold ${verdict === true ? 'bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-300' : 'bg-slate-100 dark:bg-slate-800'}`}>
            {verdict === true ? '✓ ' : ''}Ответ: {p.a}
          </p>
          <div className="mt-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="mb-1 text-sm font-bold text-slate-500">Разбор</p>
            <Md text={p.why} />
          </div>
          {verdict === null && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => save(true)} className="rounded-xl bg-green-700 py-3 font-semibold text-white">Я так и думал</button>
              <button type="button" onClick={() => save(false)} className="rounded-xl py-3 font-semibold ring-1 ring-slate-300 dark:ring-slate-700">Не догадался</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function LogicScreen() {
  const data = useAcademyData()
  const [params, setParams] = useSearchParams()
  if (!data) return null
  const today = todayISO()
  const daily = puzzleOfDay(today)
  const pick = params.get('p')
  const current = LOGIC.find((p) => p.id === pick) ?? daily
  const solvedMap = new Map(data.logic.map((l) => [l.id, l]))
  const doneCount = data.logic.filter((l) => l.ok).length
  return (
    <>
      <Link to="/academy" className="text-sm text-blue-700 underline dark:text-blue-400">← Академия</Link>
      <h1 className="mb-1 mt-1 text-2xl font-bold">🧩 Логика и смекалка</h1>
      <p className="mb-4 text-slate-600 dark:text-slate-400">{current === daily ? 'Задача дня' : 'Задача из архива'} · решено {doneCount} из {LOGIC.length}</p>
      <Puzzle key={current.id} p={current} solved={solvedMap.get(current.id)} />
      {current !== daily && <button type="button" onClick={() => setParams({})} className="mt-3 w-full rounded-xl py-3 font-semibold ring-1 ring-slate-300 dark:ring-slate-700">← К задаче дня</button>}

      <h2 className="mb-2 mt-6 text-lg font-bold">Архив</h2>
      <ul className="grid grid-cols-1 gap-1.5">
        {LOGIC.map((p) => {
          const s = solvedMap.get(p.id)
          return (
            <li key={p.id}>
              <button type="button" onClick={() => { setParams({ p: p.id }); window.scrollTo({ top: 0 }) }}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm ring-1 ring-slate-200 dark:ring-slate-800 ${p.id === current.id ? 'bg-violet-50 dark:bg-violet-950' : 'bg-white dark:bg-slate-900'}`}>
                <span className="w-5 shrink-0">{s ? (s.ok ? '✅' : '👁') : '⬜'}</span>
                <span className="w-24 shrink-0 text-xs text-slate-500">{p.kind}</span>
                <span className="min-w-0 flex-1 truncate">{p.q.replace(/[*$\\]/g, '')}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
