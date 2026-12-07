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

const tile = 'flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'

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

  return (
    <>
      <section className="mb-4 rounded-3xl bg-gradient-to-br from-indigo-700 to-blue-600 p-5 text-white shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm opacity-80">Уровень {pl.level}</p>
            <p className="text-2xl font-extrabold">{playerTitle(pl.level)}</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-extrabold">🔥 {streak}</p>
            <p className="text-xs opacity-80">дней подряд</p>
          </div>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/25">
          <div className="h-full rounded-full bg-amber-300" style={{ width: `${((xp - pl.from) / (pl.to - pl.from)) * 100}%` }} />
        </div>
        <p className="mt-1 text-xs opacity-80">{xp} опыта · до уровня {pl.level + 1}: {pl.to - xp}</p>
      </section>

      <section className="mb-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="mb-2 text-lg font-bold">Задание дня {daily.done ? '✅' : ''}</h2>
        <ul className="space-y-1.5 text-[15px]">
          <li>{daily.answers >= DAILY.answers ? '✅' : '⬜'} {DAILY.answers} вопросов: <b>{Math.min(daily.answers, DAILY.answers)}/{DAILY.answers}</b>{daily.answers ? ` (верно ${daily.correct})` : ''}</li>
          <li>{daily.logic ? '✅' : '⬜'} <Link to="/academy/logic" className="underline">Задача дня на логику</Link></li>
          <li>{daily.chapter ? '✅' : '⬜'} <Link to="/academy/books" className="underline">Одна глава учебника</Link> <span className="text-slate-500">(бонус)</span></li>
        </ul>
        <Link to="/academy/quiz?mode=warmup" className="mt-4 block rounded-2xl bg-blue-700 py-4 text-center text-lg font-bold text-white shadow">▶ Разминка · 10 вопросов</Link>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Link to="/academy/quiz?mode=warmup&n=5" className="rounded-xl py-3 text-center font-semibold ring-1 ring-slate-300 dark:ring-slate-700">⚡ Блиц · 5</Link>
          <Link to="/academy/quiz?mode=review" className={`rounded-xl py-3 text-center font-semibold ring-1 ${due ? 'bg-amber-50 text-amber-900 ring-amber-300 dark:bg-amber-950 dark:text-amber-200' : 'ring-slate-300 dark:ring-slate-700'}`}>🔁 Ошибки · {due}</Link>
        </div>
        <p className="mt-2 text-xs text-slate-500">Вопросы подбираются под твой уровень: больше из слабых тем, сложность чуть выше текущей. Ошибки возвращаются через 1, 2, 4, 8, 16 дней.</p>
      </section>

      <div className="mb-4 grid grid-cols-1 gap-2">
        <Link to="/academy/tour" className={tile}><span className="text-3xl">🏁</span><span><b className="block">Пробный тур</b><span className="text-sm text-slate-600 dark:text-slate-400">Репетиция этапа с таймером: вопросы и код, баллы из 400</span></span></Link>
        <Link to="/academy/vsosh" className={tile}><span className="text-3xl">🏆</span><span><b className="block">Путеводитель по ВсОШ ИИ</b><span className="text-sm text-slate-600 dark:text-slate-400">Все этапы и туры, типы задач, что знать, разборы</span></span></Link>
        <Link to="/academy/books" className={tile}><span className="text-3xl">📖</span><span><b className="block">Учебники</b><span className="text-sm text-slate-600 dark:text-slate-400">ML и Python для олимпиады, ЕГЭ: математика, информатика, русский</span></span></Link>
        <Link to="/academy/code" className={tile}><span className="text-3xl">💻</span><span><b className="block">Задачи с кодом</b><span className="text-sm text-slate-600 dark:text-slate-400">Пиши на Python прямо в телефоне, проверка на тестах</span></span></Link>
        <Link to="/academy/logic" className={tile}><span className="text-3xl">🧩</span><span><b className="block">Логика и смекалка</b><span className="text-sm text-slate-600 dark:text-slate-400">Задача дня в духе «Что? Где? Когда?» и архив</span></span></Link>
        <Link to="/academy/cards" className={tile}><span className="text-3xl">🃏</span><span><b className="block">Карточки</b><span className="text-sm text-slate-600 dark:text-slate-400">Формулы ML и ЕГЭ, API sklearn, Python, ударения — с повторением</span></span></Link>
        <Link to="/academy/essay" className={tile}><span className="text-3xl">✍️</span><span><b className="block">Сочинение ЕГЭ</b><span className="text-sm text-slate-600 dark:text-slate-400">Пиши в приложении, проверка ИИ или отправка Claude</span></span></Link>
        <Link to="/academy/ege-mock" className={tile}><span className="text-3xl">⏱️</span><span><b className="block">Экспресс-пробник ЕГЭ</b><span className="text-sm text-slate-600 dark:text-slate-400">Первая часть математики или информатики на время, итог по номерам</span></span></Link>
        <Link to="/academy/arena" className={tile}><span className="text-3xl">🏟️</span><span><b className="block">Арена: мини-Kaggle</b><span className="text-sm text-slate-600 dark:text-slate-400">4 соревнования с данными, sklearn в телефоне, медали</span></span></Link>
        <Link to="/academy/notebook" className={tile}><span className="text-3xl">📓</span><span><b className="block">Ноутбук</b><span className="text-sm text-slate-600 dark:text-slate-400">Ячейки как в Jupyter: переменные между ячейками, свои CSV</span></span></Link>
        <Link to="/academy/kaggle" className={tile}><span className="text-3xl">📊</span><span><b className="block">Путь Kaggle</b><span className="text-sm text-slate-600 dark:text-slate-400">Соревнования по порядку: от Titanic до своих сабмитов</span></span></Link>
      </div>

      <section className="mb-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="mb-1 text-lg font-bold">Темы и сертификаты</h2>
        <p className="mb-3 text-sm text-slate-500">{bank ? `${bank.length.toLocaleString('ru-RU')} задач с разборами: ${bank.filter((q) => !q.id.startsWith('gen-')).length} написаны вручную, остальные — тренажёры по шаблонам (числа меняются, ответ и разбор считает программа)` : 'Загружаю банк…'}</p>
        <ul className="space-y-2">
          {QUIZ_TOPICS.map((t) => {
            const s = skills.get(t.id)
            const r = s?.rating ?? START_RATING
            const lvl = levelOfRating(r)
            const certs = data.certs.filter((c) => c.topic === t.id).map((c) => c.level).sort()
            return (
              <li key={t.id}>
                <Link to={`/academy/topic/${t.id}`} className="flex items-center gap-3 rounded-xl p-2 ring-1 ring-slate-200 dark:ring-slate-800">
                  <span className="text-2xl">{t.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <b className="truncate">{t.title}</b>
                      <span className="shrink-0 text-xs text-slate-500">{s ? `${LEVEL_NAME[lvl]} · ${r}` : 'не начата'} {certs.map((c) => LEVEL_ICON[c]).join('')}</span>
                    </span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <span className={`block h-full rounded-full ${r < 1050 ? 'bg-red-500' : r < 1250 ? 'bg-amber-500' : 'bg-green-600'}`} style={{ width: `${Math.max(4, Math.min(100, ((r - 800) / 600) * 100))}%` }} />
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="mb-4 rounded-2xl bg-slate-100 p-4 dark:bg-slate-800/60">
        <h2 className="mb-1 font-bold">Отчёт для разбора</h2>
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">Рейтинг по темам, частые ошибки, сертификаты. Отправь его мне — я учту слабые темы в плане и вариантах.</p>
        <button type="button" onClick={exportReport} disabled={!bank} className="w-full rounded-xl bg-slate-800 py-3 font-semibold text-white disabled:opacity-40 dark:bg-slate-200 dark:text-slate-900">📤 Скопировать и сохранить отчёт</button>
        {copied && <p className="mt-2 text-sm text-green-700 dark:text-green-400">{copied}</p>}
      </section>
    </>
  )
}
