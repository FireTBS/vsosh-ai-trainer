// Разбор неверного ответа: что выбрал, где вероятная ошибка, полный разбор, ловушки темы, глава учебника.
import { Link } from 'react-router-dom'
import type { Question } from '../lib/academy'
import { TOPIC_TIPS, mistakeHints } from '../lib/mistake'
import { BOOKS, TOPIC_CHAPTER } from '../data/academy/books'
import Md from './Md'

export default function MistakeBox({ q, given }: { q: Question; given: number | string }) {
  const hints = mistakeHints(q, given)
  const tips = TOPIC_TIPS[q.topic] ?? []
  const ch = TOPIC_CHAPTER[q.topic]
  const [book, cid] = ch ? ch.split('/') : []
  const chTitle = ch ? BOOKS.find((b) => b.id === book)?.chapters.find((c) => c.id === cid)?.title : undefined
  const mine = typeof given === 'number' && q.opts ? q.opts[given] : String(given).trim()
  const optWhy = typeof given === 'number' ? q.optWhy?.[given] : undefined
  return (
    <div className="space-y-2">
      <section className="rounded-xl bg-white p-3 ring-1 ring-red-200 dark:bg-slate-900 dark:ring-red-900">
        <p className="text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-400">Твой ответ</p>
        <div className="mt-0.5 text-[15px]">{mine.includes('\n') ? <pre className="whitespace-pre-wrap font-mono text-sm">{mine}</pre> : <Md text={mine || '—'} />}</div>
        {optWhy && <div className="mt-2 text-sm"><b>Почему это неверно.</b> <Md text={optWhy} className="inline [&>p]:inline" /></div>}
        {hints.length > 0 && (
          <div className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-950 dark:bg-amber-950/60 dark:text-amber-100">
            <p className="font-bold">🔎 Похоже, ошибка здесь</p>
            {hints.map((h, i) => <Md key={i} text={h} className="mt-1" />)}
          </div>
        )}
      </section>
      <section className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Решение по шагам</p>
        <Md text={q.why} className="mt-1" />
      </section>
      {tips.length > 0 && (
        <details className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
          <summary className="cursor-pointer font-bold">🧠 Как не ошибиться в этой теме</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">{tips.map((t, i) => <li key={i}><Md text={t} className="inline [&>p]:inline" /></li>)}</ul>
        </details>
      )}
      {ch && <Link to={`/academy/books/${ch}`} className="block rounded-xl px-3 py-2 text-sm font-semibold text-blue-700 ring-1 ring-slate-200 dark:text-blue-400 dark:ring-slate-800">📖 Повторить теорию: {chTitle ?? 'глава учебника'} →</Link>}
      {q.id.startsWith('gen-') && <p className="text-xs text-slate-500">Следующей будет похожая задача с другими числами — проверим, что разобрался.</p>}
    </div>
  )
}
