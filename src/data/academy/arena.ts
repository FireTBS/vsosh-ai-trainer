// Арена: мини-соревнования как на Kaggle и ML-туре ВсОШ, прямо в телефоне.
// Данные генерируются кодом (src/data/academy/arenaGen.ts), правильные ответы теста скрыты от решения.
import { ARENA_GEN } from './arenaGen.ts'

export type Metric = 'auc' | 'rmse' | 'f1' | 'acc'

export interface Comp {
  id: string
  title: string
  icon: string
  metric: Metric
  /** столбец ответа в submission.csv */
  target: string
  /** пороги медалей; для rmse — чем меньше, тем лучше */
  medals: [number, number, number]
  about: string
  starter: string
  gen: string
}

export const METRIC_NAME: Record<Metric, string> = { auc: 'ROC-AUC', rmse: 'RMSE', f1: 'F1', acc: 'Accuracy' }
export const lowerBetter = (m: Metric) => m === 'rmse'

export const COMPS: Comp[] = [
  {
    id: 'churn', title: 'Отток абонентов', icon: '📉', metric: 'auc', target: 'churn', medals: [0.74, 0.75, 0.76], gen: ARENA_GEN.churn,
    about: `Оператор хочет заранее знать, кто из абонентов уйдёт. В \`train.csv\` 3000 абонентов с ответом \`churn\` (1 — ушёл), в \`test.csv\` — 2000 без ответа.

Признаки: возраст, сколько месяцев с оператором, тариф (\`Старт\`, \`Плюс\`, \`Макс\`), платёж в месяц (есть пропуски), обращения в поддержку, город, пользуется ли приложением.

**Метрика:** ROC-AUC по вероятностям. Сдайте \`submission.csv\` со столбцами \`id\` и \`churn\` (вероятность ухода).

Подсказки: категориальные признаки нужно закодировать, пропуски — заполнить. Сравни логистическую регрессию и бустинг на кросс-валидации: на шумных данных простая модель иногда выигрывает.`,
    starter: `import pandas as pd
from sklearn.linear_model import LogisticRegression

train = pd.read_csv('train.csv')
test = pd.read_csv('test.csv')
print(train.head())
print(train.isna().sum())

# Бейзлайн: только числовые признаки без пропусков
cols = ['age', 'tenure_months', 'support_calls', 'uses_app']
model = LogisticRegression(max_iter=1000).fit(train[cols], train['churn'])
pred = model.predict_proba(test[cols])[:, 1]

pd.DataFrame({'id': test['id'], 'churn': pred}).to_csv('submission.csv', index=False)
`,
  },
  {
    id: 'flats', title: 'Цена квартиры в Петербурге', icon: '🏠', metric: 'rmse', target: 'price_mln', medals: [1.5, 1.15, 1.05], gen: ARENA_GEN.flats,
    about: `Предскажите цену квартиры в миллионах рублей. В \`train.csv\` 3500 квартир с ценой \`price_mln\`, в \`test.csv\` 1500. Данные синтетические, но устроены как настоящие: район, комнаты, площадь, этаж, этажность, год постройки, минуты до метро.

**Метрика:** RMSE (чем меньше, тем лучше). Сдайте \`submission.csv\` со столбцами \`id\` и \`price_mln\`.

Подсказки: цена зависит от площади **умноженной** на цену метра в районе — линейная модель на сырых признаках этого не видит. Попробуй признак «район × площадь» или бустинг. Первый и последний этаж обычно дешевле.`,
    starter: `import pandas as pd
from sklearn.linear_model import LinearRegression

train = pd.read_csv('train.csv')
test = pd.read_csv('test.csv')
print(train.describe())

cols = ['rooms', 'area_m2', 'floor', 'floors_total', 'year_built', 'metro_minutes']
model = LinearRegression().fit(train[cols], train['price_mln'])
pred = model.predict(test[cols])

pd.DataFrame({'id': test['id'], 'price_mln': pred}).to_csv('submission.csv', index=False)
`,
  },
  {
    id: 'reviews', title: 'Тональность отзывов', icon: '💬', metric: 'f1', target: 'positive', medals: [0.75, 0.8, 0.835], gen: ARENA_GEN.reviews,
    about: `Короткие отзывы о приложениях и курсах. Нужно понять, положительный отзыв (\`positive = 1\`) или нет. В \`train.csv\` 2500 отзывов, в \`test.csv\` 1500. Около 10% разметки — шум, как в жизни.

**Метрика:** F1 для класса 1. Сдайте \`submission.csv\` со столбцами \`id\` и \`positive\` (0 или 1).

Подсказка: в отзывах бывает «не удобный» и «не ужасный». Мешок отдельных слов теряет отрицание — посмотри на \`ngram_range\` в \`CountVectorizer\`.`,
    starter: `import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression

train = pd.read_csv('train.csv')
test = pd.read_csv('test.csv')
print(train.sample(5, random_state=0))

vec = CountVectorizer()
X = vec.fit_transform(train['text'])
model = LogisticRegression(max_iter=1000).fit(X, train['positive'])
pred = model.predict(vec.transform(test['text']))

pd.DataFrame({'id': test['id'], 'positive': pred}).to_csv('submission.csv', index=False)
`,
  },
  {
    id: 'activity', title: 'Что делает человек', icon: '🏃', metric: 'acc', target: 'activity', medals: [0.875, 0.905, 0.93], gen: ARENA_GEN.activity,
    about: `По данным акселерометра, гироскопа и GPS телефона определите занятие: \`сидит\`, \`идёт\`, \`бежит\`, \`едет\`. В \`train.csv\` 2500 замеров, в \`test.csv\` 1500. Скорость по GPS пропадает примерно в 30% замеров.

**Метрика:** accuracy. Сдайте \`submission.csv\` со столбцами \`id\` и \`activity\` (название класса).

Подсказки: «едет» и «сидит» похожи по тряске, но различаются скоростью. Модели, которые сами умеют пропуски (\`HistGradientBoostingClassifier\`), здесь удобны. Масштабирование важно для kNN и логистической регрессии.`,
    starter: `import pandas as pd
from sklearn.neighbors import KNeighborsClassifier

train = pd.read_csv('train.csv')
test = pd.read_csv('test.csv')
print(train['activity'].value_counts())

cols = ['acc_std_x', 'acc_std_y', 'acc_mean_z', 'gyro_std']
model = KNeighborsClassifier(n_neighbors=5).fit(train[cols], train['activity'])
pred = model.predict(test[cols])

pd.DataFrame({'id': test['id'], 'activity': pred}).to_csv('submission.csv', index=False)
`,
  },
]

export const RESULT_MARK = '@@ARENA '

/** Программа для Pyodide: генерирует данные, запускает решение в отдельном пространстве имён и считает метрику. */
export function arenaHarness(c: Comp, user: string): string {
  return `
import os, json as __j
os.makedirs('/arena/${c.id}', exist_ok=True)
os.chdir('/arena/${c.id}')
for __f in ('submission.csv',):
    if os.path.exists(__f): os.remove(__f)
${c.gen}
__Y = _Y
del _Y
__ns = {'__name__': '__main__'}
exec(compile(__j.loads(${JSON.stringify(JSON.stringify(user))}), 'solution.py', 'exec'), __ns)
import numpy as __np, pandas as __pd
def __res(**k): print(${JSON.stringify(RESULT_MARK)} + __j.dumps(k, ensure_ascii=False))
if not os.path.exists('submission.csv'):
    __res(error='Файл submission.csv не создан. Сохрани его: df.to_csv("submission.csv", index=False)')
else:
    __s = __pd.read_csv('submission.csv')
    __t = __pd.read_csv('test.csv')[['id']]
    if 'id' not in __s or '${c.target}' not in __s:
        __res(error='В submission.csv нужны столбцы id и ${c.target}. Сейчас: ' + ', '.join(map(str, __s.columns)))
    elif len(__s) != len(__t) or set(__s['id']) != set(__t['id']):
        __res(error=f'Нужно ровно {len(__t)} строк с id из test.csv, а в файле {len(__s)}')
    else:
        __m = __t.merge(__s, on='id', how='left')
        __p = __m['${c.target}'].values
        __y = __np.asarray(__Y)
        if ${c.metric === 'acc' ? 'False' : '__pd.isna(__p).any()'}:
            __res(error='В ответах есть пропуски (NaN)')
        else:
${metricCode(c.metric)}
`
}

function metricCode(m: Metric): string {
  const ind = '            '
  const lines: Record<Metric, string[]> = {
    auc: [
      '__p = __p.astype(float)',
      '__r = __pd.Series(__p).rank().values',
      '__n1 = int((__y == 1).sum()); __n0 = len(__y) - __n1',
      '__score = (__r[__y == 1].sum() - __n1 * (__n1 + 1) / 2) / (__n1 * __n0)',
      '__res(score=float(__score))',
    ],
    rmse: ['__res(score=float(__np.sqrt(__np.mean((__p.astype(float) - __y) ** 2))))'],
    f1: [
      '__p = __np.asarray(__p).astype(int)',
      '__tp = int(((__p == 1) & (__y == 1)).sum()); __fp = int(((__p == 1) & (__y == 0)).sum()); __fn = int(((__p == 0) & (__y == 1)).sum())',
      '__res(score=float(2 * __tp / (2 * __tp + __fp + __fn)) if __tp else 0.0)',
    ],
    acc: ['__res(score=float(__np.mean(__np.asarray(__p).astype(str) == __y.astype(str))))'],
  }
  return lines[m].map((l) => ind + l).join('\n')
}

export function medalOf(c: Comp, score: number): 0 | 1 | 2 | 3 {
  const better = (a: number, b: number) => (lowerBetter(c.metric) ? a <= b : a >= b)
  return better(score, c.medals[2]) ? 3 : better(score, c.medals[1]) ? 2 : better(score, c.medals[0]) ? 1 : 0
}
