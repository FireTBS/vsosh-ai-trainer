// Путь Kaggle: соревнования и курсы по порядку, от первого сабмита до ML-тура олимпиады.
import { Link } from 'react-router-dom'
import { db } from '../../db/db'
import { todayISO } from '../../lib/dates'
import { useAcademyData } from '../../lib/useAcademy'
import { markActivity } from '../../db/actions'

interface Step { id: string; title: string; what: string; goal: string; links: { t: string; u: string }[] }

const STEPS: Step[] = [
  { id: 'learn-intro', title: 'Курс Intro to Machine Learning', what: 'Короткий курс Kaggle Learn: деревья, валидация, случайный лес, первый сабмит. Около 3 часов, задания в ноутбуках прямо в браузере.', goal: 'Пройти все уроки и получить сертификат курса.', links: [{ t: 'Intro to ML', u: 'https://www.kaggle.com/learn/intro-to-machine-learning' }, { t: 'Pandas', u: 'https://www.kaggle.com/learn/pandas' }] },
  { id: 'titanic', title: 'Titanic: первый сабмит', what: 'Бинарная классификация: кто выжил. Пропуски (возраст, каюта), категории (пол, порт), простые новые признаки (размер семьи, титул из имени).', goal: 'Бейзлайн «все женщины выжили» → логистическая регрессия → случайный лес. Accuracy на лидерборде выше 0,77.', links: [{ t: 'Соревнование Titanic', u: 'https://www.kaggle.com/competitions/titanic' }] },
  { id: 'learn-inter', title: 'Курс Intermediate ML', what: 'Пропуски, категориальные признаки, пайплайны, кросс-валидация, XGBoost и утечки данных — то, что спрашивают на олимпиаде в теории.', goal: 'Пройти курс, переделать Titanic через Pipeline и кросс-валидацию.', links: [{ t: 'Intermediate ML', u: 'https://www.kaggle.com/learn/intermediate-machine-learning' }] },
  { id: 'house', title: 'House Prices: регрессия', what: 'Предсказание цены дома по 79 признакам. Метрика — RMSE логарифма цены, поэтому обучаемся на log(цены).', goal: 'Градиентный бустинг + обработка пропусков + логарифм таргета. Попасть в верхнюю половину лидерборда.', links: [{ t: 'House Prices', u: 'https://www.kaggle.com/competitions/house-prices-advanced-regression-techniques' }, { t: 'Feature Engineering', u: 'https://www.kaggle.com/learn/feature-engineering' }] },
  { id: 'spaceship', title: 'Spaceship Titanic', what: 'Похоже на Titanic, но признаков больше: траты по категориям, каюта вида «палуба/номер/сторона» — нужно разбирать строки на признаки.', goal: 'Самостоятельно, без чужих ноутбуков: валидация, признаки, бустинг. Accuracy выше 0,80.', links: [{ t: 'Spaceship Titanic', u: 'https://www.kaggle.com/competitions/spaceship-titanic' }] },
  { id: 'digits', title: 'Digit Recognizer: первая нейросеть', what: 'MNIST: картинки 28×28. Сначала логистическая регрессия на пикселях, потом полносвязная сеть, потом свёрточная.', goal: 'CNN на PyTorch или Keras с точностью выше 0,99.', links: [{ t: 'Digit Recognizer', u: 'https://www.kaggle.com/competitions/digit-recognizer' }, { t: 'Intro to Deep Learning', u: 'https://www.kaggle.com/learn/intro-to-deep-learning' }, { t: 'Computer Vision', u: 'https://www.kaggle.com/learn/computer-vision' }] },
  { id: 'tweets', title: 'Disaster Tweets: тексты', what: 'Классификация твитов: о реальной катастрофе или нет. Метрика F1.', goal: 'TF-IDF + логистическая регрессия, подбор порога под F1; затем дообучение готового трансформера.', links: [{ t: 'NLP Getting Started', u: 'https://www.kaggle.com/competitions/nlp-getting-started' }] },
  { id: 'playground', title: 'Playground Series: на время', what: 'Каждый месяц новое учебное соревнование на табличных данных. Лучшая имитация ML-тура регионального этапа.', goal: 'Взять свежий Playground и за 5 часов (как на туре) пройти путь от данных до сильного сабмита. Повторять раз в месяц.', links: [{ t: 'Соревнования Kaggle', u: 'https://www.kaggle.com/competitions' }] },
]

export default function KaggleScreen() {
  const data = useAcademyData()
  const done = new Set(data?.reads.filter((r) => r.id.startsWith('kaggle/')).map((r) => r.id.slice(7)) ?? [])
  const toggle = async (id: string) => {
    if (done.has(id)) await db.chapterReads.delete(`kaggle/${id}`)
    else { await db.chapterReads.put({ id: `kaggle/${id}`, date: todayISO() }); await markActivity('practiced') }
  }
  return (
    <>
      <Link to="/academy" className="text-sm text-blue-700 underline dark:text-blue-400">← Академия</Link>
      <h1 className="mb-1 mt-1 text-2xl font-bold">📊 Путь Kaggle</h1>
      <p className="mb-2 text-slate-600 dark:text-slate-400">Восемь шагов от первого сабмита до тренировки ML-тура. Делается на компьютере, вечером или в выходные. Пройдено {done.size} из {STEPS.length}.</p>
      <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">Правило: сначала решай сам, чужие ноутбуки открывай только после своего сабмита. На олимпиаде подсказок не будет.</p>
      <ol className="space-y-3">
        {STEPS.map((s, i) => (
          <li key={s.id} className={`rounded-2xl p-4 ring-1 ${done.has(s.id) ? 'bg-green-50 ring-green-300 dark:bg-green-950/40 dark:ring-green-800' : 'bg-white ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'}`}>
            <p className="text-xs font-semibold text-slate-500">Шаг {i + 1}</p>
            <h2 className="text-lg font-bold">{s.title}</h2>
            <p className="mt-1 text-[15px]">{s.what}</p>
            <p className="mt-2 text-[15px]"><b>Цель:</b> {s.goal}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {s.links.map((l) => <a key={l.u} href={l.u} target="_blank" rel="noreferrer" className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-blue-700 dark:bg-slate-800 dark:text-blue-400">{l.t} ↗</a>)}
            </div>
            <button type="button" onClick={() => toggle(s.id)} className={`mt-3 w-full rounded-xl py-2.5 font-semibold ${done.has(s.id) ? 'text-green-800 ring-1 ring-green-400 dark:text-green-300' : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'}`}>
              {done.has(s.id) ? '✓ Сделано' : 'Отметить выполненным'}
            </button>
          </li>
        ))}
      </ol>
    </>
  )
}
