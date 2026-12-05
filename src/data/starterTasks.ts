// Стартовый набор банка задач: ВсОШ, профиль «Искусственный интеллект», сезон 2025/26.
// Только метаданные и ссылки на официальные PDF условий и разборы (тексты задач не копируются).
// Источники: https://vsosh.yandex.ru/ai/archive/regional-final и https://contest.yandex.ru/roiarchive/
// Темы и сложность (1–5) — оценка по условиям и разборам, их можно менять в приложении.
import type { Task } from '../db/types'

interface Starter {
  stage: string
  tour: number
  letter: string
  title: string
  topics: string[]
  difficulty: Task['difficulty']
  kind: string
  url: string
  editorial: string
  edLabel: string
}

const STARTER: Starter[] = [
  {
    "stage": "региональный",
    "tour": 1,
    "letter": "A",
    "title": "Натуральные числа",
    "topics": [
      "a-nt"
    ],
    "difficulty": 2,
    "kind": "ответ",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day1/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day1/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 1,
    "letter": "B",
    "title": "Матрицы и забытые активации",
    "topics": [
      "a-mat",
      "a-vec"
    ],
    "difficulty": 2,
    "kind": "ответ",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day1/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day1/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 1,
    "letter": "C",
    "title": "Среднее и медиана",
    "topics": [
      "a-stat",
      "a-optim"
    ],
    "difficulty": 4,
    "kind": "ответ",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day1/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day1/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 1,
    "letter": "D",
    "title": "MAE",
    "topics": [
      "d-linreg",
      "d-m-reg"
    ],
    "difficulty": 3,
    "kind": "ответ",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day1/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day1/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 1,
    "letter": "E",
    "title": "Прямая крутится",
    "topics": [
      "d-m-class",
      "a-geom"
    ],
    "difficulty": 4,
    "kind": "ответ",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day1/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day1/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 1,
    "letter": "F",
    "title": "NLP",
    "topics": [
      "a-prob",
      "a-expvar"
    ],
    "difficulty": 3,
    "kind": "ответ",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day1/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day1/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 1,
    "letter": "G",
    "title": "Отрезки",
    "topics": [
      "a-comb",
      "c-dp"
    ],
    "difficulty": 4,
    "kind": "ответ",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day1/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day1/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 1,
    "letter": "H",
    "title": "Одинокий круг",
    "topics": [
      "d-feat",
      "d-setup",
      "a-geom"
    ],
    "difficulty": 3,
    "kind": "код",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day1/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day1/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 2,
    "letter": "A",
    "title": "Острова рекомендаций",
    "topics": [
      "b-pd-io",
      "b-pd-group",
      "c-graph",
      "d-rank"
    ],
    "difficulty": 2,
    "kind": "ответы и CSV",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day2/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day2/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 2,
    "letter": "B",
    "title": "Кластеризация",
    "topics": [
      "d-cluster",
      "d-feat"
    ],
    "difficulty": 3,
    "kind": "CSV, метрика ARI",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day2/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day2/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 2,
    "letter": "C",
    "title": "Стоимость аренды квартир",
    "topics": [
      "b-clean",
      "b-missing",
      "d-boost"
    ],
    "difficulty": 3,
    "kind": "CSV, метрика RMSE",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day2/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day2/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "региональный",
    "tour": 2,
    "letter": "D",
    "title": "Марсианский Архивариус",
    "topics": [
      "d-setup",
      "d-knn"
    ],
    "difficulty": 4,
    "kind": "CSV, метрика accuracy",
    "url": "https://yastatic.net/s3/contest/roi/2026/ml/day2/statements.pdf",
    "editorial": "https://yastatic.net/s3/contest/roi/2026/ml/day2/editorial.html",
    "edLabel": "разбор"
  },
  {
    "stage": "заключительный",
    "tour": 1,
    "letter": "A",
    "title": "Прямая снова крутится",
    "topics": [
      "a-vec",
      "a-logic"
    ],
    "difficulty": 2,
    "kind": "ответ",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur1-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240169",
    "edLabel": "видеоразбор"
  },
  {
    "stage": "заключительный",
    "tour": 1,
    "letter": "B",
    "title": "Генератор случайности",
    "topics": [
      "a-prob",
      "a-distr"
    ],
    "difficulty": 2,
    "kind": "ответ",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur1-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240169",
    "edLabel": "видеоразбор"
  },
  {
    "stage": "заключительный",
    "tour": 1,
    "letter": "C",
    "title": "Градиентный спуск на листочке",
    "topics": [
      "d-gd",
      "a-grad"
    ],
    "difficulty": 5,
    "kind": "доказательство",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur1-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240169",
    "edLabel": "видеоразбор"
  },
  {
    "stage": "заключительный",
    "tour": 1,
    "letter": "D",
    "title": "Лазер",
    "topics": [
      "a-comb",
      "a-mat",
      "a-geom"
    ],
    "difficulty": 5,
    "kind": "ответ",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur1-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240169",
    "edLabel": "видеоразбор"
  },
  {
    "stage": "заключительный",
    "tour": 1,
    "letter": "E",
    "title": "Новая выборка",
    "topics": [
      "d-linreg",
      "d-m-reg"
    ],
    "difficulty": 3,
    "kind": "формула",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur1-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240169",
    "edLabel": "видеоразбор"
  },
  {
    "stage": "заключительный",
    "tour": 1,
    "letter": "F",
    "title": "Вымышленная ситуация",
    "topics": [
      "a-comb",
      "a-logic"
    ],
    "difficulty": 5,
    "kind": "ответ и доказательство",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur1-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240169",
    "edLabel": "видеоразбор"
  },
  {
    "stage": "заключительный",
    "tour": 2,
    "letter": "A",
    "title": "Что посмотреть?",
    "topics": [
      "b-pd-io",
      "b-pd-group",
      "b-basics",
      "d-rank"
    ],
    "difficulty": 3,
    "kind": "CSV по правилам",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur2-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240167",
    "edLabel": "видеоразбор"
  },
  {
    "stage": "заключительный",
    "tour": 2,
    "letter": "B",
    "title": "Сейсмоактивный остров",
    "topics": [
      "d-cluster",
      "b-numpy",
      "b-missing",
      "d-ts"
    ],
    "difficulty": 4,
    "kind": "CSV + ноутбук, метрика ARI",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur2-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240167",
    "edLabel": "видеоразбор"
  },
  {
    "stage": "заключительный",
    "tour": 2,
    "letter": "C",
    "title": "Ошибка новичка",
    "topics": [
      "d-m-class",
      "d-valid",
      "d-feat"
    ],
    "difficulty": 3,
    "kind": "CSV + ноутбук, метрика F1",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur2-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240167",
    "edLabel": "видеоразбор"
  },
  {
    "stage": "заключительный",
    "tour": 2,
    "letter": "D",
    "title": "Наследие Человечества",
    "topics": [
      "d-knn",
      "d-nlp"
    ],
    "difficulty": 4,
    "kind": "CSV + ноутбук, accuracy",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur2-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240167",
    "edLabel": "видеоразбор"
  },
  {
    "stage": "заключительный",
    "tour": 2,
    "letter": "E",
    "title": "Подозрительные пирожные",
    "topics": [
      "d-nn",
      "d-cv"
    ],
    "difficulty": 4,
    "kind": "CSV + ноутбук, Recall@1000",
    "url": "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2025-26/final/ai/tasks-ai-9-11-tur2-final-25-26.pdf",
    "editorial": "https://vkvideo.ru/video-220652761_456240167",
    "edLabel": "видеоразбор"
  }
]


// Районный этап СПб, 4.12.2025 (тот же формат, что у района 2026/27): архив Центра олимпиад СПб.
const SPB_DISTRICT: Starter[] = [
  { stage: 'районный СПб', tour: 1, letter: 'A', title: 'Род слов', topics: ['b-basics', 'c-str'], difficulty: 2, kind: 'код', url: 'https://olymp.academtalant.ru/archivedistrictvseros', editorial: 'https://olymp.academtalant.ru/vseros_district_razbor', edLabel: 'видеоразбор' },
  { stage: 'районный СПб', tour: 1, letter: 'B', title: 'Род слов — обучаем ИИ', topics: ['b-basics', 'd-setup'], difficulty: 3, kind: 'файл .txt', url: 'https://olymp.academtalant.ru/archivedistrictvseros', editorial: 'https://olymp.academtalant.ru/vseros_district_razbor', edLabel: 'видеоразбор' },
  { stage: 'районный СПб', tour: 1, letter: 'C', title: 'Обновление базы данных', topics: ['a-prob', 'c-tree'], difficulty: 3, kind: 'ответ', url: 'https://olymp.academtalant.ru/archivedistrictvseros', editorial: 'https://olymp.academtalant.ru/vseros_district_razbor', edLabel: 'видеоразбор' },
  { stage: 'районный СПб', tour: 1, letter: 'D', title: 'Обновление базы данных — часть 2', topics: ['a-prob', 'a-comb', 'c-dp'], difficulty: 4, kind: 'ответ', url: 'https://olymp.academtalant.ru/archivedistrictvseros', editorial: 'https://olymp.academtalant.ru/vseros_district_razbor', edLabel: 'видеоразбор' },
  { stage: 'районный СПб', tour: 1, letter: 'E', title: '1-HOT кодирование', topics: ['b-basics', 'b-cat'], difficulty: 1, kind: 'код', url: 'https://olymp.academtalant.ru/archivedistrictvseros', editorial: 'https://olymp.academtalant.ru/vseros_district_razbor', edLabel: 'видеоразбор' },
  { stage: 'районный СПб', tour: 1, letter: 'F', title: 'Квадратный корень', topics: ['a-mat'], difficulty: 3, kind: 'код', url: 'https://olymp.academtalant.ru/archivedistrictvseros', editorial: 'https://olymp.academtalant.ru/vseros_district_razbor', edLabel: 'видеоразбор' },
  { stage: 'районный СПб', tour: 1, letter: 'G', title: 'Ограничение скорости', topics: ['c-str', 'b-func'], difficulty: 3, kind: 'код', url: 'https://olymp.academtalant.ru/archivedistrictvseros', editorial: 'https://olymp.academtalant.ru/vseros_district_razbor', edLabel: 'видеоразбор' },
  { stage: 'районный СПб', tour: 1, letter: 'H', title: 'Высокий спрос', topics: ['c-bs', 'a-nt'], difficulty: 4, kind: 'код', url: 'https://olymp.academtalant.ru/archivedistrictvseros', editorial: 'https://olymp.academtalant.ru/vseros_district_razbor', edLabel: 'видеоразбор' },
]

export const STARTER_SOURCE = 'ВсОШ ИИ'

export function starterTasks(): Task[] {
  const id = (s: Starter) =>
    s.stage === 'районный СПб' ? `vsosh-ai-2025-spb-dist-${s.letter}` : `vsosh-ai-2026-${s.stage === 'региональный' ? 'reg' : 'final'}-${s.tour}${s.letter}`
  return [...SPB_DISTRICT, ...STARTER].map((s) => ({
    id: id(s),
    source: STARTER_SOURCE,
    year: s.stage === 'районный СПб' ? 2025 : 2026,
    stage: s.stage === 'районный СПб' ? `районный СПб, задача ${s.letter}` : `${s.stage}, тур ${s.tour}, задача ${s.letter}`,
    grade: 11,
    topicIds: s.topics,
    difficulty: s.difficulty,
    url: s.url,
    notes: `«${s.title}». Тип: ${s.kind}. ${s.stage === 'районный СПб' ? 'Условия: архив районного этапа → Информатика → 2025-2026 → Искусственный интеллект' : 'Условие в PDF тура'}, задача ${s.letter}. ${s.edLabel === 'разбор' ? 'Разбор' : 'Видеоразбор тура'}: ${s.editorial}`,
  }))
}
