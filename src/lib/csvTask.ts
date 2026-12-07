// Задача на анализ CSV для пробного тура «как район»: данные генерируются по seed, ответ считается здесь же.
// Формат как на районе СПб: два файла с разделителем «;» и строкой заголовка, связь по id, сдаётся число.
import { rng } from '../data/academy/gen'

export interface CsvFile { name: string; text: string }
export interface CsvTask {
  seed: number
  title: string
  statement: string
  files: CsvFile[]
  /** правильные числа ответа, по порядку */
  answer: number[]
  /** разбор с кодом, показывается после тура */
  why: string
}

const round6 = (x: number) => Math.round(x * 1e6) / 1e6
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length

function sensors(seed: number): CsvTask {
  const r = rng(seed)
  const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
  const cities = ['Kazan', 'Omsk', 'Perm', 'Tula', 'Sochi', 'Tver', 'Ufa'].slice(0, int(4, 7))
  const types = ['in', 'out']
  const nS = int(40, 70)
  const sens: { id: number; city: string; type: string }[] = []
  for (let i = 0; i < nS; i++) sens.push({ id: 100 + i * int(1, 3), city: cities[int(0, cities.length - 1)], type: types[int(0, 1)] })
  const rows: string[] = ['reading_id;sensor_id;hour;temp']
  const temps = new Map<number, number[]>()
  let rid = 1
  for (const s of sens) {
    const k = int(0, 7)
    const base = s.type === 'in' ? 21 : int(-12, 8)
    for (let j = 0; j < k; j++) {
      const t = Math.round((base + (r() - 0.5) * 8) * 10) / 10
      rows.push(`${rid++};${s.id};${int(0, 23)};${t}`)
      temps.set(s.id, [...(temps.get(s.id) ?? []), t])
    }
  }
  // перемешиваем строки измерений, заголовок оставляем
  const body = rows.slice(1)
  for (let i = body.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [body[i], body[j]] = [body[j], body[i]] }
  const readings = [rows[0], ...body].join('\n') + '\n'
  const sensorsCsv = ['sensor_id;city;place', ...sens.map((s) => `${s.id};${s.city};${s.type}`)].join('\n') + '\n'
  // ответ: по каждому городу, где есть датчики обоих типов с >= 3 измерениями, разность средних in − out
  const by = new Map<string, { in: number[]; out: number[] }>()
  for (const s of sens) {
    const t = temps.get(s.id) ?? []
    if (t.length < 3) continue
    const g = by.get(s.city) ?? { in: [], out: [] }
    g[s.type as 'in' | 'out'].push(mean(t))
    by.set(s.city, g)
  }
  const diffs = [...by.values()].filter((g) => g.in.length && g.out.length).map((g) => mean(g.in) - mean(g.out))
  if (diffs.length < 2) return sensors(seed + 1)
  return {
    seed, title: 'Датчики температуры',
    statement: `Метеосеть выгрузила два файла (разделитель «;», первая строка — заголовок):

- \`readings.csv\`: \`reading_id;sensor_id;hour;temp\` — одно измерение температуры;
- \`sensors.csv\`: \`sensor_id;city;place\` — город датчика и где он стоит: \`in\` (в помещении) или \`out\` (на улице).

Учитывайте только датчики, у которых **не меньше трёх** измерений. Для каждого такого датчика найдите среднюю температуру. Затем для каждого города, где есть учтённые датчики **обоих** типов, найдите разность: среднее средних по \`in\` минус среднее средних по \`out\`.

Сдайте два числа через пробел: **наибольшую** и **наименьшую** разность. Точность $10^{-6}$.`,
    files: [{ name: 'readings.csv', text: readings }, { name: 'sensors.csv', text: sensorsCsv }],
    answer: [round6(Math.max(...diffs)), round6(Math.min(...diffs))],
    why: `Это та же схема, что в задаче I района СПб 2025: склеить по id, отфильтровать по числу записей, усреднить на двух уровнях.

\`\`\`python
import pandas as pd
r = pd.read_csv('readings.csv', sep=';')
s = pd.read_csv('sensors.csv', sep=';')
per = r.groupby('sensor_id')['temp'].agg(['mean', 'count']).reset_index()
per = per[per['count'] >= 3].merge(s, on='sensor_id')
t = per.pivot_table(index='city', columns='place', values='mean').dropna()
d = t['in'] - t['out']
print(f'{d.max():.6f} {d.min():.6f}')
\`\`\`

Ловушки: усреднять нужно **средние датчиков**, а не все измерения подряд; датчики с 0–2 измерениями выбрасываются целиком; города, где нет одного из типов, не участвуют (\`dropna\`).`,
  }
}

function shop(seed: number): CsvTask {
  const r = rng(seed)
  const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
  const groups = ['teen', 'young', 'adult', 'senior']
  const nU = int(50, 90)
  const users: { id: number; group: string }[] = []
  for (let i = 0; i < nU; i++) users.push({ id: 1000 + i, group: groups[int(0, 3)] })
  const rows = ['order_id;user_id;amount;status']
  const done = new Map<number, number[]>()
  let oid = 1
  for (const u of users) {
    const k = int(0, 6)
    for (let j = 0; j < k; j++) {
      const amount = int(1, 400) * 5
      const status = r() < 0.75 ? 'done' : r() < 0.5 ? 'cancel' : 'return'
      rows.push(`${oid++};${u.id};${amount};${status}`)
      if (status === 'done') done.set(u.id, [...(done.get(u.id) ?? []), amount])
    }
  }
  const body = rows.slice(1)
  for (let i = body.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [body[i], body[j]] = [body[j], body[i]] }
  const byGroup = new Map<string, number[]>()
  const grp = new Map(users.map((u) => [u.id, u.group]))
  for (const [id, a] of done) {
    if (a.length < 2) continue
    const g = grp.get(id)!
    byGroup.set(g, [...(byGroup.get(g) ?? []), mean(a)])
  }
  const avgs = [...byGroup.entries()].map(([g, a]) => [g, mean(a)] as const).sort((a, b) => b[1] - a[1])
  if (avgs.length < 2) return shop(seed + 1)
  return {
    seed, title: 'Средний чек',
    statement: `Интернет-магазин выгрузил два файла (разделитель «;», первая строка — заголовок):

- \`orders.csv\`: \`order_id;user_id;amount;status\`, статус \`done\` (оплачен), \`cancel\` или \`return\`;
- \`users.csv\`: \`user_id;age_group\`.

Учитывайте только **оплаченные** заказы и только покупателей, у которых таких заказов **не меньше двух**. Для каждого покупателя найдите средний чек (среднюю сумму его оплаченных заказов). Затем для каждой возрастной группы найдите среднее этих средних чеков.

Сдайте два числа через пробел: наибольшее среднее по группе и разность между наибольшим и наименьшим. Точность $10^{-6}$.`,
    files: [{ name: 'orders.csv', text: [rows[0], ...body].join('\n') + '\n' }, { name: 'users.csv', text: ['user_id;age_group', ...users.map((u) => `${u.id};${u.group}`)].join('\n') + '\n' }],
    answer: [round6(avgs[0][1]), round6(avgs[0][1] - avgs[avgs.length - 1][1])],
    why: `Фильтр по статусу → группировка по покупателю → фильтр по числу заказов → склейка с группами → второе усреднение.

\`\`\`python
import pandas as pd
o = pd.read_csv('orders.csv', sep=';')
u = pd.read_csv('users.csv', sep=';')
o = o[o['status'] == 'done']
per = o.groupby('user_id')['amount'].agg(['mean', 'count']).reset_index()
per = per[per['count'] >= 2].merge(u, on='user_id')
g = per.groupby('age_group')['mean'].mean()
print(f'{g.max():.6f} {g.max() - g.min():.6f}')
\`\`\`

Ловушки: сначала фильтр по статусу, потом подсчёт заказов (отменённые не считаются в «два заказа»); усредняются средние покупателей, а не все заказы группы.`,
  }
}

export function makeCsvTask(seed: number): CsvTask {
  return seed % 2 === 0 ? sensors(seed) : shop(seed)
}

/** «1.5 -2» → [1.5, -2]; запятая как десятичный разделитель тоже подходит */
export function parseNumbers(s: string): number[] {
  return s.trim().split(/[\s;]+/).filter(Boolean).map((x) => Number(x.replace(',', '.')))
}

/** сколько чисел ответа верны с абсолютной или относительной точностью 1e-6 */
export function csvCorrect(t: CsvTask, given: string): number {
  const g = parseNumbers(given)
  return t.answer.filter((a, i) => g[i] !== undefined && Number.isFinite(g[i]) && Math.abs(g[i] - a) <= 1e-6 * Math.max(1, Math.abs(a))).length
}
