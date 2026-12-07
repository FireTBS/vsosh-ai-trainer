// Академия: главный экран обучения — разминка, задание дня, темы, учебники, логика, код, отчёт.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { todayISO } from '../../lib/dates'
import {
  DAILY, LEVEL_ICON, LEVEL_NAME, START_RATING, academyStreak, dailyState, levelOfRating, playerLevel, playerTitle, report, topicSkills, totalXp,
} from '../../lib/academy'
import { useAcademyData, useBank } from '../../lib/useAcademy'
import { QUIZ_TOPICS } from '../../data/academy/topics'
import { saveFile } from '../../lib/native'
import Neiry from '../../components/Neiry'
import Icon from '../../components/Icon'


export default function AcademyScreen() {
  const data = useAcademyData()
  const bank = useBank()
  const [copied, setCopied] = useState('')
  if (!data) return null
  const today = todayISO()
  const xp = totalXp(data.answers, data.logic, data.reads, data.certs, data.codes)
  const pl = playerLevel(xp)
  const streak = academyStreak(today, data.answers, data.logic)
  const daily = dailyState(today, data.answers, data.logic, data.reads)
  const skills = topicSkills(data.answers)
  const due = data.cards.filter((c) => c.due <= today).length

  const exportReport = async () => {
    if (!bank) return
    const text = report(today, QUIZ_TOPICS, bank, data.answers, data.certs, data.logic)
    try { await navigator.clipboard.writeText(text); setCopied('Отчёт скопирован: отправь его мне в чат, и я подстрою план под слабые темы.') } catch { /* нет буфера */ }
    await saveFile(`academy-report-${today}.txt`, text, 'text/plain')
  }

  const GROUPS: { title: string; items: [string, string, string, string][] }[] = [
    { title: 'Практика', items: [
      ['/academy/tour', 'flag', 'Пробный тур', 'Таймер, баллы из 400'],
      ['/academy/code', 'code', 'Задачи с кодом', 'Python + тесты'],
      ['/academy/arena', 'arena', 'Арена', 'Мини-Kaggle'],
      ['/academy/notebook', 'notebook', 'Ноутбук', 'Ячейки как в Jupyter'],
      ['/academy/logic', 'puzzle', 'Логика', 'Задача дня'],
      ['/python', 'code', 'Песочница', 'Свой код на Python'],
    ] },
    { title: 'Теория', items: [
      ['/academy/vsosh', 'trophy', 'Путеводитель', 'Этапы ВсОШ, разборы'],
      ['/academy/books', 'book', 'Учебники', 'ML, Python, ЕГЭ'],
      ['/academy/cards', 'cards', 'Карточки', 'Формулы и ударения'],
      ['/academy/glossary', 'book', 'Словарь', 'Термины простыми словами'],
      ['/academy/kaggle', 'data', 'Путь Kaggle', 'От Titanic к сабмитам'],
    ] },
    { title: 'ЕГЭ', items: [
      ['/academy/ege-mock', 'timer', 'Экспресс-пробник', 'Первая часть на время'],
      ['/academy/essay', 'pen', 'Сочинение', 'Черновик и проверка'],
    ] },
  ]
  const TINT = ['bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300', 'bg-lime-100 text-lime-800 dark:bg-lime-950 dark:text-lime-300', 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300', 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300', 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300']
  const card = 'rounded-2xl bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'

  return (
    <>
      <section className="mb-3 flex items-center gap-3 rounded-2xl bg-slate-900 p-3.5 text-white dark:ring-1 dark:ring-slate-800">
        <Neiry mood={streak >= 3 ? 'fire' : 'happy'} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-display text-[1.1rem] font-semibold">{playerTitle(pl.level)}</p>
            <p className="text-sm font-bold text-neon">🔥 {streak}</p>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-neon" style={{ width: `${((xp - pl.from) / (pl.to - pl.from)) * 100}%` }} />
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Уровень {pl.level} · {xp} опыта · до следующего {pl.to - xp}</p>
        </div>
      </section>

      <section className={`${card} mb-4 p-3.5`}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[1rem] font-bold">Задание дня {daily.done && <span className="text-lime-600 dark:text-neon">✓</span>}</h2>
          <span className="text-xs text-slate-500">верно {daily.correct} из {daily.answers}</span>
        </div>
        <div className="mb-3 flex flex-wrap gap-1.5 text-xs font-semibold">
          <span className={`rounded-full px-2.5 py-1 ${daily.answers >= DAILY.answers ? 'bg-lime-100 text-lime-800 dark:bg-lime-950 dark:text-lime-300' : 'bg-slate-100 dark:bg-slate-800'}`}>Вопросы {Math.min(daily.answers, DAILY.answers)}/{DAILY.answers}</span>
          <Link to="/academy/logic" className={`rounded-full px-2.5 py-1 ${daily.logic ? 'bg-lime-100 text-lime-800 dark:bg-lime-950 dark:text-lime-300' : 'bg-slate-100 dark:bg-slate-800'}`}>Логика {daily.logic ? '✓' : '→'}</Link>
          <Link to="/academy/books" className={`rounded-full px-2.5 py-1 ${daily.chapter ? 'bg-lime-100 text-lime-800 dark:bg-lime-950 dark:text-lime-300' : 'bg-slate-100 dark:bg-slate-800'}`}>Глава {daily.chapter ? '✓' : '· бонус'}</Link>
        </div>
        <Link to="/academy/quiz?mode=warmup" className="block rounded-xl bg-blue-700 py-3 text-center font-bold text-white">▶ Разминка · 10 вопросов</Link>
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
          <Link to="/academy/quiz?mode=warmup&n=5" className="flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold ring-1 ring-slate-200 dark:ring-slate-700"><Icon name="bolt" size={16} /> Блиц · 5</Link>
          <Link to="/academy/quiz?mode=review" className={`flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold ring-1 ${due ? 'bg-amber-50 text-amber-900 ring-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-800' : 'ring-slate-200 dark:ring-slate-700'}`}><Icon name="repeat" size={16} /> Ошибки · {due}</Link>
        </div>
      </section>

      {GROUPS.map((g, gi) => (
        <section key={g.title} className="mb-4">
          <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-500">{g.title}</h2>
          <div className="grid grid-cols-2 gap-2">
            {g.items.map(([to, icon, title, sub], i) => (
              <Link key={to} to={to} className={`${card} flex items-center gap-2.5 p-2.5`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${TINT[(gi * 2 + i) % TINT.length]}`}><Icon name={icon} size={19} /></span>
                <span className="min-w-0"><b className="block truncate text-[0.875rem] leading-tight">{title}</b><span className="block truncate text-[11px] text-slate-500">{sub}</span></span>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <section className="mb-4">
        <div className="mb-2 flex items-baseline justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Темы и сертификаты</h2>
          <span className="text-[11px] text-slate-400">{bank ? `${bank.length.toLocaleString('ru-RU')} задач` : '…'}</span>
        </div>
        <ul className={`${card} divide-y divide-slate-100 dark:divide-slate-800`}>
          {QUIZ_TOPICS.map((t) => {
            const s = skills.get(t.id)
            const r = s?.rating ?? START_RATING
            const lvl = levelOfRating(r)
            const certs = data.certs.filter((c) => c.topic === t.id).map((c) => c.level).sort()
            return (
              <li key={t.id}>
                <Link to={`/academy/topic/${t.id}`} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="w-6 text-center text-lg">{t.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[0.875rem] font-semibold">{t.title}</span>
                      <span className="shrink-0 text-[11px] text-slate-500">{s ? `${LEVEL_NAME[lvl]} · ${r}` : 'не начата'} {certs.map((c) => LEVEL_ICON[c]).join('')}</span>
                    </span>
                    <span className="mt-1 block h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <span className={`block h-full rounded-full ${r < 1050 ? 'bg-rose-400' : r < 1250 ? 'bg-amber-400' : 'bg-lime-500'}`} style={{ width: `${Math.max(4, Math.min(100, ((r - 800) / 600) * 100))}%` }} />
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <button type="button" onClick={exportReport} disabled={!bank} className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 disabled:opacity-40 dark:text-slate-300 dark:ring-slate-800">📤 Отчёт для разбора с Claude</button>
      {copied && <p className="mb-2 text-sm text-lime-700 dark:text-neon">{copied}</p>}
    </>
  )
}
