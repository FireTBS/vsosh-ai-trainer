// Вторая волна генераторов по ML: энтропия, k-means, log-loss, softmax, регуляризация, PCA, TF-IDF,
// внимание в трансформере, ранняя остановка, расписание шага, бутстрэп. Ответ и разбор считает код.
import type { Level, Question } from '../../lib/academy'

type R = () => number
const int = (r: R, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
const pick = <T,>(r: R, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
/** число по-русски: до d знаков, без хвостовых нулей */
const ru = (x: number, d = 3) => String(Number(x.toFixed(d))).replace('.', ',')
const ans = (x: number, d: number) => [x.toFixed(d), String(Number(x.toFixed(d)))]
const H = (ps: number[]) => -ps.filter((p) => p > 0).reduce((s, p) => s + p * Math.log2(p), 0)

interface Gen {
  kind: string
  topic: string
  level: Level
  make: (r: R) => Omit<Question, 'id' | 'topic' | 'level'>
}

export const ML2_GENERATORS: Gen[] = [
  {
    kind: 'ml-entropy', topic: 'trees', level: 2,
    make: (r) => {
      const a = int(r, 1, 12), b = int(r, 1, 12), n = a + b
      const h = H([a / n, b / n])
      return {
        q: `В узле дерева решений ${a} объектов класса «да» и ${b} класса «нет». Найдите энтропию Шеннона узла (логарифм по основанию 2). Ответ округлите до сотых.`,
        ans: ans(h, 2), tol: 0.006,
        why: `$H = -p_1\\log_2 p_1 - p_2\\log_2 p_2$, где $p_1 = \\frac{${a}}{${n}} \\approx ${ru(a / n)}$, $p_2 = \\frac{${b}}{${n}} \\approx ${ru(b / n)}$.\n\n$H = -${ru(a / n)} \\cdot (${ru(Math.log2(a / n))}) - ${ru(b / n)} \\cdot (${ru(Math.log2(b / n))}) \\approx ${ru(h, 2)}$ бит.\n\nОриентиры: чистый узел — 0, пополам — ровно 1 (максимум для двух классов). Энтропия и индекс Джини почти всегда выбирают одинаковое разбиение; Джини просто дешевле считать, поэтому он по умолчанию в sklearn (\`criterion='gini'\`).`,
      }
    },
  },
  {
    kind: 'ml-infogain', topic: 'trees', level: 3,
    make: (r) => {
      let a = 0, b = 0, a1 = 0, b1 = 0
      while (a1 + b1 === 0 || a1 + b1 === a + b) { a = int(r, 3, 10); b = int(r, 3, 10); a1 = int(r, 0, a); b1 = int(r, 0, b) }
      const n = a + b, nl = a1 + b1, nr = n - nl, a2 = a - a1, b2 = b - b1
      const h0 = H([a / n, b / n]), hl = H([a1 / nl, b1 / nl]), hr = H([a2 / nr, b2 / nr])
      const ig = h0 - (nl / n) * hl - (nr / n) * hr
      return {
        q: `В узле ${a} объектов класса A и ${b} класса B. Разбиение отправляет влево ${a1} A и ${b1} B, остальные — вправо. Найдите прирост информации (information gain) по энтропии с логарифмом по основанию 2. Ответ округлите до сотых.`,
        ans: ans(ig, 2), tol: 0.006,
        why: `Справа ${a2} A и ${b2} B.\n\n1. Энтропия родителя: $H_0 = H(\\frac{${a}}{${n}}, \\frac{${b}}{${n}}) \\approx ${ru(h0)}$.\n2. Левый ребёнок (${nl} объектов): $H_L \\approx ${ru(hl)}$. Правый (${nr}): $H_R \\approx ${ru(hr)}$.\n3. Взвешенная энтропия детей: $\\frac{${nl}}{${n}} \\cdot ${ru(hl)} + \\frac{${nr}}{${n}} \\cdot ${ru(hr)} \\approx ${ru((nl / n) * hl + (nr / n) * hr)}$.\n4. $IG = ${ru(h0)} - ${ru((nl / n) * hl + (nr / n) * hr)} \\approx ${ru(ig, 2)}$.\n\nДерево перебирает все пороги по всем признакам и берёт разбиение с наибольшим $IG$. Веса $\\frac{n_L}{n}$ обязательны: без них маленький чистый кусочек выглядел бы лучшим разбиением.`,
      }
    },
  },
  {
    kind: 'ml-kmeans', topic: 'unsup', level: 2,
    make: (r) => {
      let xs: number[] = [], c1 = 0, c2 = 0, g1: number[] = [], g2: number[] = []
      for (;;) {
        xs = [...new Set(Array.from({ length: int(r, 5, 7) }, () => int(r, 0, 20)))].sort((p, q) => p - q)
        c1 = int(r, 0, 9); c2 = int(r, 11, 20)
        g1 = xs.filter((x) => Math.abs(x - c1) < Math.abs(x - c2)); g2 = xs.filter((x) => Math.abs(x - c1) > Math.abs(x - c2))
        if (g1.length && g2.length && g1.length + g2.length === xs.length) break
      }
      const m1 = g1.reduce((s, x) => s + x, 0) / g1.length, m2 = g2.reduce((s, x) => s + x, 0) / g2.length
      const which = pick(r, [1, 2] as const)
      const v = which === 1 ? m1 : m2
      return {
        q: `k-means на прямой, $k = 2$. Точки: ${xs.join(', ')}. Начальные центры: $c_1 = ${c1}$, $c_2 = ${c2}$. Сделайте одну итерацию (назначение точек и пересчёт центров). Чему станет равен $c_${which}$? Ответ округлите до сотых.`,
        ans: ans(v, 2), tol: 0.006,
        why: `**Шаг E (назначение):** каждая точка идёт к ближайшему центру. К $c_1 = ${c1}$: ${g1.join(', ')}. К $c_2 = ${c2}$: ${g2.join(', ')}.\n\n**Шаг M (пересчёт):** центр — среднее своих точек. $c_1 = \\frac{${g1.join(' + ')}}{${g1.length}} \\approx ${ru(m1, 2)}$, $c_2 = \\frac{${g2.join(' + ')}}{${g2.length}} \\approx ${ru(m2, 2)}$.\n\nПовторяем, пока назначения не перестанут меняться. Каждая итерация не увеличивает сумму квадратов расстояний до центров, поэтому алгоритм сходится, но к локальному минимуму, — отсюда \`n_init\` в sklearn: несколько запусков с разными стартами.`,
      }
    },
  },
  {
    kind: 'ml-logloss', topic: 'val', level: 2,
    make: (r) => {
      const n = int(r, 2, 4)
      const ys = Array.from({ length: n }, () => int(r, 0, 1))
      const ps = Array.from({ length: n }, () => pick(r, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]))
      const terms = ys.map((y, i) => -Math.log(y ? ps[i] : 1 - ps[i]))
      const L = terms.reduce((s, t) => s + t, 0) / n
      return {
        q: `Модель выдала вероятности класса 1: ${ps.map((p) => ru(p)).join('; ')}. Истинные метки: ${ys.join('; ')}. Найдите log-loss (средняя бинарная кросс-энтропия, натуральный логарифм). Ответ округлите до сотых.`,
        ans: ans(L, 2), tol: 0.006,
        why: `$\\text{LogLoss} = -\\frac{1}{n}\\sum \\big(y\\ln p + (1 - y)\\ln(1 - p)\\big)$. Для каждого объекта берём логарифм вероятности **истинного** класса:\n\n${ys.map((y, i) => `- $y = ${y}$, $p = ${ru(ps[i])}$: $-\\ln ${ru(y ? ps[i] : 1 - ps[i])} \\approx ${ru(terms[i])}$`).join('\n')}\n\nСреднее: $\\frac{${terms.map((t) => ru(t)).join(' + ')}}{${n}} \\approx ${ru(L, 2)}$.\n\nУверенная ошибка стоит очень дорого: $-\\ln 0{,}01 \\approx 4{,}6$. Поэтому log-loss штрафует «самоуверенные» модели, а accuracy — нет.`,
      }
    },
  },
  {
    kind: 'ml-softmax', topic: 'dl', level: 2,
    make: (r) => {
      const z = [int(r, -2, 3), int(r, -2, 3), int(r, -2, 3)]
      const k = int(r, 0, 2)
      const e = z.map((x) => Math.exp(x)), s = e.reduce((p, q) => p + q, 0)
      const p = e[k] / s
      return {
        q: `Логиты трёх классов: $z = (${z.join('; ')})$. Найдите вероятность класса ${k + 1} после softmax. Ответ округлите до сотых.`,
        ans: ans(p, 2), tol: 0.006,
        why: `$\\text{softmax}(z)_i = \\frac{e^{z_i}}{\\sum_j e^{z_j}}$.\n\n$e^{z} \\approx (${e.map((x) => ru(x)).join('; ')})$, сумма $\\approx ${ru(s)}$. Класс ${k + 1}: $\\frac{${ru(e[k])}}{${ru(s)}} \\approx ${ru(p, 2)}$.\n\nПолезные свойства: прибавление одной константы ко всем логитам не меняет ответ (так на практике вычитают максимум, чтобы не было переполнения), а разница логитов на 1 означает отношение вероятностей $e \\approx 2{,}72$.`,
      }
    },
  },
  {
    kind: 'ml-ridge-step', topic: 'lin', level: 2,
    make: (r) => {
      const w = pick(r, [-3, -2, -1.5, -1, 0.5, 1, 1.5, 2, 3, 4])
      const g = pick(r, [-2, -1, -0.5, 0.5, 1, 2, 3])
      const lam = pick(r, [0.1, 0.5, 1, 2])
      const lr = pick(r, [0.1, 0.05, 0.2])
      const w1 = w - lr * (g + 2 * lam * w)
      return {
        q: `Обучаем модель с L2-регуляризацией: $L(w) = \\text{MSE}(w) + \\lambda w^2$, $\\lambda = ${ru(lam)}$. Сейчас вес $w = ${ru(w)}$, градиент MSE по нему равен ${ru(g)}, шаг обучения ${ru(lr)}. Найдите вес после одного шага градиентного спуска. Ответ округлите до тысячных.`,
        ans: ans(w1, 3), tol: 0.0006,
        why: `Градиент полной функции потерь: $\\frac{\\partial L}{\\partial w} = ${ru(g)} + 2\\lambda w = ${ru(g)} + 2 \\cdot ${ru(lam)} \\cdot (${ru(w)}) = ${ru(g + 2 * lam * w)}$.\n\nШаг: $w \\leftarrow w - \\eta \\cdot \\nabla = ${ru(w)} - ${ru(lr)} \\cdot (${ru(g + 2 * lam * w)}) = ${ru(w1)}$.\n\nСлагаемое $2\\lambda w$ на каждом шаге тянет вес к нулю (weight decay). Поэтому L2 уменьшает веса, но почти никогда не делает их ровно нулевыми, в отличие от L1.`,
      }
    },
  },
  {
    kind: 'ml-pca', topic: 'unsup', level: 2,
    make: (r) => {
      const ev = Array.from({ length: int(r, 4, 6) }, () => int(r, 1, 30)).sort((a, b) => b - a)
      const thr = pick(r, [70, 80, 90, 95])
      const tot = ev.reduce((s, x) => s + x, 0)
      let acc = 0, k = 0
      while (k < ev.length && acc * 100 < thr * tot) acc += ev[k++]
      return {
        q: `Собственные значения ковариационной матрицы данных: ${ev.join(', ')}. Какое наименьшее число главных компонент нужно взять, чтобы объяснить не меньше ${thr}% дисперсии?`,
        ans: [String(k)],
        why: `Доля дисперсии компоненты — её собственное значение, делённое на сумму всех: сумма $= ${tot}$. Накопленные доли: ${ev.map((_, i) => `${i + 1} → ${ru((100 * ev.slice(0, i + 1).reduce((s, x) => s + x, 0)) / tot, 1)}%`).join(', ')}. Впервые не меньше ${thr}% при $k = ${k}$.\n\nВ sklearn то же самое: \`PCA(n_components=${thr / 100})\` сам подберёт число компонент, а \`explained_variance_ratio_.cumsum()\` покажет эти накопленные доли.`,
      }
    },
  },
  {
    kind: 'ml-tfidf', topic: 'nlp', level: 2,
    make: (r) => {
      const len = pick(r, [4, 5, 8, 10, 20]), cnt = int(r, 1, Math.min(4, len - 1))
      const N = pick(r, [8, 16, 32, 64, 128, 1024]), idf = int(r, 1, Math.log2(N)), df = N / 2 ** idf
      const v = (cnt / len) * idf
      return {
        q: `В коллекции ${N} документов, слово «модель» встречается в ${df} из них. В документе из ${len} слов оно встречается ${cnt} раз(а). Найдите TF-IDF слова в этом документе, если $TF = \\frac{\\text{число вхождений}}{\\text{длина документа}}$, $IDF = \\log_2\\frac{N}{df}$.`,
        ans: [String(v), ru(v)], tol: 1e-9,
        why: `$TF = \\frac{${cnt}}{${len}} = ${ru(cnt / len)}$. $IDF = \\log_2\\frac{${N}}{${df}} = \\log_2 ${2 ** idf} = ${idf}$. $TF \\cdot IDF = ${ru(cnt / len)} \\cdot ${idf} = ${ru(v)}$.\n\nСмысл: TF — насколько слово важно для этого документа, IDF — насколько оно редкое в коллекции. Слово из каждого документа ($df = N$) получает $IDF = 0$ и не влияет. В sklearn \`TfidfVectorizer\` по умолчанию берёт натуральный логарифм со сглаживанием $\\ln\\frac{1 + N}{1 + df} + 1$ и нормирует векторы, поэтому числа там другие, а идея та же.`,
      }
    },
  },
  {
    kind: 'ml-attn', topic: 'nlp', level: 3,
    make: (r) => {
      const d = 4
      const q = Array.from({ length: d }, () => int(r, -2, 2)), k1 = Array.from({ length: d }, () => int(r, -2, 2)), k2 = Array.from({ length: d }, () => int(r, -2, 2))
      const s1 = q.reduce((s, x, i) => s + x * k1[i], 0) / 2, s2 = q.reduce((s, x, i) => s + x * k2[i], 0) / 2
      const w1 = 1 / (1 + Math.exp(s2 - s1))
      return {
        q: `Внимание в трансформере, размерность $d_k = 4$. Запрос $q = (${q.join(', ')})$, ключи $k_1 = (${k1.join(', ')})$, $k_2 = (${k2.join(', ')})$. Найдите вес внимания на первый ключ: softmax от $\\frac{q \\cdot k_i}{\\sqrt{d_k}}$. Ответ округлите до сотых.`,
        ans: ans(w1, 2), tol: 0.006,
        why: `Скоры: $\\frac{q \\cdot k_1}{\\sqrt 4} = \\frac{${2 * s1}}{2} = ${ru(s1)}$, $\\frac{q \\cdot k_2}{2} = \\frac{${2 * s2}}{2} = ${ru(s2)}$.\n\nSoftmax от двух чисел: $\\frac{e^{${ru(s1)}}}{e^{${ru(s1)}} + e^{${ru(s2)}}} = \\frac{1}{1 + e^{${ru(s2 - s1)}}} \\approx ${ru(w1, 2)}$.\n\nДеление на $\\sqrt{d_k}$ нужно, потому что скалярное произведение случайных векторов растёт как $\\sqrt{d_k}$: без масштабирования softmax становится почти one-hot и градиенты затухают. Результат слоя — сумма векторов значений $v_i$ с этими весами.`,
      }
    },
  },
  {
    kind: 'ml-early', topic: 'dl', level: 2,
    make: (r) => {
      const n = int(r, 8, 12), p = int(r, 2, 3)
      const vals: number[] = []
      let v = 1 + r()
      for (let i = 0; i < n; i++) { v = Math.max(0.2, v + (i < n / 2 ? -0.15 : 0.04) + (r() - 0.5) * 0.12); vals.push(Number(v.toFixed(2))) }
      let best = Infinity, bestEp = 0, stop = n
      for (let i = 0; i < n; i++) {
        if (vals[i] < best) { best = vals[i]; bestEp = i + 1 } else if (i + 1 - bestEp >= p) { stop = i + 1; break }
      }
      return {
        q: `Валидационная ошибка по эпохам: ${vals.map((x) => ru(x, 2)).join('; ')}. Используется ранняя остановка с терпением (patience) ${p}: обучение прекращается, если ${p} эпохи подряд ошибка не опускалась ниже лучшей. После какой эпохи остановится обучение? Если остановки не будет, ответьте ${n}.`,
        ans: [String(stop)],
        why: `Идём по эпохам и запоминаем лучшую ошибку. ${vals.slice(0, stop).map((x, i) => `${i + 1}: ${ru(x, 2)}`).join(', ')}. Лучшая ошибка ${ru(best, 2)} на эпохе ${bestEp}${stop < n || stop - bestEp >= p ? `, затем ${p} эпохи без улучшения — остановка после эпохи ${stop}` : `, и ${p} эпох без улучшения подряд не набралось — обучение дошло до конца`}.\n\nВосстанавливают обычно веса лучшей эпохи (${bestEp}), а не последней: в Keras это \`restore_best_weights=True\`, в sklearn у \`HistGradientBoosting\` — \`early_stopping=True\` с \`n_iter_no_change\`.`,
      }
    },
  },
  {
    kind: 'ml-lr-decay', topic: 'dl', level: 1,
    make: (r) => {
      const lr = pick(r, [0.1, 0.01, 0.05, 0.2]), g = pick(r, [0.5, 0.1]), step = pick(r, [5, 10, 20, 30]), ep = int(r, 0, 4 * step)
      const k = Math.floor(ep / step), v = lr * g ** k
      return {
        q: `Шаг обучения уменьшают ступенчато: начальный ${ru(lr)}, каждые ${step} эпох он умножается на ${ru(g)} (эпохи нумеруются с 0). Каким будет шаг на эпохе ${ep}?`,
        ans: [String(Number(v.toPrecision(6))), ru(Number(v.toPrecision(6)), 8)], tol: 1e-12,
        why: `К эпохе ${ep} прошло $\\lfloor ${ep} / ${step} \\rfloor = ${k}$ ${k === 1 ? 'уменьшение' : k >= 2 && k <= 4 ? 'уменьшения' : 'уменьшений'}: $${ru(lr)} \\cdot ${ru(g)}^{${k}} = ${ru(Number(v.toPrecision(6)), 8)}$.\n\nЭто StepLR из PyTorch. Большой шаг в начале быстро приводит в хорошую область, маленький в конце позволяет «осесть» в минимуме, поэтому кривая потерь на графике часто падает ступеньками ровно в моменты уменьшения шага.`,
      }
    },
  },
  {
    kind: 'ml-bootstrap', topic: 'trees', level: 3,
    make: (r) => {
      const n = pick(r, [2, 3, 4, 5, 10, 20, 50, 100])
      const p = (1 - 1 / n) ** n
      return {
        q: `Для случайного леса из выборки размера ${n} делают бутстрэп: ${n} раз выбирают объект с возвращением. С какой вероятностью конкретный объект ни разу не попадёт в бутстрэп-выборку? Ответ округлите до тысячных.`,
        ans: ans(p, 3), tol: 0.0006,
        why: `В одном выборе объект не взят с вероятностью $1 - \\frac{1}{${n}}$; выборы независимы, поэтому $P = \\left(1 - \\frac{1}{${n}}\\right)^{${n}} \\approx ${ru(p)}$.\n\nПри больших $n$ это стремится к $\\frac{1}{e} \\approx 0{,}368$: каждое дерево не видит около трети объектов. На них дерево можно честно проверить — это out-of-bag оценка (\`oob_score=True\` в \`RandomForestClassifier\`), она заменяет отложенную выборку.`,
      }
    },
  },
]
