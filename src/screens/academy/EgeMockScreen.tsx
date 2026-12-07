// Экспресс-пробник ЕГЭ: первая часть на время по номерам из тренажёров, ответы в конце, итог идёт в статистику номеров.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { db, newId } from '../../db/db'
import { todayISO } from '../../lib/dates'
import { EGE } from '../../data/ege'
import type { Question } from '../../lib/academy'
import { useBank } from '../../lib/useAcademy'
import { MOCK_MAP, MOCK_MINUTES, buildMock, getMock, mockHistory, pushMockHistory, scoreMock, setMock, type MockState, type MockSubject } from '../../lib/egeMock'
import { fmtLeft, useClock } from './TourScreen'
import Md from '../../components/Md'
import { markActivity } from '../../db/actions'
import Neiry from '../../components/Neiry'

const back = 'text-sm text-blue-700 underline dark:text-blue-400'
const card = 'rounded-2xl bg-white p-3.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'
const SUBJ: Record<MockSubject, string> = { math: '📐 Профильная математика', inf: '💾 Информатика' }

function useMock() {
  const [m, setM] = useState<MockState | null>(getMock)
  useEffect(() => {
    const f = () => setM(getMock())
    window.addEventListener('ege-mock-change', f)
    return () => window.removeEventListener('ege-mock-change', f)
  }, [])
  return m
}

export default function EgeMockScreen() {
  const m = useMock()
  const bank = useBank()
  if (!bank) return <p className="py-10 text-center text-slate-500">Загружаю…</p>
  if (!m) return <Setup bank={bank} />
  if (m.finishedAt) return <Results m={m} bank={bank} />
  return <Running m={m} bank={bank} />
}

function Setup({ bank }: { bank: Question[] }) {
  const [params] = useSearchParams()
  const [s, setS] = useState<MockSubject>(params.get('s') === 'inf' ? 'inf' : 'math')
  const hist = mockHistory()
  const nums = MOCK_MAP[s].map((x) => x.n)
  return (
    <>
      <Link to="/academy" className={back}>← Академия</Link>
      <h1 className="mb-1 mt-1 text-[1.45rem]">⏱️ Экспресс-пробник ЕГЭ</h1>
      <p className="mb-4 text-slate-600 dark:text-slate-400">Короткая часть с ответом на время, как на экзамене: по одной задаче на номер, каждый раз новые числа. Ответы и разборы покажу в конце, а результат по номерам попадёт в статистику предмета.</p>
      <section className={card}>
        <div className="grid grid-cols-2 gap-2">
          {(['math', 'inf'] as const).map((x) => (
            <button key={x} type="button" onClick={() => setS(x)} className={`rounded-xl px-2 py-3 text-sm font-semibold ring-1 ${s === x ? 'bg-blue-700 text-white ring-blue-700' : 'ring-slate-300 dark:ring-slate-700'}`}>{SUBJ[x]}</button>
          ))}
        </div>
        <p className="mt-3 text-sm">Номера: <b>{nums.join(', ')}</b> · {MOCK_MINUTES[s]} мин</p>
        <p className="mt-1 text-xs text-slate-500">{s === 'math' ? 'Задания 13–15 и 17–19 с развёрнутым решением сюда не входят: их проверяю я по фото решения. Задача 16 здесь только с ответом.' : 'Задачи на программирование (17, 24–27) решай в разделе «Задачи с кодом», остальные номера — в банке ЕГЭ.'}</p>
        <button type="button" onClick={() => setMock({ subject: s, startedAt: Date.now(), minutes: MOCK_MINUTES[s], items: buildMock(bank, s), answers: {} })}
          className="mt-4 w-full rounded-2xl bg-blue-700 py-3 font-bold text-white">▶ Начать</button>
      </section>
      {hist.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-2 text-lg font-bold">Прошлые пробники</h2>
          <ul className="space-y-2">
            {hist.slice(0, 20).map((h, i) => (
              <li key={i} className={`${card} flex items-center justify-between`}>
                <span>{SUBJ[h.subject]}<span className="block text-xs text-slate-500">{h.date.split('-').reverse().join('.')} · {h.usedMin} мин{h.wrong.length ? ` · ошибки в №${h.wrong.join(', ')}` : ' · без ошибок'}</span></span>
                <b className="text-lg">{h.got}/{h.max}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

function Running({ m, bank }: { m: MockState; bank: Question[] }) {
  const now = useClock(true)
  const left = m.startedAt + m.minutes * 60_000 - now
  const byId = useMemo(() => new Map(bank.map((q) => [q.id, q])), [bank])
  const [confirm, setConfirm] = useState(false)
  const finishing = useRef(false)
  const finish = async () => {
    if (finishing.current) return
    finishing.current = true
    const cur = getMock() ?? m
    const done = { ...cur, finishedAt: Date.now() }
    const r = scoreMock(done, bank)
    const today = todayISO()
    pushMockHistory({ subject: m.subject, date: today, got: r.got, max: r.max, usedMin: Math.round((done.finishedAt - m.startedAt) / 60_000), wrong: r.per.filter((p) => !p.ok).map((p) => p.n) })
    // в статистику номеров предмета: каждая задача — одна попытка отработки
    for (const p of r.per) await db.egePractice.add({ id: newId(), subject: m.subject, task: p.n, date: today, total: 1, correct: p.ok ? 1 : 0 })
    await markActivity('practiced', db, today)
    setMock(done)
  }
  useEffect(() => { if (left <= 0) void finish() })
  const answered = m.items.filter((it) => (m.answers[it.qid] ?? '').trim()).length
  return (
    <>
      <div className="sticky top-0 z-10 -mx-4 mb-3 flex items-center justify-between bg-emerald-700 px-4 py-3 text-white">
        <span className="font-semibold">⏱️ {EGE[m.subject].short} · {answered}/{m.items.length}</span>
        <span className={`text-2xl font-extrabold tabular-nums ${left < 10 * 60_000 ? 'text-amber-300' : ''}`}>{fmtLeft(left)}</span>
      </div>
      <div className="space-y-3">
        {m.items.map((it) => {
          const q = byId.get(it.qid)
          if (!q) return null
          return (
            <section key={it.qid} className={card}>
              <p className="mb-1 text-xs font-bold text-slate-500">Задание {it.n} · {EGE[m.subject].tasks[it.n - 1]?.title}</p>
              <Md text={q.q} className="text-[16px]" />
              <input aria-label={`Ответ на задание ${it.n}`} defaultValue={m.answers[it.qid] ?? ''} autoComplete="off" inputMode="decimal" placeholder="Ответ"
                onChange={(e) => { const cur = getMock(); if (cur) setMock({ ...cur, answers: { ...cur.answers, [it.qid]: e.target.value } }) }}
                className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2 text-lg dark:border-slate-700 dark:bg-slate-800" />
            </section>
          )
        })}
      </div>
      <p className="mt-3 text-xs text-slate-500">Десятичную дробь пиши через запятую или точку. Ответы сохраняются сами, таймер идёт, даже если закрыть приложение.</p>
      {confirm
        ? <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" onClick={() => void finish()} className="rounded-2xl bg-red-600 py-4 font-bold text-white">Да, сдать</button><button type="button" onClick={() => setConfirm(false)} className="rounded-2xl py-4 font-bold ring-1 ring-slate-300 dark:ring-slate-700">Продолжить</button></div>
        : <button type="button" onClick={() => setConfirm(true)} className="mt-4 w-full rounded-2xl bg-emerald-700 py-4 font-bold text-white">Сдать работу</button>}
    </>
  )
}

function Results({ m, bank }: { m: MockState; bank: Question[] }) {
  const r = scoreMock(m, bank)
  const byId = new Map(bank.map((q) => [q.id, q]))
  const used = Math.round(((m.finishedAt ?? Date.now()) - m.startedAt) / 60_000)
  return (
    <>
      <div className="py-4 text-center">
        <Neiry mood={r.got === r.max ? 'fire' : r.got >= r.max * 0.8 ? 'happy' : 'think'} size={88} className="mx-auto" />
        <h1 className="mt-2 text-3xl font-extrabold">{r.got} / {r.max}</h1>
        <p className="text-slate-600 dark:text-slate-400">{EGE[m.subject].name} · {used} из {m.minutes} мин</p>
        <p className="mt-1 text-xs text-slate-500">Первичные баллы только за номера этого пробника, это не прогноз итогового балла.</p>
      </div>
      <div className="space-y-2">
        {r.per.map((p) => {
          const q = byId.get(p.qid)
          if (!q) return null
          return (
            <details key={p.qid} className={`${card} ${p.ok ? '' : 'ring-red-300 dark:ring-red-900'}`}>
              <summary className="cursor-pointer font-semibold">{p.ok ? '✅' : '❌'} Задание {p.n} · {EGE[m.subject].tasks[p.n - 1]?.title}</summary>
              <Md text={q.q} className="mt-2" />
              {!p.ok && <p className="mt-2 text-sm">Твой ответ: <b>{p.given?.trim() || '—'}</b></p>}
              <p className="mt-1 text-sm">Правильно: <b>{Array.isArray(q.ans) ? q.ans[0].replace('.', ',') : q.opts?.[q.ans]}</b></p>
              <div className="mt-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><Md text={q.why} /></div>
              {!p.ok && <Link to={`/ege/${m.subject}/drill?n=${p.n}`} className="mt-2 inline-block text-sm font-semibold text-blue-700 underline dark:text-blue-400">Отработать номер {p.n}</Link>}
            </details>
          )
        })}
      </div>
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" onClick={() => setMock(null)} className="rounded-2xl bg-blue-700 py-3 font-bold text-white">Новый пробник</button>
        <Link to={`/ege/${m.subject}`} className="rounded-2xl py-3 text-center font-semibold ring-1 ring-slate-300 dark:ring-slate-700">Статистика по номерам</Link>
      </div>
    </>
  )
}
