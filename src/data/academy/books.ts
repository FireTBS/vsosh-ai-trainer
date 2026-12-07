// Учебники Академии. Оглавление здесь, тексты глав — markdown-файлы в books/<книга>/, грузятся по требованию.

export interface ChapterMeta {
  id: string
  title: string
  /** минут на чтение */
  min: number
  /** тема квизов для «Проверь себя» */
  topic?: string
}

export interface Book {
  id: string
  title: string
  icon: string
  about: string
  chapters: ChapterMeta[]
}

export const BOOKS: Book[] = [
  {
    id: 'vsosh', title: 'Путеводитель по ВсОШ ИИ', icon: '🏆',
    about: 'Этапы и туры, типы задач 2025/26, похожие задачи с решениями, чек-лист к районному этапу',
    chapters: [
      { id: '01-overview', title: 'Как устроена олимпиада', min: 5 },
      { id: '02-school', title: 'Школьный этап', min: 6, topic: 'val' },
      { id: '03-district', title: 'Районный и муниципальный этап', min: 10, topic: 'math' },
      { id: '04-regional', title: 'Региональный этап', min: 7, topic: 'val' },
      { id: '05-final', title: 'Заключительный этап и БВИ', min: 6, topic: 'math' },
      { id: '06-past-solutions', title: 'Разбор: район СПб 2025, задачи A–I', min: 30, topic: 'algo' },
      { id: '06b-past-msk', title: 'Разбор: Москва 2025/26, муниципальный и школьный', min: 30, topic: 'math' },
      { id: '07-cheatsheet', title: 'Шпаргалка на этап и план последнего дня', min: 8, topic: 'algo' },
    ],
  },
  {
    id: 'ml', title: 'ML и Python для олимпиады', icon: '🤖',
    about: 'По мотивам учебника ШАД, Stanford CS229, MIT, CS231n и курса ODS — сжато и под задачи ВсОШ',
    chapters: [
      { id: '01-python', title: 'Python для олимпиады', min: 8, topic: 'py' },
      { id: '02-numpy', title: 'NumPy: массивы вместо циклов', min: 7, topic: 'np' },
      { id: '03-pandas', title: 'pandas и CSV', min: 8, topic: 'pd' },
      { id: '04-ml-basics', title: 'Что такое машинное обучение', min: 7, topic: 'ml' },
      { id: '05-metrics', title: 'Метрики и валидация', min: 9, topic: 'val' },
      { id: '06-features', title: 'Признаки и предобработка', min: 8, topic: 'prep' },
      { id: '07-linear', title: 'Линейные модели и градиентный спуск', min: 9, topic: 'lin' },
      { id: '08-trees', title: 'Деревья решений и ансамбли', min: 9, topic: 'trees' },
      { id: '09-unsupervised', title: 'kNN, кластеризация, PCA', min: 7, topic: 'unsup' },
      { id: '10-neural', title: 'Нейронные сети', min: 10, topic: 'dl' },
      { id: '11-text-images', title: 'Тексты и картинки', min: 8, topic: 'nlp' },
      { id: '12-probability', title: 'Вероятность и комбинаторика', min: 9, topic: 'math' },
      { id: '13-linalg-opt', title: 'Линейная алгебра и оптимизация', min: 9, topic: 'math' },
      { id: '14-algorithms', title: 'Алгоритмы для задач с кодом', min: 8, topic: 'algo' },
      { id: '15-output-only', title: 'Задачи «только ответ»', min: 6, topic: 'algo' },
      { id: '16-ml-tour', title: 'ML-тур: шаблон решения за 15 минут', min: 10, topic: 'prep' },
      { id: '17-proofs', title: 'Математика финала: как доказывать', min: 14, topic: 'math' },
    ],
  },
  {
    id: 'math', title: 'ЕГЭ: профильная математика', icon: '📐',
    about: 'Стратегия на 90+, ключевые номера первой и второй части с разобранными примерами',
    chapters: [
      { id: '01-strategy', title: 'Стратегия на 90+', min: 4 },
      { id: '02-probability', title: 'Задания 4–5: вероятность', min: 6 },
      { id: '03-algebra', title: 'Задания 6–7, 13: уравнения', min: 7 },
      { id: '04-calculus', title: 'Задания 8, 11, 12: производная', min: 6 },
      { id: '05-second-part', title: 'Задания 15–16: неравенство и экономика', min: 7 },
      { id: '06-trig', title: 'Задание 13: уравнения с отбором корней', min: 8 },
      { id: '07-parameter', title: 'Задание 18: параметр', min: 9 },
      { id: '08-numbers', title: 'Задание 19: числа и «оценка + пример»', min: 7 },
    ],
  },
  {
    id: 'inf', title: 'ЕГЭ: информатика', icon: '💾',
    about: 'КЕГЭ через Python: шаблоны для логики, систем счисления, перебора, игр и файлов',
    chapters: [
      { id: '01-strategy', title: 'КЕГЭ: стратегия и Python', min: 4 },
      { id: '02-logic', title: 'Задания 2 и 15: логика', min: 6 },
      { id: '03-numbers', title: 'Задания 5 и 14: системы счисления', min: 6 },
      { id: '04-brute', title: 'Задания 8, 12, 16, 23: перебор', min: 7 },
      { id: '05-games', title: 'Задания 19–21: теория игр', min: 7 },
      { id: '06-files', title: 'Задания 9, 17, 24–27: файлы', min: 8 },
      { id: '07-hard', title: 'Задания 22–27: трудная часть', min: 10 },
    ],
  },
  {
    id: 'rus', title: 'ЕГЭ: русский язык', icon: '✍️',
    about: 'Нормы, орфография, пунктуация и сочинение — правила и ловушки в одном месте',
    chapters: [
      { id: '01-strategy', title: 'Стратегия на 90+', min: 3 },
      { id: '02-norms', title: 'Задания 4–8: нормы', min: 6 },
      { id: '03-spelling', title: 'Задания 9–15: орфография', min: 8 },
      { id: '04-punctuation', title: 'Задания 16–21: пунктуация', min: 7 },
      { id: '05-essay', title: 'Задание 27: сочинение', min: 6 },
    ],
  },
]

const files = import.meta.glob('./books/*/*.md', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>

export function chapterKey(book: string, ch: string) {
  return `${book}/${ch}`
}

export async function loadChapter(book: string, ch: string): Promise<string | null> {
  const f = files[`./books/${book}/${ch}.md`]
  return f ? f() : null
}

export function findChapter(book: string, ch: string) {
  const b = BOOKS.find((x) => x.id === book)
  const i = b?.chapters.findIndex((c) => c.id === ch) ?? -1
  if (!b || i < 0) return null
  return { book: b, chapter: b.chapters[i], prev: b.chapters[i - 1], next: b.chapters[i + 1] }
}

/** тема квизов → глава учебника ML (первая подходящая) */
export const TOPIC_CHAPTER: Record<string, string> = Object.fromEntries(
  [...BOOKS.find((b) => b.id === 'ml')!.chapters.filter((c) => c.topic).reverse().map((c) => [c.topic!, `ml/${c.id}`]), ['bugs', 'ml/16-ml-tour'], ['ege-math', 'math/01-strategy'], ['ege-inf', 'inf/01-strategy'], ['ege-rus', 'rus/02-norms']],
)
