// Генераторы задач: каждая задача строится по номеру (seed), ответ и подробный разбор считаются кодом.
// Так в Академии тысячи разных задач, и в каждой ответ точно верный.
import type { Level, Question } from '../../lib/academy'
import { EGE_GENERATORS } from './gen_ege.ts'
import { ML2_GENERATORS } from './gen_ml2.ts'

/** Детерминированный генератор случайных чисел (mulberry32) */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
type R = () => number
const int = (r: R, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
const pick = <T,>(r: R, xs: T[]) => xs[Math.floor(r() * xs.length)]

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
/** «3/4» или «2» */
export function frac(p: number, q: number): string {
  if (q < 0) { p = -p; q = -q }
  const g = gcd(p, q) || 1
  return q / g === 1 ? String(p / g) : `${p / g}/${q / g}`
}
/** 0,667 — по-русски, без лишних нулей */
export const fmt = (x: number, d = 3) => String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',')
const ans2 = (p: number, q: number) => [frac(p, q), (p / q).toFixed(2), (p / q).toFixed(3)]

function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  let c = 1
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i
  return Math.round(c)
}

interface Gen {
  kind: string
  topic: string
  level: Level
  make: (r: R) => Omit<Question, 'id' | 'topic' | 'level'>
  /** условие одинаковое, различаются варианты ответа */
  byOpts?: boolean
}

// ── Метрики классификации ─────────────────────────────────────────────────────
const METRICS: Gen[] = [
  {
    kind: 'cm-acc', topic: 'val', level: 1,
    make: (r) => {
      const tp = int(r, 5, 40), fp = int(r, 1, 20), fn = int(r, 1, 20), tn = int(r, 5, 60)
      const n = tp + fp + fn + tn
      return {
        q: `Матрица ошибок: TP = ${tp}, FP = ${fp}, FN = ${fn}, TN = ${tn}. Найдите accuracy (дробью или десятичной до сотых).`,
        ans: ans2(tp + tn, n), tol: 0.005,
        why: `Accuracy $= \\frac{TP + TN}{TP + FP + FN + TN} = \\frac{${tp} + ${tn}}{${n}} = \\frac{${tp + tn}}{${n}} \\approx ${fmt((tp + tn) / n)}$.`,
      }
    },
  },
  {
    kind: 'cm-prec', topic: 'val', level: 1,
    make: (r) => {
      const tp = int(r, 3, 40), fp = int(r, 1, 25), fn = int(r, 1, 25), tn = int(r, 5, 60)
      return {
        q: `TP = ${tp}, FP = ${fp}, FN = ${fn}, TN = ${tn}. Найдите precision (дробью или до сотых).`,
        ans: ans2(tp, tp + fp), tol: 0.005,
        why: `Precision — доля верных среди названных положительными: $\\frac{TP}{TP + FP} = \\frac{${tp}}{${tp + fp}} \\approx ${fmt(tp / (tp + fp))}$. FN и TN в формулу не входят — частая ловушка.`,
      }
    },
  },
  {
    kind: 'cm-rec', topic: 'val', level: 1,
    make: (r) => {
      const tp = int(r, 3, 40), fp = int(r, 1, 25), fn = int(r, 1, 25), tn = int(r, 5, 60)
      return {
        q: `TP = ${tp}, FP = ${fp}, FN = ${fn}, TN = ${tn}. Найдите recall (дробью или до сотых).`,
        ans: ans2(tp, tp + fn), tol: 0.005,
        why: `Recall — какую долю настоящих положительных нашли: $\\frac{TP}{TP + FN} = \\frac{${tp}}{${tp + fn}} \\approx ${fmt(tp / (tp + fn))}$.`,
      }
    },
  },
  {
    kind: 'cm-f1', topic: 'val', level: 2,
    make: (r) => {
      const tp = int(r, 3, 40), fp = int(r, 1, 25), fn = int(r, 1, 25), tn = int(r, 5, 60)
      return {
        q: `TP = ${tp}, FP = ${fp}, FN = ${fn}, TN = ${tn}. Найдите F1-меру (дробью или до сотых).`,
        ans: ans2(2 * tp, 2 * tp + fp + fn), tol: 0.005,
        why: `Быстрая формула: $F_1 = \\frac{2TP}{2TP + FP + FN} = \\frac{${2 * tp}}{${2 * tp} + ${fp} + ${fn}} = \\frac{${2 * tp}}{${2 * tp + fp + fn}} \\approx ${fmt((2 * tp) / (2 * tp + fp + fn))}$. Через precision ${fmt(tp / (tp + fp))} и recall ${fmt(tp / (tp + fn))}: $\\frac{2PR}{P + R}$ — то же самое.`,
      }
    },
  },
  {
    kind: 'cm-bacc', topic: 'val', level: 2,
    make: (r) => {
      const tp = int(r, 2, 20), fn = int(r, 1, 20), tn = int(r, 30, 150), fp = int(r, 1, 30)
      const rec = tp / (tp + fn), spec = tn / (tn + fp)
      const val = (rec + spec) / 2
      return {
        q: `TP = ${tp}, FN = ${fn}, TN = ${tn}, FP = ${fp}. Найдите balanced accuracy (до сотых).`,
        ans: [val.toFixed(2), val.toFixed(3)], tol: 0.006,
        why: `Balanced accuracy — среднее полноты по двум классам. Recall класса 1: $\\frac{${tp}}{${tp + fn}} \\approx ${fmt(rec)}$. Specificity (recall класса 0): $\\frac{${tn}}{${tn + fp}} \\approx ${fmt(spec)}$. Среднее $\\approx ${fmt(val)}$. Обычная accuracy была бы ${fmt((tp + tn) / (tp + tn + fp + fn))} — её завышает большой класс 0.`,
      }
    },
  },
  {
    kind: 'cm-from-lists', topic: 'val', level: 2,
    make: (r) => {
      const n = int(r, 6, 9)
      const y = Array.from({ length: n }, () => int(r, 0, 1))
      const p = y.map((v) => (r() < 0.7 ? v : 1 - v))
      if (!y.includes(1)) y[0] = 1
      if (!p.includes(1)) p[n - 1] = 1
      let tp = 0, fp = 0, fn = 0, tn = 0
      y.forEach((v, i) => { if (v && p[i]) tp++; else if (!v && p[i]) fp++; else if (v && !p[i]) fn++; else tn++ })
      return {
        q: `Истинные метки: ${y.join(', ')}. Предсказания: ${p.join(', ')}. Найдите recall (дробью или до сотых).`,
        ans: tp + fn ? ans2(tp, tp + fn) : ['0'], tol: 0.005,
        why: `Сравниваем попарно: TP = ${tp} (1 и 1), FP = ${fp} (0, но предсказано 1), FN = ${fn} (1, но предсказано 0), TN = ${tn}. Recall $= \\frac{TP}{TP + FN} = \\frac{${tp}}{${tp + fn}}$${tp + fn ? ` $\\approx ${fmt(tp / (tp + fn))}$` : ''}.`,
      }
    },
  },
  {
    kind: 'auc-pairs', topic: 'val', level: 3,
    make: (r) => {
      const all = new Set<number>()
      while (all.size < 5) all.add(int(r, 1, 99) / 100)
      const scores = [...all]
      const pos = scores.slice(0, 2), neg = scores.slice(2)
      let good = 0
      for (const a of pos) for (const b of neg) if (a > b) good++
      const total = pos.length * neg.length
      return {
        q: `Оценки модели для положительных объектов: ${pos.map((x) => fmt(x, 2)).join(' и ')}; для отрицательных: ${neg.map((x) => fmt(x, 2)).join(', ')}. Найдите ROC-AUC (дробью или до сотых).`,
        ans: ans2(good, total), tol: 0.005,
        why: `ROC-AUC = доля пар (положительный, отрицательный), где положительный получил оценку выше. Пар ${pos.length}·${neg.length} = ${total}. ${pos.map((a) => neg.map((b) => `(${fmt(a, 2)}; ${fmt(b, 2)}) ${a > b ? '✓' : '✗'}`).join(', ')).join(', ')}. Верно упорядочено ${good}, AUC $= ${frac(good, total)}$.`,
      }
    },
  },
  {
    kind: 'reg-mae-mse', topic: 'val', level: 1,
    make: (r) => {
      const n = int(r, 3, 5)
      const y = Array.from({ length: n }, () => int(r, 0, 20))
      const p = y.map((v) => v + int(r, -4, 4))
      const mse = r() < 0.5
      const errs = y.map((v, i) => p[i] - v)
      const sum = errs.reduce((a, e) => a + (mse ? e * e : Math.abs(e)), 0)
      return {
        q: `Истинные значения: ${y.join(', ')}. Предсказания: ${p.join(', ')}. Найдите ${mse ? 'MSE' : 'MAE'} (дробью или до сотых).`,
        ans: ans2(sum, n), tol: 0.005,
        why: `Ошибки: ${errs.join(', ')}. ${mse ? `MSE — среднее квадратов: (${errs.map((e) => `${e}²`).join(' + ')})/${n}` : `MAE — среднее модулей: (${errs.map((e) => `|${e}|`).join(' + ')})/${n}`} $= \\frac{${sum}}{${n}} \\approx ${fmt(sum / n)}$.`,
      }
    },
  },
]

// ── Оптимизация и градиенты ─────────────────────────────────────────────────────
const OPT: Gen[] = [
  {
    kind: 'gd-step', topic: 'lin', level: 1,
    make: (r) => {
      const a = int(r, -6, 8), w0 = int(r, -5, 5), lr = pick(r, [0.1, 0.2, 0.25, 0.5])
      const g = 2 * (w0 - a)
      const w1 = Math.round((w0 - lr * g) * 1000) / 1000
      return {
        q: `Функция $f(w) = (w ${a >= 0 ? '-' : '+'} ${Math.abs(a)})^2$. Сделайте один шаг градиентного спуска из $w = ${w0}$ с learning rate ${fmt(lr, 2)}. Чему станет $w$?`,
        ans: [String(w1), fmt(w1)], tol: 1e-6,
        why: `$f'(w) = 2(w ${a >= 0 ? '-' : '+'} ${Math.abs(a)})$, в точке ${w0}: $2 \\cdot (${w0 - a}) = ${g}$. Шаг: $w \\leftarrow w - \\eta f'(w) = ${w0} - ${fmt(lr, 2)} \\cdot (${g}) = ${fmt(w1)}$. Мы сдвинулись к минимуму $w = ${a}$.`,
      }
    },
  },
  {
    kind: 'gd-steps', topic: 'lin', level: 2,
    make: (r) => {
      const a = int(r, 1, 9), lr = pick(r, [0.25, 0.375, 0.125]), k = int(r, 2, 4)
      let w = 0
      for (let i = 0; i < k; i++) w -= lr * 2 * (w - a)
      const q = 1 - 2 * lr
      return {
        q: `$f(w) = (w - ${a})^2$, старт $w = 0$, learning rate ${fmt(lr, 3)}. Чему равно $w$ после ${k} шагов градиентного спуска? (до тысячных)`,
        ans: [String(Math.round(w * 1000) / 1000)], tol: 0.0006,
        why: `Шаг: $w \\leftarrow w - 2\\eta(w - ${a})$, то есть расстояние до минимума умножается на $1 - 2\\eta = ${fmt(q, 3)}$. Начальное расстояние ${a}, после ${k} шагов $${a} \\cdot ${fmt(q, 3)}^{${k}} \\approx ${fmt(a * q ** k)}$, значит $w \\approx ${a} - ${fmt(a * q ** k)} = ${fmt(w)}$.`,
      }
    },
  },
  {
    kind: 'const-mse', topic: 'math', level: 2,
    make: (r) => {
      const n = int(r, 4, 7)
      const y = Array.from({ length: n }, () => int(r, 0, 15)).sort((a, b) => a - b)
      const s = y.reduce((a, b) => a + b, 0)
      return {
        q: `Константная модель предсказывает одно число $c$ для всех объектов. Истинные значения: ${y.join(', ')}. Какое $c$ минимизирует сумму квадратов ошибок? (дробью или до сотых)`,
        ans: ans2(s, n), tol: 0.005,
        why: `$\\sum (y_i - c)^2$ — парабола по $c$, производная $-2\\sum(y_i - c) = 0$ даёт $c = \\bar y = \\frac{${s}}{${n}} \\approx ${fmt(s / n)}$. Для суммы модулей оптимумом была бы медиана.`,
      }
    },
  },
  {
    kind: 'const-mae', topic: 'math', level: 2,
    make: (r) => {
      const n = pick(r, [5, 7])
      const y = Array.from({ length: n }, () => int(r, 0, 30)).sort((a, b) => a - b)
      const med = y[(n - 1) / 2]
      return {
        q: `Константная модель: одно число $c$ для всех. Истинные значения: ${y.join(', ')}. Какое $c$ минимизирует сумму модулей ошибок $\\sum|y_i - c|$?`,
        ans: [String(med)],
        why: `Сумма модулей минимальна в медиане: если сдвинуть $c$ от медианы, точек «с одной стороны» станет больше, и сумма вырастет. Отсортировано: ${y.join(', ')}; среднее по порядку (${(n + 1) / 2}-е) значение — ${med}.`,
      }
    },
  },
  {
    kind: 'sq-min', topic: 'math', level: 2,
    make: (r) => {
      const a = int(r, 1, 5), b = int(r, -5, 5), c = int(r, 1, 3), d = int(r, -6, 6)
      // L = (y - a x - b)^2 + c (x - d)^2 + k,  минимум k
      const k = int(r, 0, 9)
      return {
        q: `Найдите минимальное значение функции $L(x, y) = (y - ${a}x ${b >= 0 ? '-' : '+'} ${Math.abs(b)})^2 + ${c}(x ${d >= 0 ? '-' : '+'} ${Math.abs(d)})^2 + ${k}$ и точку минимума. В ответ запишите $x + y$.`,
        ans: [String(d + a * d + b)],
        why: `Оба квадрата неотрицательны, поэтому $L \\ge ${k}$, и минимум достигается, когда оба равны нулю: $x = ${d}$, $y = ${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${a * d + b}$. Тогда $x + y = ${d + a * d + b}$, $L_{min} = ${k}$. На олимпиаде функцию часто сначала нужно привести к такому виду выделением полных квадратов.`,
      }
    },
  },
  {
    kind: 'sigmoid-z', topic: 'lin', level: 2,
    make: (r) => {
      const w1 = int(r, -3, 3), w2 = int(r, -3, 3), b = int(r, -3, 3), x1 = int(r, -2, 2), x2 = int(r, -2, 2)
      const z = w1 * x1 + w2 * x2 + b
      const cls = z > 0 ? 1 : z < 0 ? 0 : -1
      return {
        q: `Логистическая регрессия: $w = (${w1}, ${w2})$, $b = ${b}$. Объект $x = (${x1}, ${x2})$. Какой класс она предскажет при пороге 0,5?`,
        opts: ['Класс 1', 'Класс 0', 'Ровно на границе (p = 0,5)'],
        ans: cls === 1 ? 0 : cls === 0 ? 1 : 2,
        fixed: true,
        why: `$z = w^\\top x + b = ${w1}\\cdot(${x1}) + ${w2}\\cdot(${x2}) + (${b}) = ${z}$. $\\sigma(z) > 0{,}5 \\iff z > 0$, поэтому порог 0,5 по вероятности — это знак $z$. ${z > 0 ? 'z > 0 — класс 1.' : z < 0 ? 'z < 0 — класс 0.' : 'z = 0 — вероятность ровно 0,5, объект на разделяющей прямой.'}`,
      }
    },
  },
  {
    kind: 'backprop', topic: 'dl', level: 2,
    make: (r) => {
      const w1 = int(r, 1, 3), w2 = int(r, -3, 3) || 2, x = int(r, 1, 3), t = int(r, -5, 10)
      const z = w1 * x, h = Math.max(0, z), y = w2 * h
      const g = 2 * (y - t) * w2 * (z > 0 ? 1 : 0) * x
      return {
        q: `Сеть $y = w_2 \\cdot \\text{ReLU}(w_1 x)$, $w_1 = ${w1}$, $w_2 = ${w2}$, $x = ${x}$, потери $L = (y - ${t})^2$. Найдите $\\partial L / \\partial w_1$.`,
        ans: [String(g)],
        why: `Прямой проход: $z = ${w1}\\cdot${x} = ${z}$, $h = \\text{ReLU}(${z}) = ${h}$, $y = ${w2}\\cdot${h} = ${y}$. Правило цепочки: $\\frac{\\partial L}{\\partial w_1} = 2(y - ${t}) \\cdot w_2 \\cdot \\text{ReLU}'(z) \\cdot x = 2\\cdot(${y - t})\\cdot(${w2})\\cdot 1 \\cdot ${x} = ${g}$.`,
      }
    },
  },
]

// ── Деревья ───────────────────────────────────────────────────────────────────
const TREES: Gen[] = [
  {
    kind: 'gini', topic: 'trees', level: 2,
    make: (r) => {
      const a = int(r, 0, 12), b = int(r, 1, 12)
      const n = a + b
      const p = a * a + b * b
      return {
        q: `В узле дерева ${a} объектов класса A и ${b} класса B. Найдите индекс Джини (дробью или до сотых).`,
        ans: ans2(n * n - p, n * n), tol: 0.005,
        why: `$G = 1 - p_A^2 - p_B^2 = 1 - \\left(\\frac{${a}}{${n}}\\right)^2 - \\left(\\frac{${b}}{${n}}\\right)^2 = \\frac{${n * n} - ${p}}{${n * n}} = ${frac(n * n - p, n * n)} \\approx ${fmt((n * n - p) / (n * n))}$. Чистый узел имеет $G = 0$, 50/50 — 0,5.`,
      }
    },
  },
  {
    kind: 'leaf-mean', topic: 'trees', level: 1,
    make: (r) => {
      const k = int(r, 2, 5)
      const ys = Array.from({ length: k }, () => int(r, 0, 30))
      const s = ys.reduce((a, b) => a + b, 0)
      return {
        q: `В лист регрессионного дерева (критерий MSE) попали объекты с ответами ${ys.join(', ')}. Что предскажет лист? (дробью или до сотых)`,
        ans: ans2(s, k), tol: 0.005,
        why: `Для MSE оптимальная константа — среднее: $\\frac{${ys.join(' + ')}}{${k}} = ${frac(s, k)} \\approx ${fmt(s / k)}$.`,
      }
    },
  },
  {
    kind: 'boost', topic: 'trees', level: 2,
    make: (r) => {
      const f0 = int(r, 0, 20), y = f0 + int(r, -10, 10), lr = pick(r, [0.1, 0.3, 0.5])
      const f1 = Math.round((f0 + lr * (y - f0)) * 1000) / 1000
      return {
        q: `Градиентный бустинг (MSE): текущий прогноз ${f0}, истинное значение ${y}, learning rate ${fmt(lr, 1)}. Новое дерево точно выучило остаток. Каким станет прогноз?`,
        ans: [String(f1), fmt(f1)], tol: 1e-6,
        why: `Остаток $${y} - ${f0} = ${y - f0}$. Дерево предсказывает его и добавляется с коэффициентом: $${f0} + ${fmt(lr, 1)}\\cdot(${y - f0}) = ${fmt(f1)}$.`,
      }
    },
  },
]

// ── kNN и расстояния ──────────────────────────────────────────────────────────
const KNN: Gen[] = [
  {
    kind: 'dist', topic: 'unsup', level: 1,
    make: (r) => {
      const a = [int(r, -5, 5), int(r, -5, 5)], dx = pick(r, [3, 6, 5, 8, 4]), dy = dx === 3 ? 4 : dx === 6 ? 8 : dx === 5 ? 12 : dx === 8 ? 6 : 3
      const b = [a[0] + dx * pick(r, [1, -1]), a[1] + dy * pick(r, [1, -1])]
      const l2 = Math.sqrt(dx * dx + dy * dy)
      const l1 = r() < 0.5
      return {
        q: `Найдите ${l1 ? 'манхэттенское (L1)' : 'евклидово (L2)'} расстояние между точками (${a.join(', ')}) и (${b.join(', ')}).`,
        ans: [String(l1 ? dx + dy : l2)],
        why: `Разности координат: ${dx} и ${dy}. L1 $= ${dx} + ${dy} = ${dx + dy}$. L2 $= \\sqrt{${dx}^2 + ${dy}^2} = \\sqrt{${dx * dx + dy * dy}} = ${l2}$.`,
      }
    },
  },
  {
    kind: 'knn1d', topic: 'unsup', level: 2,
    make: (r) => {
      const pts = new Set<number>()
      while (pts.size < 7) pts.add(int(r, 0, 30))
      const xs = [...pts].sort((a, b) => a - b)
      const lab = xs.map(() => pick(r, ['A', 'B']))
      let q = int(r, 0, 30) + 0.5
      while (xs.includes(q)) q += 1
      const k = pick(r, [1, 3, 5])
      const order = xs.map((x, i) => ({ x, l: lab[i], d: Math.abs(x - q) })).sort((a, b) => a.d - b.d)
      const near = order.slice(0, k)
      const cntA = near.filter((n) => n.l === 'A').length
      const res = cntA * 2 > k ? 'A' : 'B'
      return {
        q: `Точки на прямой: ${xs.map((x, i) => `${x} (${lab[i]})`).join(', ')}. Какой класс предскажет kNN для точки ${fmt(q, 1)} при k = ${k}?`,
        opts: ['A', 'B'], ans: res === 'A' ? 0 : 1, fixed: true,
        why: `Расстояния до ${fmt(q, 1)}: ${order.map((o) => `${o.x} → ${fmt(o.d, 1)}`).join(', ')}. Ближайшие ${k}: ${near.map((n) => `${n.x} (${n.l})`).join(', ')}. Голосов за A: ${cntA}, за B: ${k - cntA}. Ответ ${res}.`,
      }
    },
  },
]

// ── Нейросети: размеры и параметры ─────────────────────────────────────────────
const SHAPES: Gen[] = [
  {
    kind: 'conv-out', topic: 'nlp', level: 2,
    make: (r) => {
      const n = pick(r, [28, 32, 64, 224, 100, 48]), k = pick(r, [3, 5, 7]), p = pick(r, [0, 1, 2]), s = pick(r, [1, 2])
      const out = Math.floor((n + 2 * p - k) / s) + 1
      return {
        q: `Свёртка ${k}×${k}, padding = ${p}, stride = ${s} применяется к картинке ${n}×${n}. Каков размер выхода по одной стороне?`,
        ans: [String(out)],
        why: `$\\text{out} = \\left\\lfloor \\frac{n + 2p - k}{s} \\right\\rfloor + 1 = \\left\\lfloor \\frac{${n} + ${2 * p} - ${k}}{${s}} \\right\\rfloor + 1 = ${out}$.`,
      }
    },
  },
  {
    kind: 'conv-params', topic: 'nlp', level: 2,
    make: (r) => {
      const cin = pick(r, [1, 3, 16, 32]), cout = pick(r, [8, 16, 32, 64]), k = pick(r, [1, 3, 5])
      const pr = (k * k * cin + 1) * cout
      return {
        q: `Свёрточный слой: входных каналов — ${cin}, фильтров ${k}×${k} — ${cout}, со смещением. Сколько обучаемых параметров?`,
        ans: [String(pr)],
        why: `Один фильтр: весов ${k}·${k}·${cin} = ${k * k * cin}, плюс 1 смещение, итого ${k * k * cin + 1}. Фильтров ${cout}: ${k * k * cin + 1}·${cout} = ${pr}. От размера картинки число параметров не зависит.`,
      }
    },
  },
  {
    kind: 'dense-params', topic: 'dl', level: 1,
    make: (r) => {
      const a = pick(r, [784, 100, 64, 20, 512, 10]), b = pick(r, [128, 64, 32, 10, 256]), c = pick(r, [10, 2, 1, 5])
      const pr = (a + 1) * b + (b + 1) * c
      return {
        q: `Сеть: вход ${a} признаков → полносвязный слой ${b} нейронов → выход ${c}. Сколько параметров (со смещениями)?`,
        ans: [String(pr)],
        why: `Первый слой: ${a}·${b} весов + ${b} смещений = ${(a + 1) * b}. Второй: ${b}·${c} + ${c} = ${(b + 1) * c}. Всего ${pr}. Функции активации параметров не добавляют.`,
      }
    },
  },
]

// ── Вероятность и комбинаторика ────────────────────────────────────────────────
const PROB: Gen[] = [
  {
    kind: 'comb', topic: 'math', level: 1,
    make: (r) => {
      const n = int(r, 5, 12), k = int(r, 2, Math.min(4, n - 1))
      const ordered = r() < 0.35
      let a = 1
      for (let i = 0; i < k; i++) a *= n - i
      const c = comb(n, k)
      return {
        q: ordered ? `Сколькими способами можно выбрать ${k} из ${n} моделей, если порядок важен (1-е, 2-е, … место)?` : `Сколькими способами можно выбрать ${k} признака(ов) из ${n} (порядок не важен)?`,
        ans: [String(ordered ? a : c)],
        why: ordered
          ? `Размещения: $A_{${n}}^{${k}} = ${Array.from({ length: k }, (_, i) => n - i).join(' \\cdot ')} = ${a}$.`
          : `Сочетания: $C_{${n}}^{${k}} = \\frac{${Array.from({ length: k }, (_, i) => n - i).join(' \\cdot ')}}{${k}!} = \\frac{${a}}{${a / c}} = ${c}$.`,
      }
    },
  },
  {
    kind: 'dice', topic: 'math', level: 1,
    make: (r) => {
      const s = int(r, 2, 12)
      let cnt = 0
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s) cnt++
      return {
        q: `Бросают два кубика. Какова вероятность, что сумма равна ${s}? (дробью)`,
        ans: ans2(cnt, 36), tol: 0.0005,
        why: `Всего 36 равновероятных пар. Сумма ${s}: ${(() => { const l: string[] = []; for (let a = 1; a <= 6; a++) { const b = s - a; if (b >= 1 && b <= 6) l.push(`(${a},${b})`) } return l.join(', ') })()} — исходов: ${cnt}. $P = \\frac{${cnt}}{36} = ${frac(cnt, 36)}$.`,
      }
    },
  },
  {
    kind: 'expect', topic: 'math', level: 2,
    make: (r) => {
      const vals = [int(r, -5, 0), int(r, 1, 5), int(r, 6, 12)]
      const ws = [int(r, 1, 5), int(r, 1, 5), int(r, 1, 5)]
      const W = ws.reduce((a, b) => a + b, 0)
      const num = vals.reduce((a, v, i) => a + v * ws[i], 0)
      return {
        q: `Величина принимает значения ${vals.join(', ')} с вероятностями ${ws.map((w) => frac(w, W)).join(', ')}. Найдите математическое ожидание (дробью или до сотых).`,
        ans: ans2(num, W), tol: 0.005,
        why: `$E = \\sum x_i p_i = ${vals.map((v, i) => `${v}\\cdot\\frac{${ws[i]}}{${W}}`).join(' + ')} = \\frac{${num}}{${W}} \\approx ${fmt(num / W)}$.`,
      }
    },
  },
  {
    kind: 'hyper', topic: 'math', level: 3,
    make: (r) => {
      const N = int(r, 6, 12), K = int(r, 2, 4)
      const both = r() < 0.5
      const total = comb(N, 2), good = both ? comb(K, 2) : comb(N - K, 2)
      return {
        q: `В выборке ${N} примеров, из них ${K} положительных. Наугад выбирают 2 разных примера. Какова вероятность, что ${both ? 'оба положительные' : 'среди них нет положительных'}? (дробью)`,
        ans: ans2(good, total), tol: 0.0005,
        why: `Всего пар $C_{${N}}^2 = ${total}$. ${both ? `Пар из положительных $C_{${K}}^2 = ${good}$.` : `Пар из ${N - K} отрицательных $C_{${N - K}}^2 = ${good}$.`} $P = \\frac{${good}}{${total}} = ${frac(good, total)}$.`,
      }
    },
  },
  {
    kind: 'tree-expect', topic: 'math', level: 3,
    make: (r) => {
      const k = int(r, 1, 4), p = pick(r, [0.5, 0.8, 0.9, 0.6])
      const v = Math.round((2 * p) ** k * 10000) / 10000
      return {
        q: `Бинарное дерево глубины ${k}: от корня до каждого из $2^{${k}}$ листьев идёт сигнал, каждое ребро передаёт его с вероятностью ${fmt(p, 1)} независимо. Сколько листьев в среднем получат сигнал? (до сотых)`,
        ans: [String(v), v.toFixed(2)], tol: 0.006,
        why: `Линейность матожидания: лист получает сигнал, если сработали все рёбра пути (их ${k}), вероятность $${fmt(p, 1)}^{${k}}$. Листьев $2^{${k}}$, поэтому среднее $2^{${k}} \\cdot ${fmt(p, 1)}^{${k}} = ${fmt(2 * p, 1)}^{${k}} \\approx ${fmt(v, 4)}$. Не нужно перебирать все варианты отказов.`,
      }
    },
  },
  {
    kind: 'bayes', topic: 'math', level: 3,
    make: (r) => {
      const prev = pick(r, [1, 2, 5, 10]), sens = pick(r, [90, 95, 99]), fpr = pick(r, [2, 5, 10])
      const N = 10000
      const sick = (N * prev) / 100, tp = (sick * sens) / 100, fp = ((N - sick) * fpr) / 100
      const v = tp / (tp + fp)
      return {
        q: `Болеют ${prev}% людей. Тест находит болезнь у ${sens}% больных и ошибочно срабатывает у ${fpr}% здоровых. Тест положительный. Какова вероятность болезни? (в процентах, до целых)`,
        ans: [String(Math.round(v * 100))], tol: 0.51,
        why: `Возьмём ${N} человек. Больных ${sick}, тест найдёт ${tp}. Здоровых ${N - sick}, ложных срабатываний ${fp}. Положительных всего ${tp + fp}, из них больных ${tp}: $\\frac{${tp}}{${tp + fp}} \\approx ${fmt(v * 100, 1)}\\%$. Это формула Байеса: при редкой болезни даже хороший тест даёт много ложных тревог.`,
      }
    },
  },
]

// ── Линейная алгебра ──────────────────────────────────────────────────────────
const LINALG: Gen[] = [
  {
    kind: 'matvec', topic: 'math', level: 1,
    make: (r) => {
      const a = [int(r, -3, 4), int(r, -3, 4), int(r, -3, 4), int(r, -3, 4)], v = [int(r, -3, 4), int(r, -3, 4)]
      const y1 = a[0] * v[0] + a[1] * v[1], y2 = a[2] * v[0] + a[3] * v[1]
      return {
        q: `Вычислите $\\begin{pmatrix}${a[0]} & ${a[1]}\\\\ ${a[2]} & ${a[3]}\\end{pmatrix} \\begin{pmatrix}${v[0]}\\\\ ${v[1]}\\end{pmatrix}$. В ответ запишите сумму компонент результата.`,
        ans: [String(y1 + y2)],
        why: `Строка на столбец: $${a[0]}\\cdot${v[0]} + ${a[1]}\\cdot${v[1]} = ${y1}$, $${a[2]}\\cdot${v[0]} + ${a[3]}\\cdot${v[1]} = ${y2}$. Сумма ${y1 + y2}. Так линейный слой сети считает $Wx$.`,
      }
    },
  },
  {
    kind: 'det', topic: 'math', level: 2,
    make: (r) => {
      const a = int(r, -4, 6), b = int(r, -4, 6), c = int(r, -4, 6), d = int(r, -4, 6)
      const tr = r() < 0.5
      return {
        q: `Матрица $\\begin{pmatrix}${a} & ${b}\\\\ ${c} & ${d}\\end{pmatrix}$. Найдите ${tr ? 'сумму её собственных значений' : 'произведение её собственных значений'}.`,
        ans: [String(tr ? a + d : a * d - b * c)],
        why: tr
          ? `Сумма собственных значений равна следу: $${a} + ${d} = ${a + d}$. Считать сами собственные значения не нужно.`
          : `Произведение собственных значений равно определителю: $${a}\\cdot${d} - ${b}\\cdot${c} = ${a * d - b * c}$.`,
      }
    },
  },
  {
    kind: 'dot-cos', topic: 'nlp', level: 2,
    make: (r) => {
      const u = [int(r, -3, 3), int(r, -3, 3), int(r, -3, 3)], v = [int(r, -3, 3), int(r, -3, 3), int(r, -3, 3)]
      if (!u.some((x) => x !== 0)) u[0] = 1
      if (!v.some((x) => x !== 0)) v[1] = 1
      const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
      return {
        q: `Эмбеддинги $u = (${u.join(', ')})$ и $v = (${v.join(', ')})$. Найдите скалярное произведение. Каков знак косинусного сходства?`,
        ans: [String(dot)],
        why: `$u \\cdot v = ${u.map((x, i) => `${x}\\cdot${v[i]}`).join(' + ')} = ${dot}$. Косинусное сходство $\\frac{u\\cdot v}{\\|u\\|\\|v\\|}$ имеет тот же знак: ${dot > 0 ? 'положительный (векторы смотрят в похожую сторону)' : dot < 0 ? 'отрицательный' : 'ноль (векторы ортогональны)'}.`,
      }
    },
  },
]

// ── Код: что выведет программа (вывод сверяется запуском Python при сборке) ─────────
const CODE: Gen[] = [
  {
    kind: 'py-slice', topic: 'py', level: 1,
    make: (r) => {
      const a = Array.from({ length: int(r, 5, 8) }, () => int(r, 0, 9))
      const i = int(r, 0, 2), j = int(r, i + 2, a.length), neg = r() < 0.4
      const res = neg ? a.slice(-j + i > -a.length ? a.length - (j - i) : 0) : a.slice(i, j)
      const expr = neg ? `a[-${j - i}:]` : `a[${i}:${j}]`
      const shown = `[${res.join(', ')}]`
      const wrong1 = `[${a.slice(i, j + 1).join(', ')}]`
      const wrong2 = `[${a.slice(Math.max(0, i - 1), j).join(', ')}]`
      const opts = [...new Set([shown, wrong1, wrong2, `[${a.slice(i + 1, j + 1).join(', ')}]`])]
      return {
        q: 'Что выведет код?', code: `a = [${a.join(', ')}]\nprint(${expr})`, out: true,
        opts, ans: 0,
        why: neg ? `Отрицательный индекс считается с конца: \`a[-${j - i}:]\` — последние ${j - i} элементов: ${shown}.` : `Срез \`a[${i}:${j}]\` — индексы с ${i} включительно до ${j} не включая: ${shown}.`,
      }
    },
  },
  {
    kind: 'py-divmod', topic: 'py', level: 2,
    make: (r) => {
      const a = int(r, -30, 30), b = pick(r, [2, 3, 4, 5, 7])
      const fd = Math.floor(a / b), md = a - b * fd
      const tr = Math.trunc(a / b), tm = a - b * tr
      const opts = [...new Set([`${fd} ${md}`, `${tr} ${tm}`, `${fd} ${-md}`, `${tr + 1} ${md}`])]
      return {
        q: 'Что выведет код?', code: `print(${a} // ${b}, ${a} % ${b})`, out: true,
        opts, ans: 0,
        why: `В Python \`//\` округляет вниз (к −∞): ${a}/${b} ≈ ${fmt(a / b, 2)} → ${fd}. Остаток согласован: ${a} = ${b}·(${fd}) + ${md}, и знак остатка совпадает со знаком делителя.${a < 0 && md !== 0 ? ` В C++ было бы ${tr} и ${tm}.` : ''}`,
      }
    },
  },
  {
    kind: 'py-comp', topic: 'py', level: 1,
    make: (r) => {
      const n = int(r, 4, 9), m = pick(r, [2, 3]), rem = int(r, 0, m - 1), sq = r() < 0.5
      const xs = Array.from({ length: n }, (_, i) => i).filter((x) => x % m === rem)
      const vals = xs.map((x) => (sq ? x * x : x + 1))
      const s = vals.reduce((a, b) => a + b, 0)
      const wrongs = [s + (sq ? n * n : n), s - (vals[0] ?? 1) || s + 1, s + 1]
      const opts = [...new Set([String(s), ...wrongs.map(String)])].slice(0, 4)
      return {
        q: 'Что выведет код?', code: `print(sum(${sq ? 'x * x' : 'x + 1'} for x in range(${n}) if x % ${m} == ${rem}))`, out: true,
        opts, ans: 0,
        why: `\`range(${n})\` — числа 0…${n - 1}. Условие \`x % ${m} == ${rem}\` оставляет ${xs.join(', ') || 'ничего'}. Значения ${sq ? 'x²' : 'x + 1'}: ${vals.join(', ') || '—'}, сумма ${s}.`,
      }
    },
  },
  {
    kind: 'np-axis', topic: 'np', level: 1,
    make: (r) => {
      const rows = int(r, 2, 3), cols = int(r, 2, 4)
      const A = Array.from({ length: rows }, () => Array.from({ length: cols }, () => int(r, 0, 9)))
      const axis = int(r, 0, 1)
      const res = axis === 0 ? A[0].map((_, j) => A.reduce((a, row) => a + row[j], 0)) : A.map((row) => row.reduce((a, b) => a + b, 0))
      const other = axis === 1 ? A[0].map((_, j) => A.reduce((a, row) => a + row[j], 0)) : A.map((row) => row.reduce((a, b) => a + b, 0))
      const show = (xs: number[]) => {
        const w = Math.max(...xs.map((x) => String(x).length))
        return `[${xs.map((x) => String(x).padStart(w)).join(' ')}]`
      }
      const total = res.reduce((a, b) => a + b, 0)
      const opts = [...new Set([show(res), show(other), String(total)])]
      return {
        q: 'Что выведет код?', code: `import numpy as np\nA = np.array(${JSON.stringify(A).replace(/,/g, ', ')})\nprint(A.sum(axis=${axis}))`, out: true,
        opts, ans: 0,
        why: `Форма массива (${rows}, ${cols}). \`axis=${axis}\` — ось, которая исчезает: ${axis === 0 ? 'складываем строки, получаем сумму каждого столбца' : 'складываем внутри строки, получаем сумму каждой строки'}: ${show(res)}.`,
      }
    },
  },
  {
    kind: 'time-diff', topic: 'algo', level: 1,
    make: (r) => {
      const h1 = int(r, 0, 23), m1 = int(r, 0, 59), h2 = int(r, 0, 23), m2 = int(r, 0, 59)
      const t1 = h1 * 60 + m1, t2 = h2 * 60 + m2
      const d = (((t2 - t1) % 1440) + 1440) % 1440
      const p = (x: number) => String(x).padStart(2, '0')
      return {
        q: `Эпоха началась в ${p(h1)}:${p(m1)}, следующая — в ${p(h2)}:${p(m2)} (через полночь возможен переход, меньше суток). Сколько минут прошло?`,
        ans: [String(d)],
        why: `Переводим в минуты от полуночи: ${t1} и ${t2}. Разность ${t2 - t1}${t2 < t1 ? `, отрицательная — значит, был переход через полночь: прибавляем 1440 (минут в сутках): ${d}` : ''}. В коде это \`(t2 - t1) % 1440\`.`,
      }
    },
  },
  {
    kind: 'prefix', topic: 'algo', level: 2,
    make: (r) => {
      const a = Array.from({ length: int(r, 6, 9) }, () => int(r, -5, 9))
      const l = int(r, 0, a.length - 3), rr = int(r, l + 1, a.length - 1)
      const pref = [0]
      for (const x of a) pref.push(pref[pref.length - 1] + x)
      return {
        q: `Массив a = [${a.join(', ')}] (индексы с 0). Префиксные суммы pref[i] — сумма первых i элементов. Чему равна pref[${rr + 1}] − pref[${l}]?`,
        ans: [String(pref[rr + 1] - pref[l])],
        why: `pref = [${pref.join(', ')}]. pref[${rr + 1}] − pref[${l}] = ${pref[rr + 1]} − (${pref[l]}) = ${pref[rr + 1] - pref[l]} — это сумма a[${l}..${rr}] = ${a.slice(l, rr + 1).join(' + ')}.`,
      }
    },
  },
  {
    kind: 'bits', topic: 'algo', level: 2,
    make: (r) => {
      const n = int(r, 5, 12), a = int(r, 1, n - 1), b = int(r, 1, n - 1)
      const v = 2 ** n - 2 ** (n - a) - 2 ** (n - b)
      return {
        q: 'Что выведет код?', code: `n, a, b = ${n}, ${a}, ${b}\nprint((1 << n) - (1 << (n - a)) - (1 << (n - b)))`, out: true,
        opts: [...new Set([String(v), String(2 ** n - 2 ** (n - a)), String(2 ** n), String(v + 2 ** (n - a - 1))])], ans: 0,
        why: `\`1 << k\` = $2^k$: $2^{${n}} - 2^{${n - a}} - 2^{${n - b}} = ${2 ** n} - ${2 ** (n - a)} - ${2 ** (n - b)} = ${v}$.`,
      }
    },
  },
  {
    kind: 'complexity', topic: 'algo', level: 1,
    make: (r) => {
      const n = pick(r, [1000, 5000, 100000, 1000000, 20, 30])
      const opts = ['O(n log n)', 'O(n²)', 'O(n³)', 'O(2ⁿ)']
      const ops = (o: string) => (o === 'O(n log n)' ? n * Math.log2(n) : o === 'O(n²)' ? n * n : o === 'O(n³)' ? n ** 3 : 2 ** n)
      // самый медленный, который ещё укладывается в 10^7
      const okList = opts.filter((o) => ops(o) <= 1e7)
      const best = okList[okList.length - 1] ?? opts[0]
      return {
        q: `n = ${n.toLocaleString('ru-RU')}, Python ~10⁷ операций в секунду, лимит 1 секунда. Какой **самый медленный** из алгоритмов ещё уложится?`,
        opts, ans: opts.indexOf(best), fixed: true,
        why: `Оценим число операций: ${opts.map((o) => `${o} ≈ ${ops(o) > 1e15 ? '>10¹⁵' : Math.round(ops(o)).toLocaleString('ru-RU')}`).join('; ')}. Укладывается всё до 10⁷, самый медленный из подходящих — ${best}.`,
      }
    },
  },
]

export const GENERATORS: Gen[] = [...METRICS, ...OPT, ...TREES, ...KNN, ...SHAPES, ...PROB, ...LINALG, ...CODE, ...ML2_GENERATORS, ...EGE_GENERATORS]

/** Сколько вариантов каждого генератора попадает в банк (id стабильны: gen-<kind>-<n>) */
export const PER_GENERATOR = 120

/** косметика формул: двойные минусы, отрицательные множители в скобках, «20 ≈ 20» */
function tidy(t: string): string {
  return t
    .replace(/\\cdot\s*-(\d+(?:[.,]\d+)?)/g, '\\cdot(-$1)')
    .replace(/·-(\d+(?:[.,]\d+)?)/g, '·(−$1)')
    .replace(/- -(\d)/g, '+ $1')
    .replace(/\+ -(\d)/g, '- $1')
    .replace(/= ([-\d.,{}]+) \\approx \1(?=[$.\s])/g, '= $1')
    // десятичная запятая в формулах: {,} — иначе KaTeX ставит после запятой пробел
    .replace(/\$[^$]+\$/g, (m) => m.replace(/(\d),(\d)/g, '$1{,}$2'))
}

export function generated(perGen = PER_GENERATOR): Question[] {
  const out: Question[] = []
  for (const g of GENERATORS) {
    // у части шаблонов мало различных вариантов: берём только неповторяющиеся условия
    const seen = new Set<string>()
    for (let i = 1, n = 0; n < perGen && i <= perGen * 5; i++) {
      const r = rng(i * 7919 + g.kind.length * 104729 + g.kind.charCodeAt(0) * 31 + g.kind.charCodeAt(g.kind.length - 1))
      const raw = g.make(r)
      const body = { ...raw, q: tidy(raw.q), why: tidy(raw.why) }
      const key = body.q + '\u0001' + (body.code ?? '') + (g.byOpts ? JSON.stringify([...(body.opts ?? [])].sort()) : '')
      if (seen.has(key)) continue
      seen.add(key)
      n++
      out.push({ id: `gen-${g.kind}-${n}`, topic: g.topic, level: g.level, ...body })
    }
  }
  return out
}
