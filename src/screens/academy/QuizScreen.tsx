// Сессия квиза: разминка (адаптивная), тренировка темы, повторение ошибок, экзамен на сертификат.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { db, newId } from '../../db/db'
import { todayISO } from '../../lib/dates'
import {
  EXAM_SIZE, LEVEL_ICON, LEVEL_NAME, XP, checkAnswer, examPassed, examQuestions, nextCard, pickQuestions,
  type Level, type Question,
} from '../../lib/academy'
import { loadBank } from '../../lib/useAcademy'
import { QUIZ_TOPICS } from '../../data/academy/topics'
import Md, { Code } from '../../components/Md'
import { markActivity } from '../../db/actions'
import { startTimer } from '../../components/TimeCard'
import AiHelp from '../../components/AiHelp'
import MistakeBox from '../../components/MistakeBox'
import Terms from '../../components/Terms'
import Neiry from '../../components/Neiry'

type Mode = 'warmup' | 'topic' | 'exam' | 'review'

function shuffleOpts(q: Question): { order: number[] } {
  const order = q.opts ? q.opts.map((_, i) => i) : []
  if (!q.fixed) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
  return { order }
}

export default function QuizScreen() {
  const [params] = useSearchParams()
  const mode = (params.get('mode') ?? 'warmup') as Mode
  const topic = params.get('topic') ?? undefined
  const level = (Number(params.get('level')) || 1) as Level
  const pool = params.get('pool')
  const size = Number(params.get('n')) || (mode === 'exam' ? EXAM_SIZE : 10)
  const [qs, setQs] = useState<Question[] | null>(null)
  const [i, setI] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const [round, setRound] = useState(0)
  const bankRef = useRef<Question[]>([])
  const [similar, setSimilar] = useState<Set<string>>(new Set())

  useEffect(() => {
    let live = true
    ;(async () => {
      const bank = await loadBank()
      bankRef.current = bank
      const today = todayISO()
      let list: Question[]
      if (mode === 'exam' && topic) list = examQuestions(bank, topic, level)
      else {
        const [answers, cards] = await Promise.all([db.quizAnswers.toArray(), db.quizCards.toArray()])
        if (mode === 'review') {
          const byId = new Map(bank.map((q) => [q.id, q]))
          list = cards.filter((c) => c.due <= today && byId.has(c.qid)).sort((a, b) => a.box - b.box).slice(0, size).map((c) => byId.get(c.qid)!)
        } else list = pickQuestions({ questions: pool === 'vsosh' ? bank.filter((q) => !q.topic.startsWith('ege-')) : bank, answers, cards, today, n: size, topic })
      }
      if (live) setQs(list)
      // учёба в Академии — это олимпиадное время
      const running = await db.timeLog.filter((e) => e.endedAt === null).first()
      if (!running) await startTimer('olymp')
    })()
    return () => { live = false }
  }, [mode, topic, level, size, round, pool])

  if (!qs) return <p className="py-10 text-center text-slate-500">Подбираю вопросы…</p>
  if (!qs.length) {
    return (
      <div className="py-10 text-center">
        <p className="mb-4">{mode === 'review' ? 'Повторять сегодня нечего — все ошибки повторены 🎉' : 'Вопросов пока нет.'}</p>
        <Link to="/academy" className="rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white">В Академию</Link>
      </div>
    )
  }
  if (i >= qs.length) return <Summary mode={mode} topic={topic} level={level} qs={qs} results={results} onAgain={() => { setQs(null); setI(0); setResults([]); setRound((r) => r + 1) }} />

  const title = mode === 'exam' ? `Экзамен: ${QUIZ_TOPICS.find((t) => t.id === topic)?.title} · ${LEVEL_NAME[level]}` : mode === 'review' ? 'Повторение ошибок' : mode === 'topic' ? QUIZ_TOPICS.find((t) => t.id === topic)?.title ?? 'Тема' : pool === 'vsosh' ? 'Разминка ВсОШ' : 'Разминка'
  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2">
        <Link to="/academy" aria-label="Выйти" className="text-2xl text-slate-500">✕</Link>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${(i / qs.length) * 100}%` }} />
        </div>
        <span className="text-sm tabular-nums text-slate-500">{i + 1}/{qs.length}</span>
      </div>
      {mode !== 'topic' && <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{title}</p>}
      {similar.has(qs[i].id) && <p className="mb-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">🔁 Похожая задача на ту, где была ошибка: закрепим</p>}
      <QuestionCard key={qs[i].id + i} q={qs[i]} mode={mode} onDone={(ok) => {
        // после ошибки в тренажёре сразу даём такую же задачу с другими числами
        if (!ok && mode !== 'exam' && qs[i].id.startsWith('gen-')) {
          const kind = qs[i].id.replace(/-\d+$/, '-')
          const used = new Set(qs.map((x) => x.id))
          const pool = bankRef.current.filter((x) => x.id.startsWith(kind) && /^\d+$/.test(x.id.slice(kind.length)) && !used.has(x.id))
          if (pool.length) {
            const nq = pool[Math.floor(Math.random() * pool.length)]
            setQs([...qs.slice(0, i + 1), nq, ...qs.slice(i + 1)])
            setSimilar((s) => new Set(s).add(nq.id))
          }
        }
        setResults((r) => [...r, ok]); setI((x) => x + 1); window.scrollTo({ top: 0 })
      }} />
    </>
  )
}

function QuestionCard({ q, mode, onDone }: { q: Question; mode: Mode; onDone: (ok: boolean) => void }) {
  const { order } = useMemo(() => shuffleOpts(q), [q])
  const [picked, setPicked] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [ok, setOk] = useState<boolean | null>(null)
  const started = useRef(Date.now())
  const topic = QUIZ_TOPICS.find((t) => t.id === q.topic)
  const exam = mode === 'exam'

  const answer = async (given: number | string) => {
    if (ok !== null) return
    const good = checkAnswer(q, given)
    setOk(good)
    const today = todayISO()
    await db.quizAnswers.add({ id: newId(), qid: q.id, topic: q.topic, level: q.level, date: today, at: new Date().toISOString(), ok: good, mode, sec: Math.round((Date.now() - started.current) / 1000) })
    const card = await db.quizCards.get(q.id)
    const next = nextCard(card, q, good, today)
    if (next) await db.quizCards.put(next)
    else if (card) await db.quizCards.delete(q.id)
    await markActivity('practiced', db, today)
    // на экзамене сразу дальше, без разбора
    if (exam) setTimeout(() => onDone(good), 250)
  }

  const correctText = typeof q.ans === 'number' ? q.opts![q.ans] : q.ans[0].replace(/^(-?\d+)\.(\d+)$/, '$1,$2')
  return (
    <div>
      <p className="mb-1 text-xs text-slate-500">{topic?.icon} {topic?.title} · {LEVEL_ICON[q.level]} {LEVEL_NAME[q.level]}{q.id.startsWith('gen-') ? ' · 🔁 тренажёр' : ''}</p>
      <Md text={q.q} className="text-[1.0625rem] font-medium leading-snug" />
      {q.code && <Code code={q.code} />}
      {!exam && <Terms text={`${q.q}\n${q.code ?? ''}\n${(q.opts ?? []).join('\n')}`} className="mt-2" />}

      {q.opts ? (
        <div className="mt-3 grid gap-2">
          {order.map((k) => {
            const isPicked = picked === k
            const isRight = typeof q.ans === 'number' && k === q.ans
            const state = ok === null || exam ? (isPicked ? 'ring-2 ring-blue-600' : '') : isRight ? 'bg-green-50 ring-2 ring-green-600 dark:bg-green-950' : isPicked ? 'bg-red-50 ring-2 ring-red-600 dark:bg-red-950' : 'opacity-60'
            return (
              <button key={k} type="button" disabled={ok !== null} onClick={() => { setPicked(k); answer(k) }}
                className={`min-h-12 rounded-xl bg-white px-4 py-3 text-left ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700 ${state}`}>
                {q.opts![k].includes('\n') ? <pre className="whitespace-pre-wrap font-mono text-sm">{q.opts![k]}</pre> : <Md text={q.opts![k]} />}
              </button>
            )
          })}
        </div>
      ) : (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) answer(text) }}>
          <input aria-label="Ответ" value={text} onChange={(e) => setText(e.target.value)} disabled={ok !== null} autoComplete="off" inputMode="text"
            placeholder="Ответ: число, 3/4 или 0,75" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-3 text-lg dark:border-slate-700 dark:bg-slate-800" />
          {ok === null && <button type="submit" disabled={!text.trim()} className="rounded-xl bg-blue-700 px-4 font-semibold text-white disabled:opacity-40">OK</button>}
        </form>
      )}

      {ok !== null && !exam && (
        <div className="mt-4 pb-4">
          {ok && <div className="mb-3 flex items-center gap-2 rounded-xl bg-lime-100 px-3 py-2.5 font-bold text-lime-900 dark:bg-lime-950 dark:text-lime-200">✓ Верно! <span className="ml-auto text-sm font-semibold">+{XP.answer(q.level)} опыта</span></div>}
          {ok
            ? <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><p className="mb-1 text-sm font-bold text-slate-500">Разбор</p><Md text={q.why} /></div>
            : <MistakeBox q={q} given={typeof picked === 'number' ? picked : text} correct={correctText} />}
          <AiHelp mode="explain" build={() => `Вопрос: ${q.q}${q.code ? `\n\`\`\`python\n${q.code}\n\`\`\`` : ''}${q.opts ? `\nВарианты:\n${q.opts.map((o, k) => `${k + 1}) ${o}`).join('\n')}` : ''}\nВерный ответ: ${correctText}\nОтвет ученика: ${typeof picked === 'number' && q.opts ? q.opts[picked] : text} (${ok ? 'верно' : 'неверно'})\nКороткий разбор: ${q.why}`} />
          <div className="sticky bottom-20 mt-4 pt-2">
            <button type="button" onClick={() => onDone(ok)} className="w-full rounded-2xl bg-blue-700 py-3 font-bold text-white">Дальше →</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Summary({ mode, topic, level, qs, results, onAgain }: { mode: Mode; topic?: string; level: Level; qs: Question[]; results: boolean[]; onAgain: () => void }) {
  const right = results.filter(Boolean).length
  const passed = mode === 'exam' && examPassed(right, results.length)
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    if (mode !== 'exam' || !topic || saved) return
    setSaved(true)
    if (passed) {
      db.certificates.get(`${topic}-${level}`).then((old) => {
        if (!old || old.score / old.total < right / results.length) db.certificates.put({ id: `${topic}-${level}`, topic, level, date: todayISO(), score: right, total: results.length })
      })
    }
  }, [mode, topic, level, passed, right, results.length, saved])
  const xp = qs.reduce((a, q, k) => a + (results[k] ? XP.answer(q.level) : 1), 0) + (passed ? XP.cert(level) : 0)
  const t = QUIZ_TOPICS.find((x) => x.id === topic)
  return (
    <div className="py-6 text-center">
      <Neiry mood={mode === 'exam' ? (passed ? 'fire' : 'think') : right === results.length ? 'fire' : right >= results.length * 0.7 ? 'happy' : 'think'} size={88} className="mx-auto" />
      <p className="mt-1 text-sm font-semibold text-slate-500">{mode === 'exam' ? (passed ? `Сертификат ${LEVEL_ICON[level]} твой!` : 'Ещё немного — и сертификат твой') : right === results.length ? 'Идеально! Ни одной ошибки' : right >= results.length * 0.7 ? 'Хорошо! Ошибки вернутся на повторение' : 'Ошибки — это план на завтра. Разберём их'}</p>
      <h1 className="mt-3 text-[1.45rem]">{right} из {results.length}</h1>
      <p className="mt-1 text-slate-600 dark:text-slate-400">+{xp} опыта</p>
      {mode === 'exam' && (
        <p className={`mx-auto mt-4 max-w-sm rounded-2xl p-4 font-semibold ${passed ? 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200' : 'bg-slate-100 dark:bg-slate-800'}`}>
          {passed ? `Сертификат «${t?.title}: ${LEVEL_NAME[level]}» получен!` : `Для сертификата нужно 80% (${Math.ceil(results.length * 0.8)} из ${results.length}). Потренируй тему и попробуй снова.`}
        </p>
      )}
      <div className="mx-auto mt-6 flex max-w-sm flex-col gap-2">
        <button type="button" onClick={onAgain} className="rounded-2xl bg-blue-700 py-3 font-bold text-white">{mode === 'exam' ? 'Ещё попытка' : 'Ещё 10 вопросов'}</button>
        {topic && <Link to={`/academy/topic/${topic}`} className="rounded-2xl py-3 font-semibold ring-1 ring-slate-300 dark:ring-slate-700">К теме</Link>}
        <Link to="/academy" className="rounded-2xl py-3 font-semibold ring-1 ring-slate-300 dark:ring-slate-700">В Академию</Link>
      </div>
    </div>
  )
}
