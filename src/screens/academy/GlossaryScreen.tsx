// Словарь терминов: поиск по названию и объяснению, у каждого термина — глава учебника.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { GLOSSARY } from '../../data/academy/glossary'
import { BOOKS } from '../../data/academy/books'
import Md from '../../components/Md'

const chapterTitle = (ch: string) => {
  const [b, c] = ch.split('/')
  return BOOKS.find((x) => x.id === b)?.chapters.find((y) => y.id === c)?.title
}

export default function GlossaryScreen() {
  const [q, setQ] = useState('')
  const s = q.trim().toLowerCase()
  const list = GLOSSARY.filter((t) => !s || t.term.toLowerCase().includes(s) || t.def.toLowerCase().includes(s))
    .sort((a, b) => a.term.localeCompare(b.term, 'ru'))
  return (
    <>
      <Link to="/academy" className="text-sm text-blue-700 underline dark:text-blue-400">← Академия</Link>
      <h1 className="mb-1 mt-1 text-[1.45rem]">Словарь</h1>
      <p className="mb-3 text-sm text-slate-500">{GLOSSARY.length} терминов простыми словами. Эти же объяснения открываются кнопками «?» под задачами.</p>
      <input aria-label="Поиск термина" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Найти: ROC, бустинг, маска…"
        className="mb-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900" />
      <div className="space-y-2">
        {list.map((t) => (
          <details key={t.id} className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <summary className="cursor-pointer font-semibold">{t.term}</summary>
            <Md text={t.def} className="mt-2 text-sm" />
            {t.ch && <Link to={`/academy/books/${t.ch}`} className="mt-1.5 inline-block text-sm font-semibold text-blue-700 underline dark:text-blue-300">📖 {chapterTitle(t.ch) ?? 'Глава'} →</Link>}
          </details>
        ))}
        {!list.length && <p className="py-6 text-center text-slate-500">Не нашёл. Попробуй другое слово или спроси меня в чате.</p>}
      </div>
    </>
  )
}
