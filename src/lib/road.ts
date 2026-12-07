// «Дорога к БВИ»: фазы подготовки по датам этапов, цели по времени и конкретный набор дел на каждый день.
// Главная цель — БВИ через ВсОШ по ИИ, ЕГЭ на поддержке. Даты этапов берутся из профиля (их можно поправить там).
import type { CodeSolution, Profile, QuizAnswer, QuizCard, TimeEntry } from '../db/types'
import { topicSkills, START_RATING } from './academy'
import { minutesOn } from './timeLog'
import type { CodeTask } from '../data/academy/codeTypes'

export type PhaseId = 'district' | 'regional' | 'final' | 'after'
export interface Phase {
  id: PhaseId
  title: string
  /** до какой даты фаза (дата этапа) или null, если дата не объявлена */
  until: string | null
  goals: { olymp: number; ege: number }
  focus: string
  /** темы квизов, которые важнее всего в этой фазе (по формату этапа) */
  topics: string[]
}

const DAY = 86_400_000
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY)

/**
 * Темы по формату этапов (vsosh.yandex.ru/ai, 2025/26): район СПб — код, задачи с ответом, CSV;
 * регион — тур 1 ответы/математика, тур 2 ML с данными; финал — тур 1 математика с доказательствами, тур 2 ML в Jupyter.
 */
export const PHASE_TOPICS: Record<Exclude<PhaseId, 'after'>, string[]> = {
  district: ['algo', 'py', 'math', 'val', 'prep', 'pd', 'trees', 'bugs'],
  regional: ['math', 'val', 'prep', 'pd', 'np', 'lin', 'trees', 'unsup', 'ml', 'bugs'],
  final: ['math', 'lin', 'dl', 'nlp', 'trees', 'unsup', 'val', 'np'],
}

export function phases(p: Profile): Phase[] {
  const m = p.stageDates.municipal.start, r = p.stageDates.regional.start, f = p.stageDates.final.start
  return [
    { id: 'district', title: 'Район', until: m, goals: { olymp: 240, ege: 30 }, focus: 'Почти только олимпиада: туры на время, задачи прошлых лет, ошибки.', topics: PHASE_TOPICS.district },
    { id: 'regional', title: 'Регион', until: r, goals: { olymp: 240, ege: 90 }, focus: 'Математика с ответом и ML на данных: pandas, метрики, модели, валидация.', topics: PHASE_TOPICS.regional },
    { id: 'final', title: 'Финал', until: f, goals: { olymp: 240, ege: 90 }, focus: 'Математика с доказательствами и ML в Jupyter: нейросети, линал, оптимизация.', topics: PHASE_TOPICS.final },
  ]
}

/** текущая фаза: первая, чья дата этапа ещё не прошла (день этапа входит в фазу) */
export function currentPhase(p: Profile, today: string): { phase: Phase; daysLeft: number | null; index: number } {
  const ph = phases(p)
  for (let i = 0; i < ph.length; i++) {
    const u = ph[i].until
    if (u === null) return { phase: ph[i], daysLeft: null, index: i }
    if (days(today, u) >= 0) return { phase: ph[i], daysLeft: days(today, u), index: i }
  }
  return { phase: { id: 'after', title: 'После финала', until: null, goals: { olymp: 120, ege: 120 }, focus: 'Сезон закончен: ЕГЭ и подготовка к следующему году.', topics: [] }, daysLeft: null, index: ph.length }
}

export interface RoadItem {
  id: string
  icon: string
  title: string
  sub: string
  to: string
  done: boolean
}

export interface RoadInput {
  today: string
  profile: Profile
  answers: QuizAnswer[]
  cards: QuizCard[]
  codes: CodeSolution[]
  log: TimeEntry[]
  tasks: CodeTask[]
  topicTitle: (id: string) => string
  /** дата последнего тура-района (из истории) */
  lastDistrict: string | null
  goals: { olymp: number; ege: number }
}

/** самая слабая тема фазы: наименьший рейтинг; нетронутые темы считаются слабыми */
export function weakestTopic(topics: string[], answers: QuizAnswer[]): string | null {
  if (!topics.length) return null
  const sk = topicSkills(answers)
  return [...topics].sort((a, b) => (sk.get(a)?.rating ?? START_RATING - 1) - (sk.get(b)?.rating ?? START_RATING - 1))[0]
}

/** Набор дел на сегодня. Каждый пункт проверяется по данным приложения, отмечать руками не нужно. */
export function roadToday(x: RoadInput): RoadItem[] {
  const { phase, daysLeft } = currentPhase(x.profile, x.today)
  const todayAns = x.answers.filter((a) => a.date === x.today)
  const olympAns = todayAns.filter((a) => !a.topic.startsWith('ege-'))
  const due = x.cards.filter((c) => c.due <= x.today).length
  const reviewedToday = todayAns.some((a) => a.mode === 'review')
  const solvedToday = x.codes.filter((c) => c.date === x.today && c.solved)
  const items: RoadItem[] = []

  if (daysLeft === 0) {
    return [{ id: 'stage', icon: '🏁', title: 'День этапа', sub: 'Памятка: вкладка ВсОШ → «Памятка на день этапа». Удачи!', to: '/vsosh', done: false }]
  }
  if (daysLeft === 1) {
    items.push({ id: 'light', icon: '🌙', title: 'Лёгкий день перед этапом', sub: 'Повтори шпаргалку и свои ошибки, новых тем не бери, ляг пораньше', to: '/academy/books/vsosh/07-cheatsheet', done: false })
  }

  items.push({ id: 'warmup', icon: '⚡', title: 'Разминка ВсОШ · 10 вопросов', sub: `сегодня ${Math.min(olympAns.length, 10)}/10`, to: '/academy/quiz?pool=vsosh', done: olympAns.length >= 10 })

  if (phase.id === 'district' && daysLeft !== 1) {
    const recent = x.lastDistrict && days(x.lastDistrict, x.today) < 2
    if (!recent) items.push({ id: 'district', icon: '🏁', title: 'Тур как на районе', sub: '9 задач на время, разбор после сдачи', to: '/academy/district', done: x.lastDistrict === x.today })
    const past = x.tasks.filter((t) => /^(spb25|msk25)-/.test(t.id))
    const next = past.find((t) => !x.codes.some((c) => c.id === t.id && c.solved))
    if (next) items.push({ id: 'past', icon: '🏆', title: next.title, sub: 'задача прошлого тура, сдай на тестах', to: `/academy/code/${next.id}`, done: solvedToday.some((c) => c.id === next.id) })
  }
  if (phase.id === 'regional' || phase.id === 'final') {
    const hard = x.tasks.filter((t) => t.level >= 2 && t.topic !== 'ege-inf')
    const next = hard.find((t) => !x.codes.some((c) => c.id === t.id && c.solved))
    if (next) items.push({ id: 'code', icon: '💻', title: next.title, sub: 'задача с кодом уровня этапа', to: `/academy/code/${next.id}`, done: solvedToday.length > 0 })
    items.push({ id: 'data', icon: '📊', title: phase.id === 'final' ? 'ML в ноутбуке' : 'ML на данных: Арена', sub: phase.id === 'final' ? 'модель от данных до сабмита в Jupyter-ячейках' : 'мини-Kaggle: обучи модель и побей медаль', to: phase.id === 'final' ? '/academy/notebook' : '/academy/arena', done: false })
  }

  const weak = weakestTopic(phase.topics, x.answers)
  if (weak) {
    const n = todayAns.filter((a) => a.topic === weak).length
    items.push({ id: 'weak', icon: '🎯', title: `Слабая тема: ${x.topicTitle(weak)}`, sub: `квиз по теме · сегодня ${Math.min(n, 10)}/10`, to: `/academy/quiz?mode=topic&topic=${weak}`, done: n >= 10 })
  }
  if (due > 0 || reviewedToday) items.push({ id: 'review', icon: '🔁', title: 'Повторить ошибки', sub: due ? `на сегодня ${due}` : 'всё повторено', to: '/academy/quiz?mode=review', done: due === 0 })

  const olympMin = minutesOn(x.log, x.today, 'olymp')
  const egeMin = minutesOn(x.log, x.today, 'ege')
  items.push({ id: 'time', icon: '⏱️', title: `Время: олимпиада ${Math.round(x.goals.olymp / 60 * 10) / 10} ч`, sub: `сделано ${olympMin} из ${x.goals.olymp} мин`, to: '/', done: olympMin >= x.goals.olymp })
  if (x.goals.ege > 0) items.push({ id: 'ege', icon: '🎯', title: `ЕГЭ на поддержке · ${x.goals.ege} мин`, sub: `сделано ${egeMin} мин`, to: '/ege', done: egeMin >= x.goals.ege })
  return items
}
