// Тема квизов: прогресс, уровни, экзамены на сертификаты.
import { Link, useParams } from 'react-router-dom'
import { EXAM_PASS, EXAM_SIZE, LEVEL_ICON, LEVEL_NAME, START_RATING, levelOfRating, topicSkills, type Level } from '../../lib/academy'
import { useAcademyData, useBank } from '../../lib/useAcademy'
import { QUIZ_TOPICS } from '../../data/academy/topics'
import { TOPIC_CHAPTER } from '../../data/academy/books'

export default function TopicScreen() {
  const id = useParams().id!
  const t = QUIZ_TOPICS.find((x) => x.id === id)
  const data = useAcademyData()
  const bank = useBank()
  if (!t) return <p>Нет такой темы.</p>
  if (!data) return null
  const s = topicSkills(data.answers).get(id)
  const r = s?.rating ?? START_RATING
  const mine = bank?.filter((q) => q.topic === id) ?? []
  const byLevel = (l: Level) => mine.filter((q) => q.level === l).length
  const chapter = TOPIC_CHAPTER[id]
  return (
    <>
      <Link to="/academy" className="text-sm text-blue-700 underline dark:text-blue-400">← Академия</Link>
      <h1 className="mt-1 text-2xl font-bold">{t.icon} {t.title}</h1>
      <p className="mb-4 text-slate-600 dark:text-slate-400">{t.about}</p>

      <section className="mb-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"><p className="text-2xl font-bold">{r}</p><p className="text-xs text-slate-500">рейтинг</p></div>
        <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"><p className="text-2xl font-bold">{s ? LEVEL_ICON[levelOfRating(r)] : '—'}</p><p className="text-xs text-slate-500">{s ? LEVEL_NAME[levelOfRating(r)] : 'не начата'}</p></div>
        <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"><p className="text-2xl font-bold">{s ? `${s.recent}/${s.recentTotal}` : '—'}</p><p className="text-xs text-slate-500">из последних 20</p></div>
      </section>

      <Link to={`/academy/quiz?mode=topic&topic=${id}`} className="mb-2 block rounded-2xl bg-blue-700 py-4 text-center text-lg font-bold text-white shadow">▶ Тренировка · 10 вопросов</Link>
      {chapter && <Link to={`/academy/books/${chapter}`} className="mb-4 block rounded-2xl py-3 text-center font-semibold ring-1 ring-slate-300 dark:ring-slate-700">📖 Глава учебника по теме</Link>}

      <h2 className="mb-2 mt-4 text-lg font-bold">Сертификаты</h2>
      <p className="mb-3 text-sm text-slate-500">Экзамен: {EXAM_SIZE} вопросов уровня без подсказок и разборов, нужно {Math.round(EXAM_PASS * 100)}%. Как тесты на hh.ru и Госуслугах, только по олимпиадному ML.</p>
      <div className="space-y-2">
        {([1, 2, 3] as Level[]).map((l) => {
          const cert = data.certs.find((c) => c.topic === id && c.level === l)
          const n = byLevel(l)
          return (
            <div key={l} className={`flex items-center gap-3 rounded-2xl p-4 ring-1 ${cert ? 'bg-amber-50 ring-amber-300 dark:bg-amber-950/50 dark:ring-amber-800' : 'bg-white ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'}`}>
              <span className={`text-4xl ${cert ? '' : 'opacity-30 grayscale'}`}>{LEVEL_ICON[l]}</span>
              <span className="min-w-0 flex-1">
                <b className="block">{t.title}: {LEVEL_NAME[l]}</b>
                <span className="text-sm text-slate-600 dark:text-slate-400">{cert ? `Получен ${cert.date.split('-').reverse().join('.')} · ${cert.score}/${cert.total}` : `${n} вопросов в банке`}</span>
              </span>
              <Link to={`/academy/quiz?mode=exam&topic=${id}&level=${l}`} className={`shrink-0 rounded-xl px-3 py-2 text-sm font-semibold ${n ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'pointer-events-none opacity-30'}`}>{cert ? 'Пересдать' : 'Сдать'}</Link>
            </div>
          )
        })}
      </div>
    </>
  )
}
