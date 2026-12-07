// Тренажёры ЕГЭ по шаблонам: профильная математика, информатика, ударения.
// Числа меняются от варианта к варианту, ответ и разбор считает код — поэтому ответ всегда верный.
// Это своя формулировка типовых заданий, не копии КИМ.
import type { Level, Question } from '../../lib/academy'

type R = () => number
const int = (r: R, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
const pick = <T,>(r: R, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
/** десятичная запись без мусора float: 0.1 + 0.2 → «0,3» */
const dec = (x: number) => String(Number(x.toFixed(9))).replace('.', ',')
const num = (x: number) => [String(Number(x.toFixed(9)))]
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
/** склонение: 1 выстрел, 2 выстрела, 5 выстрелов */
const pl = (n: number, one: string, few: string, many: string) => {
  const a = Math.abs(n) % 100, b = a % 10
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many
}
/** дробь p/q записывается конечной десятичной */
const finite = (p: number, q: number) => { q /= gcd(p, q); while (q % 2 === 0) q /= 2; while (q % 5 === 0) q /= 5; return q === 1 }

interface Gen {
  kind: string
  topic: string
  level: Level
  make: (r: R) => Omit<Question, 'id' | 'topic' | 'level'>
  /** условие одинаковое, различаются варианты ответа */
  byOpts?: boolean
}

// ── Профильная математика ───────────────────────────────────────────────────────
const MATH: Gen[] = [
  {
    kind: 'em-tickets', topic: 'ege-math', level: 1,
    make: (r) => {
      const n = pick(r, [20, 25, 40, 50, 80, 100, 125, 200, 250])
      const k = int(r, 1, Math.floor(n / 2))
      const what = pick(r, ['про ряды', 'про вписанную окружность', 'про логарифмы', 'про производную'])
      return {
        q: `В сборнике ${n} билетов, в ${k} из них встречается вопрос ${what}. Найдите вероятность того, что в случайно выбранном билете такого вопроса **нет**.`,
        ans: num((n - k) / n),
        why: `Билетов без вопроса $${n} - ${k} = ${n - k}$. Все билеты равновозможны, поэтому $P = \\frac{${n - k}}{${n}} = ${dec((n - k) / n)}$. Ловушка — посчитать вероятность того, что вопрос **есть** ($${dec(k / n)}$).`,
      }
    },
  },
  {
    kind: 'em-shooter', topic: 'ege-math', level: 2,
    make: (r) => {
      const p = pick(r, [0.6, 0.7, 0.8, 0.9])
      const n = int(r, 3, 5)
      const k = int(r, 1, n - 1)
      const v = p ** k * (1 - p) ** (n - k)
      return {
        q: `Стрелок попадает в мишень с вероятностью ${dec(p)}. Он стреляет ${n} ${pl(n, 'раз', 'раза', 'раз')}. Найдите вероятность того, что он попадёт ${k === 1 ? 'при первом выстреле' : `при первых ${k} выстрелах`} и промахнётся при всех остальных.`,
        ans: num(v), tol: 1e-6,
        why: `Выстрелы независимы, поэтому вероятности перемножаются: $${dec(p)}^{${k}} \\cdot ${dec(1 - p)}^{${n - k}} = ${dec(v)}$. Порядок задан жёстко, поэтому число сочетаний $C_{${n}}^{${k}}$ **не** нужно — оно понадобилось бы, если бы спрашивали «ровно ${k} ${pl(k, 'попадание', 'попадания', 'попаданий')} в любом порядке».`,
      }
    },
  },
  {
    kind: 'em-atleast', topic: 'ege-math', level: 2,
    make: (r) => {
      const a = int(r, 1, 30) / 100, b = int(r, 1, 30) / 100
      const v = 1 - a * b
      return {
        q: `В кабинете два принтера, они ломаются независимо. Вероятность, что к концу дня сломается первый, равна ${dec(a)}, второй — ${dec(b)}. Найдите вероятность того, что к концу дня **хотя бы один** принтер будет работать.`,
        ans: num(v), tol: 1e-9,
        why: `Противоположное событие — сломались оба: $${dec(a)} \\cdot ${dec(b)} = ${dec(a * b)}$ (независимость). Значит, $P = 1 - ${dec(a * b)} = ${dec(v)}$. «Хотя бы один» почти всегда удобнее считать через дополнение.`,
      }
    },
  },
  {
    kind: 'em-factory', topic: 'ege-math', level: 2,
    make: (r) => {
      const s1 = pick(r, [30, 40, 60, 70, 75, 80])
      const d1 = int(r, 1, 5), d2 = int(r, 1, 5)
      const v = (s1 * d1 + (100 - s1) * d2) / 10000
      return {
        q: `Две фабрики выпускают одинаковые стёкла для фар. Первая делает ${s1}% всех стёкол, вторая — остальные. Первая выпускает ${d1}% бракованных стёкол, вторая — ${d2}%. Найдите вероятность того, что случайно купленное стекло окажется бракованным.`,
        ans: num(v), tol: 1e-9,
        why: `Формула полной вероятности: $P = ${dec(s1 / 100)} \\cdot ${dec(d1 / 100)} + ${dec((100 - s1) / 100)} \\cdot ${dec(d2 / 100)} = ${dec((s1 * d1) / 10000)} + ${dec(((100 - s1) * d2) / 10000)} = ${dec(v)}$.`,
      }
    },
  },
  {
    kind: 'em-dice', topic: 'ege-math', level: 1,
    make: (r) => {
      const s = int(r, 3, 11)
      let c = 0
      const pairs: string[] = []
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s) { c++; pairs.push(`(${a}; ${b})`) }
      const v = Math.round((c / 36) * 100) / 100
      return {
        q: `Игральную кость бросают дважды. Найдите вероятность того, что сумма выпавших очков равна ${s}. Ответ округлите до сотых.`,
        ans: [v.toFixed(2)], tol: 0.0051,
        why: `Всего исходов $6 \\cdot 6 = 36$. Подходят: ${pairs.join(', ')} — их ${c}. $P = \\frac{${c}}{36} \\approx ${dec(c / 36)}$, округляем до сотых: $${v.toFixed(2).replace('.', ',')}$.`,
      }
    },
  },
  {
    kind: 'em-percent', topic: 'ege-math', level: 1,
    make: (r) => {
      const a = pick(r, [10, 20, 25, 30, 40, 50]), b = pick(r, [10, 20, 25, 30, 40, 50])
      const k = (1 + a / 100) * (1 - b / 100)
      const ch = Math.round((k - 1) * 10000) / 100
      return {
        q: `Цену товара сначала повысили на ${a}%, а затем снизили на ${b}%. На сколько процентов изменилась цена по сравнению с исходной? (Если уменьшилась, ответ запишите со знаком минус.)`,
        ans: num(ch), tol: 1e-9,
        why: `Проценты применяются к разным базам, поэтому множители перемножаются: $${dec(1 + a / 100)} \\cdot ${dec(1 - b / 100)} = ${dec(k)}$. Изменение: $${dec(k)} - 1 = ${dec(k - 1)}$, то есть ${dec(ch)}%. Ловушка — сложить проценты ($${a} - ${b} = ${a - b}$%).`,
      }
    },
  },
  {
    kind: 'em-log', topic: 'ege-math', level: 1,
    make: (r) => {
      const a = pick(r, [2, 3, 5])
      const k = int(r, 2, a === 2 ? 7 : 4)
      const x = int(r, 2, 12)
      const y = a ** k * x
      return {
        q: `Найдите значение выражения $\\log_{${a}} ${y} - \\log_{${a}} ${x}$.`,
        ans: [String(k)],
        why: `Разность логарифмов с одинаковым основанием — логарифм частного: $\\log_{${a}} \\frac{${y}}{${x}} = \\log_{${a}} ${a ** k} = ${k}$, так как $${a}^{${k}} = ${a ** k}$.`,
      }
    },
  },
  {
    kind: 'em-powers', topic: 'ege-math', level: 1,
    make: (r) => {
      const a = pick(r, [2, 3, 5, 7])
      const m = int(r, 2, 9), n = int(r, 2, 9)
      const k = int(r, 1, m + n - 1)
      const e = m + n - k
      const v = a ** e
      return {
        q: `Найдите значение выражения $\\dfrac{${a}^{${m}} \\cdot ${a}^{${n}}}{${a}^{${k}}}$.`,
        ans: [String(v)],
        why: `При умножении степеней с одним основанием показатели складываются, при делении — вычитаются: $${a}^{${m} + ${n} - ${k}} = ${a}^{${e}} = ${v}$.`,
      }
    },
  },
  {
    kind: 'em-extremum', topic: 'ege-math', level: 2,
    make: (r) => {
      const p = int(r, 1, 9)
      const c = int(r, -20, 20)
      const max = r() < 0.5
      const ans = max ? -p : p
      return {
        q: `Найдите точку ${max ? 'максимума' : 'минимума'} функции $y = x^3 - ${3 * p * p}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)}$.`,
        ans: [String(ans)],
        why: `$y' = 3x^2 - ${3 * p * p} = 3(x - ${p})(x + ${p})$. Производная положительна при $x < -${p}$, отрицательна на $(-${p}; ${p})$ и снова положительна при $x > ${p}$. Значит, $x = -${p}$ — максимум (рост сменяется убыванием), $x = ${p}$ — минимум. Ответ: $${ans}$. Свободный член ${c} на точку экстремума не влияет.`,
      }
    },
  },
  {
    kind: 'em-deriv', topic: 'ege-math', level: 1,
    make: (r) => {
      const a = int(r, 1, 6) * pick(r, [1, -1]), b = int(r, 1, 9) * pick(r, [1, -1]), c = int(r, 1, 9) * pick(r, [1, -1]), x0 = int(r, -4, 4)
      const v = 2 * a * x0 + b
      return {
        q: `Найдите значение производной функции $f(x) = ${a}x^2 ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)}$ в точке $x_0 = ${x0}$.`,
        ans: [String(v)],
        why: `$f'(x) = ${2 * a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}$, поэтому $f'(${x0}) = ${2 * a} \\cdot ${x0 < 0 ? `(${x0})` : x0} ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${v}$.`,
      }
    },
  },
  {
    kind: 'em-progr', topic: 'ege-math', level: 1,
    make: (r) => {
      const a1 = int(r, -10, 20), d = int(r, -5, 7) || 3, n = int(r, 5, 25)
      const s = ((2 * a1 + (n - 1) * d) * n) / 2
      return {
        q: `Арифметическая прогрессия: $a_1 = ${a1}$, разность $d = ${d}$. Найдите сумму первых ${n} членов.`,
        ans: [String(s)],
        why: `$S_n = \\frac{2a_1 + (n-1)d}{2} \\cdot n = \\frac{${2 * a1} + ${n - 1} \\cdot ${d < 0 ? `(${d})` : d}}{2} \\cdot ${n} = \\frac{${2 * a1 + (n - 1) * d}}{2} \\cdot ${n} = ${s}$.`,
      }
    },
  },
  {
    kind: 'em-expeq', topic: 'ege-math', level: 1,
    make: (r) => {
      const base = pick(r, [2, 3, 5])
      const lim = base === 2 ? 10 : base === 3 ? 6 : 4
      let a = 1, x = 0, b = 1, c = 99
      while (Math.abs(c) > lim) { a = int(r, 1, 4); x = int(r, -5, 6); b = int(r, 1, 6) * pick(r, [1, -1]); c = a * x + b }
      return {
        q: `Решите уравнение $${base}^{${a === 1 ? '' : a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}} = ${c >= 0 ? base ** c : `\\frac{1}{${base ** -c}}`}$.`,
        ans: [String(x)],
        why: `Запишем правую часть как степень ${base}: $${c >= 0 ? base ** c : `\\frac{1}{${base ** -c}}`} = ${base}^{${c}}$. Основания равны, значит, равны показатели: $${a === 1 ? '' : a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}$, откуда $x = ${x}$.`,
      }
    },
  },
  {
    kind: 'em-logeq', topic: 'ege-math', level: 1,
    make: (r) => {
      const a = pick(r, [2, 3, 4, 5]), k = int(r, 1, a === 2 ? 6 : 3), b = int(r, 1, 15) * pick(r, [1, -1])
      const x = a ** k - b
      return {
        q: `Решите уравнение $\\log_{${a}}(x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}) = ${k}$.`,
        ans: [String(x)],
        why: `По определению логарифма $x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${a}^{${k}} = ${a ** k}$, откуда $x = ${x}$. Проверка ОДЗ: $x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${a ** k} > 0$ — корень подходит.`,
      }
    },
  },
  {
    kind: 'em-sqrteq', topic: 'ege-math', level: 1,
    make: (r) => {
      const a = int(r, 1, 6), c = int(r, 1, 9)
      let x = int(r, -10, 15)
      let b = c * c - a * x
      if (b === 0) { x += 1; b = c * c - a * x }
      return {
        q: `Найдите корень уравнения $\\sqrt{${a === 1 ? '' : a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}} = ${c}$.`,
        ans: [String(x)],
        why: `Возводим в квадрат (правая часть ${c} > 0, так что лишних корней не появится): $${a === 1 ? '' : a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c * c}$, $${a === 1 ? '' : a}x = ${a * x}$, $x = ${x}$.`,
      }
    },
  },
  {
    kind: 'em-credit-diff', topic: 'ege-math', level: 3,
    make: (r) => {
      const n = pick(r, [6, 9, 12, 15, 18, 24])
      const rate = pick(r, [1, 2, 3, 4, 5])
      // сумма кратна 2n, чтобы ответ был целым
      const S = 2 * n * int(r, 10, 60) * 1000
      const over = (S * rate * (n + 1)) / 200
      return {
        q: `Кредит ${S.toLocaleString('ru-RU')} рублей взят на ${n} месяцев. В начале каждого месяца долг растёт на ${rate}%, затем выплачивается часть долга так, что долг каждый месяц уменьшается на одну и ту же сумму по сравнению с прошлым месяцем. Сколько рублей составит **переплата** по кредиту?`,
        ans: [String(over)],
        why: `Это дифференцированная схема: долг убывает как $S, \\frac{${n - 1}}{${n}}S, \\dots, \\frac{1}{${n}}S, 0$. Проценты платятся с каждого из этих долгов: $\\frac{${rate}}{100} \\cdot S \\cdot \\left(1 + \\frac{${n - 1}}{${n}} + \\dots + \\frac{1}{${n}}\\right) = \\frac{${rate}}{100} \\cdot S \\cdot \\frac{${n} + 1}{2}$. Получаем $${dec(rate / 100)} \\cdot ${S} \\cdot ${dec((n + 1) / 2)} = ${over}$ рублей.`,
      }
    },
  },
  {
    kind: 'em-annuity2', topic: 'ege-math', level: 3,
    make: (r) => {
      const [rate, num_, den] = pick(r, [[10, 121, 210], [20, 36, 55], [25, 25, 36], [50, 9, 10]] as const)
      // X = S·k²/(k+1), k = 1 + rate/100; X = S·num/den
      const S = den * int(r, 2, 20) * 10000
      const X = (S * num_) / den
      return {
        q: `${S.toLocaleString('ru-RU')} рублей взяли в кредит под ${rate}% годовых на 2 года. Каждый год в конце года долг сначала растёт на ${rate}%, затем вносится платёж. Оба платежа одинаковые, долг гасится полностью. Найдите размер платежа.`,
        ans: [String(X)],
        why: `Пусть $k = ${dec(1 + rate / 100)}$, платёж $X$. После первого года долг $Sk - X$, после второго $(Sk - X)k - X = 0$. Отсюда $X = \\frac{Sk^2}{k + 1} = \\frac{${S} \\cdot ${dec((1 + rate / 100) ** 2)}}{${dec(2 + rate / 100)}} = ${X}$ рублей.`,
      }
    },
  },
  {
    kind: 'em-cube', topic: 'ege-math', level: 1,
    make: (r) => {
      const k = int(r, 2, 5)
      const what = pick(r, ['объём', 'площадь поверхности'] as const)
      const v = what === 'объём' ? k ** 3 : k ** 2
      return {
        q: `Каждое ребро куба увеличили в ${k} ${pl(k, 'раз', 'раза', 'раз')}. Во сколько раз увеличился его ${what}?`,
        ans: [String(v)],
        why: `${what === 'объём' ? `Объём куба $a^3$, поэтому при ребре $${k}a$ он равен $${k}^3 a^3$ — в ${v} раз больше.` : `Площадь поверхности $6a^2$, при ребре $${k}a$ она $6 \\cdot ${k}^2 a^2$ — в ${v} раз больше.`} Правило: длины в $k$ раз → площади в $k^2$, объёмы в $k^3$.`,
      }
    },
  },
  {
    kind: 'em-pyth', topic: 'ege-math', level: 1,
    make: (r) => {
      const [a, b, c] = pick(r, [[3, 4, 5], [4, 3, 5], [7, 24, 25], [24, 7, 25], [15, 20, 25], [20, 15, 25]] as const)
      const m = int(r, 1, 4)
      // на ЕГЭ ответ — конечная десятичная дробь: тангенс берём, только если он такой
      const ask = pick(r, finite(a, b) ? ['cos', 'sin', 'tg'] as const : ['cos', 'sin'] as const)
      const [p, q] = ask === 'cos' ? [b, c] : ask === 'sin' ? [a, c] : [a, b]
      return {
        q: `В прямоугольном треугольнике $ABC$ угол $C$ прямой, $BC = ${a * m}$, $AC = ${b * m}$. Найдите $${ask === 'tg' ? '\\operatorname{tg}' : '\\' + ask} A$.`,
        ans: num(p / q), tol: 1e-9,
        why: `Гипотенуза $AB = \\sqrt{${a * m}^2 + ${b * m}^2} = ${c * m}$. Для угла $A$ противолежащий катет $BC = ${a * m}$, прилежащий $AC = ${b * m}$. ${ask === 'cos' ? `$\\cos A = \\frac{AC}{AB} = \\frac{${b * m}}{${c * m}}$` : ask === 'sin' ? `$\\sin A = \\frac{BC}{AB} = \\frac{${a * m}}{${c * m}}$` : `$\\operatorname{tg} A = \\frac{BC}{AC} = \\frac{${a * m}}{${b * m}}$`} $= ${dec(p / q)}$.`,
      }
    },
  },
  {
    kind: 'em-vectors', topic: 'ege-math', level: 1,
    make: (r) => {
      const a = [int(r, -6, 6), int(r, -6, 6)], b = [int(r, -6, 6), int(r, -6, 6)]
      const d = a[0] * b[0] + a[1] * b[1]
      return {
        q: `Даны векторы $\\vec a(${a[0]}; ${a[1]})$ и $\\vec b(${b[0]}; ${b[1]})$. Найдите скалярное произведение $\\vec a \\cdot \\vec b$.`,
        ans: [String(d)],
        why: `$\\vec a \\cdot \\vec b = x_1x_2 + y_1y_2 = ${a[0]} \\cdot ${b[0] < 0 ? `(${b[0]})` : b[0]} + ${a[1]} \\cdot ${b[1] < 0 ? `(${b[1]})` : b[1]} = ${d}$. ${d === 0 ? 'Ноль — значит, векторы перпендикулярны.' : d > 0 ? 'Положительное — угол между векторами острый.' : 'Отрицательное — угол тупой.'}`,
      }
    },
  },
  {
    kind: 'em-motion', topic: 'ege-math', level: 2,
    make: (r) => {
      let v = 0, u = 0, t = 0, s = 0.5
      while (!Number.isInteger(s)) { v = int(r, 4, 30); u = int(r, 1, Math.min(v - 1, 6)); t = int(r, 2, 10); s = ((v * v - u * u) * t) / (2 * v) }
      return {
        q: `Моторная лодка прошла против течения реки некоторое расстояние и вернулась обратно, затратив на весь путь ${t} ч (без стоянок). Собственная скорость лодки ${v} км/ч, скорость течения ${u} км/ч. Найдите расстояние в одну сторону (в км).`,
        ans: [String(s)],
        why: `Против течения скорость $${v} - ${u} = ${v - u}$, по течению $${v + u}$ км/ч. Уравнение: $\\frac{S}{${v - u}} + \\frac{S}{${v + u}} = ${t}$, то есть $S \\cdot \\frac{${2 * v}}{${(v - u) * (v + u)}} = ${t}$, $S = \\frac{${t} \\cdot ${(v - u) * (v + u)}}{${2 * v}} = ${s}$ км.`,
      }
    },
  },
]

// ── Информатика (КЕГЭ) ───────────────────────────────────────────────────────────
const popcount = (x: bigint) => x.toString(2).split('').filter((c) => c === '1').length

const INF: Gen[] = [
  {
    kind: 'ei-ones', topic: 'ege-inf', level: 2,
    make: (r) => {
      const a = int(r, 50, 400), b = int(r, 10, a - 5), c = int(r, 1, 300)
      const v = 4n ** BigInt(a) + 2n ** BigInt(b) - BigInt(c)
      const ones = popcount(v)
      return {
        q: `Значение выражения $4^{${a}} + 2^{${b}} - ${c}$ записали в двоичной системе. Сколько единиц в этой записи?`,
        ans: [String(ones)],
        why: `Руками: $4^{${a}} = 2^{${2 * a}}$ — одна единица. Вычитание ${c} из $2^{${b}}$ даёт число из ${b} разрядов, где «съеденные» нули стали единицами: $2^{${b}} - ${c}$ имеет ${popcount(2n ** BigInt(b) - BigInt(c))} единиц. Итого $1 + ${popcount(2n ** BigInt(b) - BigInt(c))} = ${ones}$. На экзамене проще и надёжнее в Python:\n\n\`bin(4**${a} + 2**${b} - ${c}).count('1')\` → ${ones}.`,
      }
    },
  },
  {
    kind: 'ei-base', topic: 'ege-inf', level: 1,
    make: (r) => {
      const n = int(r, 100, 5000), k = pick(r, [3, 5, 6, 7, 8, 9])
      const s = n.toString(k)
      const ask = pick(r, ['digits', 'zeros', 'sum'] as const)
      const v = ask === 'digits' ? s.length : ask === 'zeros' ? s.split('').filter((c) => c === '0').length : s.split('').reduce((x, c) => x + Number(c), 0)
      return {
        q: `Число ${n} записали в системе счисления с основанием ${k}. ${ask === 'digits' ? 'Сколько цифр в этой записи?' : ask === 'zeros' ? 'Сколько нулей в этой записи?' : 'Найдите сумму цифр этой записи (в десятичной системе).'}`,
        ans: [String(v)],
        why: `Переводим делением на ${k} с остатком, остатки читаем снизу вверх: $${n}_{10} = ${s}_{${k}}$. ${ask === 'digits' ? `Цифр: ${v}.` : ask === 'zeros' ? `Нулей: ${v}.` : `Сумма цифр: ${s.split('').join(' + ')} = ${v}.`} В Python перевод пишется циклом \`while n: d.append(n % ${k}); n //= ${k}\`.`,
      }
    },
  },
  {
    kind: 'ei-truth', topic: 'ege-inf', level: 2,
    make: (r) => {
      const ops = [
        { s: 'x → y', f: (x: number, y: number) => (!x || y ? 1 : 0) },
        { s: 'y ≡ z', f: (y: number, z: number) => (y === z ? 1 : 0) },
        { s: '¬x ∨ w', f: (x: number, w: number) => (!x || w ? 1 : 0) },
        { s: 'z ∧ ¬w', f: (z: number, w: number) => (z && !w ? 1 : 0) },
        { s: 'w → z', f: (w: number, z: number) => (!w || z ? 1 : 0) },
        { s: 'x ∨ y', f: (x: number, y: number) => (x || y ? 1 : 0) },
      ]
      const args: Record<string, [string, string]> = { 'x → y': ['x', 'y'], 'y ≡ z': ['y', 'z'], '¬x ∨ w': ['x', 'w'], 'z ∧ ¬w': ['z', 'w'], 'w → z': ['w', 'z'], 'x ∨ y': ['x', 'y'] }
      const i = int(r, 0, ops.length - 1)
      let j = int(r, 0, ops.length - 2)
      if (j >= i) j++
      const conj = r() < 0.5
      const A = ops[i], B = ops[j]
      let cnt = 0
      for (let m = 0; m < 16; m++) {
        const v: Record<string, number> = { x: (m >> 3) & 1, y: (m >> 2) & 1, z: (m >> 1) & 1, w: m & 1 }
        const a = A.f(v[args[A.s][0]], v[args[A.s][1]]), b = B.f(v[args[B.s][0]], v[args[B.s][1]])
        if (conj ? a && b : a || b) cnt++
      }
      const py = (s: string) => s.replace('x → y', '(x <= y)').replace('w → z', '(w <= z)').replace('y ≡ z', '(y == z)').replace('¬x ∨ w', '(not x or w)').replace('z ∧ ¬w', '(z and not w)').replace('x ∨ y', '(x or y)')
      return {
        q: `Сколько существует наборов значений переменных $x, y, z, w$, при которых выражение $(${A.s}) ${conj ? '∧' : '∨'} (${B.s})$ истинно?`,
        ans: [String(cnt)],
        why: `Всего наборов $2^4 = 16$. Перебор в Python (так решают задание 2 на КЕГЭ):\n\n\`\`\`python\nfrom itertools import product\nprint(sum(1 for x, y, z, w in product([0, 1], repeat=4)\n          if ${py(A.s)} ${conj ? 'and' : 'or'} ${py(B.s)}))\n\`\`\`\n\nРезультат: ${cnt}. Импликация $a → b$ в Python — это \`a <= b\`, эквивалентность — \`a == b\`.`,
      }
    },
  },
  {
    kind: 'ei-password', topic: 'ege-inf', level: 2,
    make: (r) => {
      const alph = int(r, 10, 300), len = int(r, 6, 40), users = pick(r, [20, 30, 50, 64, 100, 128, 200, 500])
      const bits = Math.ceil(Math.log2(alph))
      const bytes = Math.ceil((len * bits) / 8)
      return {
        q: `Пароль состоит из ${len} ${pl(len, 'символа', 'символов', 'символов')}, алфавит содержит ${alph} различных символов. Каждый символ кодируется одинаковым минимально возможным числом бит, а весь пароль — минимально возможным целым числом байт. Сколько байт нужно, чтобы хранить пароли ${users} пользователей?`,
        ans: [String(bytes * users)],
        why: `Бит на символ: наименьшее $i$, при котором $2^i \\ge ${alph}$, это $i = ${bits}$ ($2^{${bits}} = ${2 ** bits}$). Пароль: $${len} \\cdot ${bits} = ${len * bits}$ бит, округляем вверх до байт: $\\lceil ${len * bits} / 8 \\rceil = ${bytes}$. Всего $${bytes} \\cdot ${users} = ${bytes * users}$ байт. Ошибка-ловушка — сначала умножить на ${users}, а потом округлять: округляют **каждый пароль**.`,
      }
    },
  },
  {
    kind: 'ei-image', topic: 'ege-inf', level: 1,
    make: (r) => {
      const w = pick(r, [128, 256, 320, 512, 640, 1024]), h = pick(r, [64, 128, 256, 512, 768])
      const colors = pick(r, [2, 4, 16, 64, 256, 1024, 65536])
      const i = Math.log2(colors)
      const kb = (w * h * i) / 8 / 1024
      return {
        q: `Растровое изображение ${w}×${h} пикселей хранится без сжатия, палитра из ${colors} цветов, каждый пиксель кодируется минимальным числом бит. Сколько Кбайт занимает изображение? (1 Кбайт = 1024 байт)`,
        ans: num(kb), tol: 1e-9,
        why: `$${colors} = 2^{${i}}$, значит, ${i} бит на пиксель. Объём: $${w} \\cdot ${h} \\cdot ${i}$ бит $= ${(w * h * i) / 8}$ байт $= ${dec(kb)}$ Кбайт. Удобно раскладывать на степени двойки: всё делится нацело.`,
      }
    },
  },
  {
    kind: 'ei-words', topic: 'ege-inf', level: 2,
    make: (r) => {
      const k = int(r, 3, 6), L = int(r, 3, 6)
      const letters = 'КОТЕЛРАМ'.slice(0, k).split('')
      const target = letters[0]
      const variant = pick(r, ['exact1', 'atleast1', 'nostart'] as const)
      const v = variant === 'exact1' ? L * (k - 1) ** (L - 1) : variant === 'atleast1' ? k ** L - (k - 1) ** L : (k - 1) * k ** (L - 1)
      return {
        q: `Составляют слова длиной ${L} из букв ${letters.join(', ')} (буквы могут повторяться, любая последовательность считается словом). Сколько слов, ${variant === 'exact1' ? `в которых буква ${target} встречается **ровно один раз**` : variant === 'atleast1' ? `в которых буква ${target} встречается **хотя бы один раз**` : `которые **не начинаются** с буквы ${target}`}?`,
        ans: [String(v)],
        why: variant === 'exact1'
          ? `Выбираем позицию для ${target}: ${L} способов. На остальных ${L - 1} местах — любая из ${k - 1} других букв: $${k - 1}^{${L - 1}}$. Итого $${L} \\cdot ${(k - 1) ** (L - 1)} = ${v}$.`
          : variant === 'atleast1'
            ? `Через дополнение: всего $${k}^{${L}} = ${k ** L}$ слов, без буквы ${target} — $${k - 1}^{${L}} = ${(k - 1) ** L}$. Ответ: $${k ** L} - ${(k - 1) ** L} = ${v}$.`
            : `Первая буква — любая, кроме ${target}: ${k - 1} способов, остальные ${L - 1} — любые: $${k}^{${L - 1}}$. Итого $${k - 1} \\cdot ${k ** (L - 1)} = ${v}$.`,
      }
    },
  },
  {
    kind: 'ei-programs', topic: 'ege-inf', level: 2,
    make: (r) => {
      const a = int(r, 1, 5), b = int(r, a + 8, a + 30)
      const mul = pick(r, [2, 3])
      const add2 = r() < 0.5
      const f: number[] = Array(b + 1).fill(0)
      f[a] = 1
      for (let x = a; x < b; x++) {
        if (!f[x]) continue
        if (x + 1 <= b) f[x + 1] += f[x]
        if (add2 && x + 2 <= b) f[x + 2] += f[x]
        if (x * mul <= b) f[x * mul] += f[x]
      }
      return {
        q: `У исполнителя ${add2 ? 'три команды: 1) прибавить 1, 2) прибавить 2, 3)' : 'две команды: 1) прибавить 1, 2)'} умножить на ${mul}. Сколько существует программ, которые преобразуют число ${a} в число ${b}?`,
        ans: [String(f[b])],
        why: `Динамика: $f(x)$ — число программ из ${a} в $x$, $f(${a}) = 1$, и каждое число передаёт свои программы вперёд. В Python:\n\n\`\`\`python\nf = [0] * ${b + 1}\nf[${a}] = 1\nfor x in range(${a}, ${b}):\n    for y in (x + 1${add2 ? ', x + 2' : ''}, x * ${mul}):\n        if y <= ${b}: f[y] += f[x]\nprint(f[${b}])\n\`\`\`\n\nОтвет: ${f[b]}.`,
      }
    },
  },
  {
    kind: 'ei-recur', topic: 'ege-inf', level: 2,
    make: (r) => {
      const c = int(r, 1, 5), k = int(r, 8, 25), m = pick(r, [2, 3])
      const F = (n: number): number => (n <= 1 ? c : n % 2 === 0 ? F(n - 1) + n : m * F(n - 2))
      const v = F(k)
      return {
        q: `Функция задана так: $F(n) = ${c}$ при $n \\le 1$; $F(n) = F(n-1) + n$ при чётном $n > 1$; $F(n) = ${m} \\cdot F(n-2)$ при нечётном $n > 1$. Найдите $F(${k})$.`,
        ans: [String(v)],
        why: `Проще всего посчитать программой (задание 16 КЕГЭ):\n\n\`\`\`python\ndef F(n):\n    if n <= 1: return ${c}\n    if n % 2 == 0: return F(n - 1) + n\n    return ${m} * F(n - 2)\nprint(F(${k}))\n\`\`\`\n\nОтвет: ${v}. Для больших $n$ добавляют \`@lru_cache\` или считают снизу вверх в списке.`,
      }
    },
  },
  {
    kind: 'ei-automaton', topic: 'ege-inf', level: 3,
    make: (r) => {
      const X = int(r, 40, 200)
      const R = (n: number) => {
        let s = n.toString(2)
        for (let t = 0; t < 2; t++) s += String(s.split('').filter((c) => c === '1').length % 2)
        return parseInt(s, 2)
      }
      let n = 1
      while (R(n) <= X) n++
      return {
        q: `Автомат получает натуральное $N$ и строит $R$ так: записывает $N$ в двоичной системе; дописывает справа остаток от деления суммы цифр на 2; затем ещё раз дописывает остаток от деления суммы цифр **новой** записи на 2. Полученная запись — двоичная запись $R$. Найдите наименьшее $R$, большее ${X}.`,
        ans: [String(R(n))],
        why: `Перебираем $N$ по возрастанию, пока $R$ не станет больше ${X}:\n\n\`\`\`python\ndef R(n):\n    s = bin(n)[2:]\n    for _ in range(2):\n        s += str(s.count('1') % 2)\n    return int(s, 2)\nn = 1\nwhile R(n) <= ${X}: n += 1\nprint(R(n))\n\`\`\`\n\nПри $N = ${n}$ получаем $R = ${R(n)}$ (двоичная ${R(n).toString(2)}). Заметь: после двух дописываний сумма цифр всегда чётна, а последняя цифра — 0, поэтому $R$ всегда чётное.`,
      }
    },
  },
  {
    kind: 'ei-sound', topic: 'ege-inf', level: 2,
    make: (r) => {
      const hz = pick(r, [8, 16, 32, 64]) * 1000, depth = pick(r, [8, 16, 24, 32]), ch = pick(r, [1, 2, 4]), sec = pick(r, [16, 32, 60, 64, 120, 128, 240, 256])
      const mb = (hz * depth * ch * sec) / 8 / 1024 / 1024
      const v = Math.round(mb)
      return {
        q: `Звук записали ${ch === 1 ? 'в моно' : ch === 2 ? 'в стерео (2 канала)' : 'в квадро (4 канала)'} с частотой дискретизации ${hz / 1000} кГц и глубиной ${depth} бит, длительность ${sec} с, без сжатия. Сколько Мбайт получится? Ответ округлите до целого.`,
        ans: [String(v)], tol: 0.5,
        why: `Объём = частота × глубина × каналы × время $= ${hz} \\cdot ${depth} \\cdot ${ch} \\cdot ${sec}$ бит $= ${(hz * depth * ch * sec) / 8}$ байт $\\approx ${dec(Math.round(mb * 1000) / 1000)}$ Мбайт (1 Мбайт $= 2^{20}$ байт). Округляем: ${v}. Помни: кГц — это 1000 Гц, а Кбайт — 1024 байт.`,
      }
    },
  },
]

// ── Русский язык: ударения (орфоэпический минимум) ────────────────────────────────
// Ударная гласная — заглавная. Список — из орфоэпического словника ФИПИ, только слова, где сомнений нет.
export const STRESS = [
  'аэропОрты', 'бАнты', 'бОроду', 'бухгАлтеров', 'вероисповЕдание', 'водопровОд', 'газопровОд', 'граждАнство', 'дефИс', 'дешевИзна',
  'диспансЕр', 'докумЕнт', 'жалюзИ', 'знАчимый', 'Иксы', 'каталОг', 'квартАл', 'киломЕтр', 'кОнусы', 'корЫсть', 'крАны', 'кремЕнь',
  'лЕкторов', 'лыжнЯ', 'мЕстностей', 'мусоропровОд', 'намЕрение', 'нарОст', 'нЕдруг', 'недУг', 'некролОг', 'ненАвисть', 'нефтепровОд',
  'новостЕй', 'нОгтя', 'Отрочество', 'партЕр', 'портфЕль', 'пОручни', 'придАное', 'призЫв', 'сирОты', 'созЫв',
  'сосредотОчение', 'срЕдства', 'стАтуя', 'столЯр', 'тамОжня', 'тОрты', 'тУфля', 'цемЕнт', 'цЕнтнер', 'цепОчка', 'шАрфы',
  'щавЕль', 'экспЕрт', 'красИвее', 'кухОнный', 'ловкА', 'мозаИчный', 'оптОвый', 'прозорлИва', 'сливОвый', 'бралА', 'бралАсь',
  'взялА', 'взялАсь', 'влилАсь', 'ворвалАсь', 'воспринЯть', 'воспринялА', 'гналА', 'добралА', 'дождалАсь', 'дозвонИтся', 'дозИровать',
  'ждалА', 'жилОсь', 'закУпорить', 'звалА', 'звонИт', 'звонИм', 'кАшлянуть', 'клАла', 'клЕить', 'крАлась', 'кровоточИть', 'лгалА',
  'лилА', 'навралА', 'наделИт', 'надорвалАсь', 'назвалАсь', 'начАть', 'нАчал', 'началА', 'облегчИть', 'ободрИть', 'позвонИт', 'понЯв',
  'прибЫв', 'сверлИт', 'снялА', 'сорвалА', 'убралА', 'углубИть', 'балОванный', 'включЁнный', 'довезЁнный', 'зАгнутый',
  'зАнятый', 'занятА', 'запертА', 'заселенА', 'зАпертый', 'кормЯщий', 'кровоточАщий', 'нажИвший', 'начАвший', 'облегчЁнный', 'ободрЁнный',
  'поделЁнный', 'понЯвший', 'прИнятый', 'приручЁнный', 'проживАющий', 'снятА', 'сОгнутый', 'углублЁнный', 'отключЁнный',
  'досУг', 'Искра', 'обеспЕчение', 'кладовАя', 'жЁрдочка',
]

const VOWELS = 'аеёиоуыэюя'
/** неверный вариант: ударение на другой гласной (слова с ё не годятся — там ударение очевидно) */
function wrongStress(w: string, r: R): string | null {
  const low = w.toLowerCase()
  if (low.includes('ё')) return null
  const right = [...w].findIndex((c) => c !== c.toLowerCase())
  const others = [...low].map((c, i) => (VOWELS.includes(c) && i !== right ? i : -1)).filter((i) => i >= 0)
  if (!others.length) return null
  const i = pick(r, others)
  return low.slice(0, i) + low[i].toUpperCase() + low.slice(i + 1)
}

const RUS: Gen[] = [
  {
    kind: 'er-stress', topic: 'ege-rus', level: 1, byOpts: true,
    make: (r) => {
      const pool = STRESS.filter((w) => !w.toLowerCase().includes('ё'))
      const right = pick(r, pool)
      const wrong: string[] = []
      while (wrong.length < 3) {
        const w = pick(r, pool)
        const bad = w !== right && !wrong.some((x) => x.toLowerCase() === w.toLowerCase()) ? wrongStress(w, r) : null
        if (bad) wrong.push(bad)
      }
      const opts = [right, ...wrong]
      return {
        q: 'В каком слове ударение поставлено **верно**? Ударная гласная — заглавная.',
        opts, ans: 0,
        why: `Верно: **${right}**. В остальных словах правильно так: ${wrong.map((w) => pool.find((p) => p.toLowerCase() === w.toLowerCase())).map((w) => `**${w}**`).join(', ')}. Слова взяты из орфоэпического минимума ФИПИ. Совет: глаголы прошедшего времени женского рода (взялА, бралА, началА) почти всегда с ударением на окончании — выучи этот ряд целиком.`,
      }
    },
  },
]

export const EGE_GENERATORS: Gen[] = [...MATH, ...INF, ...RUS]

export const _test = { gcd, wrongStress }
