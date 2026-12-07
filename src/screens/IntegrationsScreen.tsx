// Интеграции: Codeforces, выгрузка для Google Таблиц, портфолио для GitHub.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../db/db'
import Card from '../components/Card'
import { saveFile } from '../lib/native'
import { todayISO } from '../lib/dates'
import { tourHistory } from '../lib/tour'
import { QUIZ_TOPICS } from '../data/academy/topics'
import { COMPS, METRIC_NAME, lowerBetter, medalOf } from '../data/academy/arena'
import {
  cfProblems, cfRecommend, cfStats, cfSubmissions, cfUser, dailyCSV, portfolioMd, problemUrl,
  type CfProblem, type CfStats, type CfUser,
} from '../lib/integrations'

const btn = 'w-full rounded-xl px-4 py-3 font-semibold'
const input = 'w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800'
const ls = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k) ?? ''; localStorage.setItem(k, v) } catch { /* нет хранилища */ } return '' }
const MEDAL = ['', '🥉', '🥈', '🥇']

export default function IntegrationsScreen() {
  return (
    <>
      <Link to="/more" className="text-sm text-blue-700 underline dark:text-blue-400">← Ещё</Link>
      <h1 className="mb-1 mt-1 text-2xl font-bold">🔌 Интеграции</h1>
      <p className="mb-4 text-slate-600 dark:text-slate-400">Связь с внешними сервисами без регистрации и без своего сервера: данные остаются на телефоне, наружу уходит только то, что ты сам выгрузил.</p>
      <Codeforces />
      <Sheets />
      <Portfolio />
    </>
  )
}

interface CfData { user: CfUser; st: CfStats; rec: CfProblem[]; at: string }

function Codeforces() {
  const [handle, setHandle] = useState(() => ls('cf-handle'))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [data, setData] = useState<CfData | null>(null)
  const load = async () => {
    const h = handle.trim()
    if (!h) return
    setBusy(true); setErr('')
    try {
      const [user, subs, problems] = await Promise.all([cfUser(h), cfSubmissions(h), cfProblems()])
      const st = cfStats(subs)
      const rec = cfRecommend(problems, st, user.rating ?? 1000)
      ls('cf-handle', h)
      ls('cf-summary', JSON.stringify({ handle: user.handle, rating: user.rating, maxRating: user.maxRating, solved: st.solved }))
      setData({ user, st, rec, at: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) })
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally { setBusy(false) }
  }
  const maxR = data ? Math.max(1, ...data.st.byRating.map((x) => x[1])) : 1
  return (
    <Card title="🏆 Codeforces">
      <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">Алгоритмы нужны и на ВсОШ по ИИ, и в КЕГЭ 24–27. Введи свой хэндл: покажу рейтинг, сколько решено по сложности и темам и подберу задачи чуть выше твоего уровня.</p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void load() }}>
        <input aria-label="Хэндл Codeforces" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="хэндл" autoCapitalize="off" autoCorrect="off" className={input} />
        <button type="submit" disabled={busy || !handle.trim()} className="shrink-0 rounded-xl bg-blue-700 px-4 font-semibold text-white disabled:opacity-40">{busy ? '⏳' : 'Загрузить'}</button>
      </form>
      {err && <p className="mt-2 text-sm text-red-700 dark:text-red-400">{err}</p>}
      {data && (
        <div className="mt-3 space-y-3 text-sm">
          <p><a href={`https://codeforces.com/profile/${data.user.handle}`} target="_blank" rel="noreferrer" className="font-bold text-blue-700 underline dark:text-blue-400">{data.user.handle}</a> · {data.user.rank ?? 'без рейтинга'} · рейтинг <b>{data.user.rating ?? '—'}</b> (макс. {data.user.maxRating ?? '—'})</p>
          <p>Решено задач: <b>{data.st.solved}</b> из {data.st.attempted} начатых · за неделю {data.st.lastWeek} · дней с решениями {data.st.days} <span className="text-xs text-slate-500">(обновлено в {data.at})</span></p>
          <div>
            <p className="mb-1 font-semibold">По сложности</p>
            {data.st.byRating.map(([r, n]) => (
              <div key={r} className="flex items-center gap-2 text-xs"><span className="w-10 text-right tabular-nums">{r || '?'}</span><span className="h-3 rounded bg-blue-600" style={{ width: `${(70 * n) / maxR}%` }} /><span>{n}</span></div>
            ))}
          </div>
          {data.st.tags.length > 0 && <p><span className="font-semibold">Темы: </span>{data.st.tags.slice(0, 12).map(([t, n]) => `${t} ${n}`).join(' · ')}</p>}
          <div>
            <p className="mb-1 font-semibold">Задачи на вырост</p>
            <ul className="space-y-1">
              {data.rec.map((p) => (
                <li key={`${p.contestId}${p.index}`}><a href={problemUrl(p)} target="_blank" rel="noreferrer" className="text-blue-700 underline dark:text-blue-400">{p.contestId}{p.index}. {p.name}</a> <span className="text-xs text-slate-500">· {p.rating} · {p.tags.slice(0, 3).join(', ')}</span></li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-slate-500">Подбор: рейтинг от твоего до +300, в первую очередь темы, где у тебя меньше 10 решённых.</p>
          </div>
        </div>
      )}
    </Card>
  )
}

function Sheets() {
  const [msg, setMsg] = useState('')
  const exportDaily = async () => {
    const csv = dailyCSV(await db.timeLog.toArray(), await db.quizAnswers.toArray(), await db.egePractice.toArray(), await db.codeSolutions.toArray())
    await saveFile(`progress-${todayISO()}.csv`, '﻿' + csv, 'text/csv')
    setMsg(`Готово: ${csv.split('\n').length - 1} дней.`)
  }
  return (
    <Card title="📊 Google Таблицы">
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">Таблица по дням: часы олимпиады и ЕГЭ, вопросы и точность, задачи с кодом, задания ЕГЭ. В Google Таблицах: «Файл → Импорт → Загрузить», затем вставка → диаграмма, и виден рост по неделям.</p>
      <button type="button" onClick={exportDaily} className={`${btn} bg-blue-700 text-white`}>Скачать CSV по дням</button>
      {msg && <p className="mt-2 text-sm text-green-700 dark:text-green-400">{msg}</p>}
    </Card>
  )
}

function Portfolio() {
  const [name, setName] = useState(() => ls('portfolio-name'))
  const [text, setText] = useState('')
  const build = async () => {
    ls('portfolio-name', name)
    const time = await db.timeLog.toArray()
    const hours = { olymp: 0, ege: 0 }
    for (const t of time) hours[t.track] += t.minutes / 60
    const arena = COMPS.flatMap((c) => {
      let a: { score: number }[] = []
      try { a = JSON.parse(localStorage.getItem(`arena-${c.id}`) ?? '[]') } catch { /* нет данных */ }
      if (!a.length) return []
      const best = a.reduce((b, x) => (lowerBetter(c.metric) ? Math.min(b, x.score) : Math.max(b, x.score)), a[0].score)
      return [{ title: c.title, metric: METRIC_NAME[c.metric], best, medal: MEDAL[medalOf(c, best)] }]
    })
    let cf: { handle: string; rating?: number; maxRating?: number; solved: number } | undefined
    try { cf = JSON.parse(ls('cf-summary')) } catch { cf = undefined }
    const { CODE_TASKS } = await import('../data/academy/codeTasks')
    const md = portfolioMd({
      name: name.trim() || 'Ученик', today: todayISO(),
      certs: await db.certificates.toArray(), topicTitle: (id) => QUIZ_TOPICS.find((t) => t.id === id)?.title ?? id,
      codes: await db.codeSolutions.toArray(), codeTitle: (id) => CODE_TASKS.find((t) => t.id === id)?.title ?? id,
      answers: await db.quizAnswers.toArray(), hours, tours: tourHistory(), arena, cf,
    })
    setText(md)
    await saveFile('README.md', md, 'text/markdown')
  }
  return (
    <Card title="🐙 Портфолио для GitHub">
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">README.md с твоими сертификатами, решёнными задачами, результатами Арены, туров и Codeforces. Положи его в репозиторий-профиль (репозиторий с именем как у аккаунта): он покажется на странице профиля. Пригодится для портфолио при поступлении.</p>
      <input aria-label="Имя в портфолио" value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя и фамилия" className={`${input} mb-2`} />
      <button type="button" onClick={build} className={`${btn} bg-blue-700 text-white`}>Собрать README.md</button>
      {text && <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-800">{text}</pre>}
    </Card>
  )
}
