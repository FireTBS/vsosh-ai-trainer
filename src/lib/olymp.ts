// Подготовка к конкретному этапу ВсОШ по ИИ: формат этапа, туры из архива, спринт по дням, памятка.
// Факты о формате — из официальных архивов 2025/26 (vsosh.yandex.ru/ai, Центр олимпиад СПб).
// Чего мы не знаем точно (например, длительность районного тура), помечено и настраивается.
import type { BlockId, StageKey, Topic } from '../db/types'
import { weakTopics } from './topics'

export interface StageFormat {
  title: string
  facts: string[]
  /** блоки тем, которые важнее всего для этапа */
  blocks: BlockId[]
  /** туры из архива, ближайшие по формату */
  presets: string[]
  memo: string[]
}

export const STAGE_FORMAT: Record<StageKey, StageFormat> = {
  municipal: {
    title: 'Районный этап (СПб)',
    facts: [
      'Один комплект для 7–11 классов, в 2025 году было 9 задач (A–I).',
      'Решения сдаются в тестирующую систему pcms.itmo.ru.',
      'Часть задач — только файл-ответ .txt, есть задачи на код и задача на анализ данных.',
      'Начало в 10:00. Длительность тура в архиве не указана: уточни на сайте ИМЦ своего района.',
    ],
    blocks: ['A', 'B', 'C'],
    presets: ['dist-spb-2025'],
    memo: [
      'Площадку и время проверь на сайте ИМЦ своего района накануне.',
      'Логин и пароль от pcms.itmo.ru выдадут на месте: не теряй листок.',
      'Первые 10–15 минут прочитай все задачи и отметь лёгкие: начинай с них.',
      'В задачах с файлом-ответом проверь формат: число строк, разделители, кодировку.',
      'Код на Python сначала прогоняй на примерах из условия, потом сдавай.',
      'Частичные баллы — это баллы: сдай хотя бы простой вариант решения.',
      'Застрял на 20+ минут — переходи к другой задаче и возвращайся потом.',
      'С собой: паспорт или свидетельство, ручка, вода, перекус.',
    ],
  },
  regional: {
    title: 'Региональный этап',
    facts: [
      'В 2025/26: два тура по 300 минут, 4–8 задач в туре.',
      'Тур 1 — задачи с ответом: математика, вероятность, линейная алгебра, оценки.',
      'Тур 2 — машинное обучение на данных: CSV, метрика, сдаётся файл с предсказаниями.',
    ],
    blocks: ['A', 'B', 'C', 'D'],
    presets: ['reg-2026-1', 'reg-2026-2'],
    memo: [
      'Тур 1: сначала все задачи «на ответ» по разу, потом углубляйся в дорогие.',
      'Тур 2: в первые 30 минут сдай простой бейзлайн, потом улучшай.',
      'Следи за форматом файла сабмита и за метрикой, по которой считают баллы.',
      'Сохраняй ноутбук и сабмиты по шагам, чтобы откатиться, если стало хуже.',
    ],
  },
  final: {
    title: 'Заключительный этап',
    facts: [
      'В 2025/26: тур 1 — математика с доказательствами, тур 2 — ML в Jupyter.',
      'Длительность туров 2026/27 не объявлена.',
    ],
    blocks: ['A', 'B', 'C', 'D'],
    presets: ['final-2026-1', 'final-2026-2'],
    memo: ['Записывай доказательства полностью: баллы ставят за обоснование, не только за ответ.'],
  },
}

export interface Preset {
  id: string
  title: string
  taskIds: string[]
  minutes: number
  /** длительность точно известна по архиву */
  minutesKnown: boolean
}

const ids = (prefix: string, letters: string) => letters.split('').map((l) => prefix + l)

export const PRESETS: Record<string, Preset> = {
  'dist-spb-2025': { id: 'dist-spb-2025', title: 'Район СПб 2025 (8 задач)', taskIds: ids('vsosh-ai-2025-spb-dist-', 'ABCDEFGH'), minutes: 240, minutesKnown: false },
  'reg-2026-1': { id: 'reg-2026-1', title: 'Регион 2026, тур 1 (8 задач)', taskIds: ids('vsosh-ai-2026-reg-1', 'ABCDEFGH'), minutes: 300, minutesKnown: true },
  'reg-2026-2': { id: 'reg-2026-2', title: 'Регион 2026, тур 2 (4 задачи, ML)', taskIds: ids('vsosh-ai-2026-reg-2', 'ABCD'), minutes: 300, minutesKnown: true },
  'final-2026-1': { id: 'final-2026-1', title: 'Финал 2026, тур 1 (6 задач)', taskIds: ids('vsosh-ai-2026-final-1', 'ABCDEF'), minutes: 300, minutesKnown: false },
  'final-2026-2': { id: 'final-2026-2', title: 'Финал 2026, тур 2 (5 задач, ML)', taskIds: ids('vsosh-ai-2026-final-2', 'ABCDE'), minutes: 300, minutesKnown: false },
}

/** Слабые темы, важные именно для этого этапа. */
export function stageWeakTopics(stage: StageKey, topics: Topic[], daysToStage: number | null, limit = 5): Topic[] {
  const blocks = STAGE_FORMAT[stage].blocks
  return weakTopics(topics.filter((t) => blocks.includes(t.blockId) && t.parentId === null), limit, daysToStage)
}

export type SprintKind = 'stage' | 'light' | 'review' | 'tour' | 'topic'

export interface SprintDay {
  date: string
  offset: number
  kind: SprintKind
  title: string
  text: string
  presetId?: string
  topicId?: string
}

/**
 * План по дням до этапа (если до него 1–14 дней).
 * От этапа назад: день этапа, лёгкий день, разбор тура, тур из архива на время.
 * Остальные дни — по одной слабой теме этапа, раз в 4 дня — ещё тур.
 */
export function sprintPlan(stage: StageKey, stageDate: string, today: string, topics: Topic[]): SprintDay[] {
  const days = diff(today, stageDate)
  if (days < 0 || days > 14) return []
  const fmt = STAGE_FORMAT[stage]
  const weak = stageWeakTopics(stage, topics, days, 14)
  const presets = fmt.presets
  const tourOffset = days >= 3 ? 3 : days === 2 ? 2 : -1
  const out: SprintDay[] = []
  let ti = 0
  let pi = 0
  for (let offset = days; offset >= 0; offset--) {
    const date = add(stageDate, -offset)
    if (offset === 0) {
      out.push({ date, offset, kind: 'stage', title: fmt.title, text: 'День этапа. Открой памятку утром.' })
    } else if (offset === 1) {
      out.push({ date, offset, kind: 'light', title: 'Лёгкий день', text: 'Только повторения из дневника ошибок и памятка. Новых тем не берём, ложимся пораньше.' })
    } else if (offset === tourOffset || (offset > 3 && (offset - 3) % 4 === 0)) {
      const presetId = presets[pi++ % presets.length]
      out.push({ date, offset, kind: 'tour', title: `Тур на время: ${PRESETS[presetId].title}`, text: 'Реши как на олимпиаде, с таймером. Потом отметь результаты и ошибки.', presetId })
    } else if (offset === 2 || out[out.length - 1]?.kind === 'tour') {
      out.push({ date, offset, kind: 'review', title: 'Разбор тура', text: 'Посмотри разборы, перерешай нерешённое, запиши ошибки в дневник.' })
    } else {
      const t = weak[ti++ % Math.max(1, weak.length)]
      out.push(t
        ? { date, offset, kind: 'topic', title: `Слабая тема: ${t.name}`, text: '2–3 задачи из банка по этой теме, потом повторения.', topicId: t.id }
        : { date, offset, kind: 'topic', title: 'Задачи из архива', text: 'Реши 2–3 задачи прошлых лет по своему выбору.' })
    }
  }
  return out
}

function diff(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86_400_000)
}

function add(date: string, n: number): string {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
