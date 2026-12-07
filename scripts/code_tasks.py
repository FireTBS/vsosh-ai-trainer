#!/usr/bin/env python3
"""Собирает задачи с кодом для Академии: условие, заготовку, эталон и тесты.
Ответы тестов получаются запуском эталонного решения, поэтому они всегда согласованы с ним.
Запуск: python3 scripts/code_tasks.py  → src/data/academy/codeTasks.ts
"""
import io, json, random, sys, contextlib, pathlib

R = random.Random(2026_12_07)
TASKS = []


def task(id, title, level, topic, statement, solution, inputs, starter='', tol=None, why=''):
    tests = []
    for inp in inputs:
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            sys.stdin = io.StringIO(inp)
            exec(compile(solution, id, 'exec'), {'__name__': '__main__'})
        sys.stdin = sys.__stdin__
        tests.append({'in': inp, 'out': out.getvalue()})
    TASKS.append({'id': id, 'title': title, 'level': level, 'topic': topic, 'statement': statement.strip(),
                  'starter': starter.strip() + '\n' if starter else '# Читай ввод через input() или sys.stdin, печатай ответ через print()\n', 'solution': solution.strip() + '\n',
                  'tests': tests, 'tol': tol, 'why': why.strip()})


def lines(*xs):
    return '\n'.join(str(x) for x in xs) + '\n'


# 1 ─────────────────────────────────────────
task('word-class', 'Часть речи по суффиксу', 1, 'py', r'''
Простейший «ИИ» для английских слов определяет часть речи по окончанию:

- оканчивается на `tion`, `ness` или `ment` — существительное, выведите `n`;
- на `ize` или `ify` — глагол, `v`;
- на `ous`, `ful` или `able` — прилагательное, `a`;
- иначе — `?`.

Если подходит несколько правил, выбирается первое по списку.

**Ввод.** В первой строке $n$ ($1 \le n \le 1000$), далее $n$ слов из строчных латинских букв, по одному в строке.

**Вывод.** $n$ строк — по символу на слово.
''', r'''
n = int(input())
for _ in range(n):
    w = input().strip()
    if w.endswith(('tion', 'ness', 'ment')): print('n')
    elif w.endswith(('ize', 'ify')): print('v')
    elif w.endswith(('ous', 'ful', 'able')): print('a')
    else: print('?')
''', [lines(5, 'station', 'organize', 'famous', 'cat', 'kindness'),
      lines(4, 'ment', 'able', 'ify', 'a'),
      lines(3, 'mentize', 'tionable', 'fulness'),
      lines(6, 'beautiful', 'classify', 'movement', 'readable', 'tion', 'xyz')],
     starter='n = int(input())\nfor _ in range(n):\n    w = input().strip()\n    # твой код\n',
     why='`str.endswith` принимает кортеж окончаний. Порядок проверок важен: слово `tionable` оканчивается на `able`, но не на `tion`, а `fulness` — на `ness`, поэтому это существительное.')

# 2 ─────────────────────────────────────────
task('one-hot', 'One-hot с неизвестными категориями', 1, 'prep', r'''
Категории нумеруются в порядке **первого появления** в обучающем списке (повторы игнорируются). One-hot код категории — вектор длины $k$ (число разных категорий), где на её позиции 1, остальные 0. Неизвестная категория кодируется вектором из одних нулей — так делает `OneHotEncoder(handle_unknown='ignore')`.

**Ввод.** Строка с $n$, затем $n$ строк-категорий (обучение). Затем строка с $q$ и $q$ строк-запросов.

**Вывод.** Для каждого запроса — $k$ чисел через пробел.
''', r'''
n = int(input())
idx = {}
for _ in range(n):
    s = input().strip()
    if s not in idx: idx[s] = len(idx)
q = int(input())
k = len(idx)
for _ in range(q):
    v = [0] * k
    s = input().strip()
    if s in idx: v[idx[s]] = 1
    print(*v)
''', [lines(4, 'red', 'green', 'red', 'blue', 3, 'blue', 'red', 'black'),
      lines(1, 'x', 2, 'x', 'y'),
      lines(5, 'b', 'a', 'b', 'c', 'a', 4, 'a', 'b', 'c', 'd')],
     why='Словарь «категория → номер» заполняется только новыми значениями. Вектор создаём заново для каждого запроса: `[0] * k` — безопасно, это список чисел, а не списков.')

# 3 ─────────────────────────────────────────
def metrics_input(n, pos_rate, acc):
    ys = [1 if R.random() < pos_rate else 0 for _ in range(n)]
    ps = [y if R.random() < acc else 1 - y for y in ys]
    return lines(n, *(f'{y} {p}' for y, p in zip(ys, ps)))

task('conf-matrix', 'Матрица ошибок и F1', 1, 'val', r'''
Даны истинные метки $y_i$ и предсказания $p_i$ бинарного классификатора (0 или 1). Посчитайте TP, FP, FN, TN, а затем precision, recall и $F_1$.

Если знаменатель равен нулю, соответствующая метрика считается равной 0.

**Ввод.** $n$ ($1 \le n \le 10^5$), затем $n$ строк вида `y p`.

**Вывод.** Первая строка: `TP FP FN TN`. Вторая: precision, recall и F1 через пробел с 4 знаками после точки.
''', r'''
import sys
data = sys.stdin.read().split()
n = int(data[0])
tp = fp = fn = tn = 0
for i in range(n):
    y, p = int(data[1 + 2 * i]), int(data[2 + 2 * i])
    if y == 1 and p == 1: tp += 1
    elif y == 0 and p == 1: fp += 1
    elif y == 1 and p == 0: fn += 1
    else: tn += 1
pr = tp / (tp + fp) if tp + fp else 0
rc = tp / (tp + fn) if tp + fn else 0
f1 = 2 * pr * rc / (pr + rc) if pr + rc else 0
print(tp, fp, fn, tn)
print(f'{pr:.4f} {rc:.4f} {f1:.4f}')
''', [lines(6, '1 1', '0 1', '1 0', '0 0', '1 1', '0 0'),
      lines(3, '0 0', '0 0', '0 0'),
      metrics_input(200, 0.1, 0.9), metrics_input(5000, 0.02, 0.97), metrics_input(1000, 0.5, 0.7)],
     tol=1e-4,
     why='Классика олимпиадной теории. Главное — не делить на ноль: модель, которая ни разу не сказала «1», имеет precision 0 по нашему соглашению (sklearn в этом случае тоже возвращает 0 с предупреждением).')

# 4 ─────────────────────────────────────────
def thr_input(n):
    rows = []
    for _ in range(n):
        y = 1 if R.random() < 0.35 else 0
        p = min(0.99, max(0.01, R.gauss(0.65 if y else 0.35, 0.2)))
        rows.append(f'{p:.2f} {y}')
    return lines(n, *rows)

task('best-threshold', 'Лучший порог под F1', 2, 'val', r'''
Модель выдала вероятности $p_i$ класса 1, известны истинные метки $y_i$. Объект относится к классу 1, если $p_i \ge t$. Найдите максимальное значение $F_1$ по всем порогам $t$.

Достаточно перебрать пороги, равные самим $p_i$ (почему?). Если положительных предсказаний нет, $F_1 = 0$.

**Ввод.** $n$ ($1 \le n \le 2000$), затем $n$ строк `p y`.

**Вывод.** Максимальный $F_1$ с 4 знаками после точки.
''', r'''
n = int(input())
rows = [input().split() for _ in range(n)]
ps = [float(a) for a, _ in rows]
ys = [int(b) for _, b in rows]
pos = sum(ys)
best = 0.0
for t in set(ps):
    tp = sum(1 for p, y in zip(ps, ys) if p >= t and y == 1)
    fp = sum(1 for p, y in zip(ps, ys) if p >= t and y == 0)
    fn = pos - tp
    if tp:
        best = max(best, 2 * tp / (2 * tp + fp + fn))
print(f'{best:.4f}')
''', [lines(6, '0.9 1', '0.8 0', '0.7 1', '0.4 1', '0.3 0', '0.1 0'),
      lines(2, '0.5 0', '0.2 0'),
      lines(3, '0.5 1', '0.5 0', '0.5 1'),
      thr_input(50), thr_input(400)],
     tol=1e-4,
     why='Набор предсказанных единиц меняется только когда порог проходит через одно из $p_i$, поэтому достаточно перебрать их. Формула $F_1 = \\frac{2TP}{2TP + FP + FN}$ избавляет от отдельного подсчёта precision и recall. Решение за $O(n^2)$; после сортировки по убыванию $p$ можно за $O(n \\log n)$.')

# 5 ─────────────────────────────────────────
task('const-model', 'Лучшая константа для L1 и L2', 1, 'math', r'''
Константная модель всегда предсказывает число $c$. Для набора $y_1, \dots, y_n$ найдите:

1. $c_1$, минимизирующее $L_1(c) = \sum |y_i - c|$; если таких несколько — наименьшее;
2. $c_2$, минимизирующее $L_2(c) = \sum (y_i - c)^2$.

**Ввод.** $n$ ($1 \le n \le 10^5$), затем $n$ целых чисел в одной строке.

**Вывод.** $c_1$ и $c_2$ через пробел, каждое с 6 знаками после точки.
''', r'''
n = int(input())
y = sorted(map(int, input().split()))
c1 = y[(n - 1) // 2]
c2 = sum(y) / n
print(f'{c1:.6f} {c2:.6f}')
''', [lines(6, '1 2 3 9 10 10'), lines(1, '7'), lines(5, '2 3 4 10 11'), lines(4, '-5 -5 100 100'),
      lines(200, ' '.join(str(R.randint(-1000, 1000)) for _ in range(200)))],
     tol=1e-6,
     why='$L_1$ минимизирует медиана: при чётном $n$ подходит любое $c$ между двумя средними элементами, наименьшее — левый из них, `y[(n-1)//2]`. $L_2$ минимизирует среднее (производная $-2\\sum(y_i - c) = 0$). Эта задача была на муниципальном этапе Москвы 2025/26 в виде вопроса с ответом.')

# 6 ─────────────────────────────────────────
def knn_input(n, q):
    pts = R.sample(range(-500, 500), n + q)
    tr = [(x, 'A' if x + R.randint(-120, 120) < 0 else 'B') for x in pts[:n]]
    return lines(n, *(f'{x} {c}' for x, c in tr), q, *pts[n:])

task('knn-1d', '3 ближайших соседа на прямой', 2, 'unsup', r'''
Обучающая выборка — точки на прямой с метками классов (строки). Классифицируйте каждую точку запроса методом $k$ ближайших соседей с $k = 3$: возьмите 3 ближайшие обучающие точки и выберите самый частый класс среди них.

Если расстояния равны, ближе считается точка с меньшей координатой. Если классов поровну (все три разные), выбирается класс ближайшего соседа. Все координаты различны.

**Ввод.** $n$ ($3 \le n \le 1000$), затем $n$ строк `x класс`. Затем $q$ и $q$ строк с координатами запросов.

**Вывод.** $q$ строк — предсказанные классы.
''', r'''
from collections import Counter
n = int(input())
tr = []
for _ in range(n):
    x, c = input().split()
    tr.append((int(x), c))
q = int(input())
for _ in range(q):
    z = int(input())
    near = sorted(tr, key=lambda t: (abs(t[0] - z), t[0]))[:3]
    cnt = Counter(c for _, c in near)
    top = max(cnt.values())
    if top == 1: print(near[0][1])
    else: print(next(c for _, c in near if cnt[c] == top))
''', [lines(5, '1 A', '2 A', '3 B', '10 B', '11 B', 3, 0, 9, 6),
      lines(3, '0 X', '5 Y', '-5 Z', 2, 1, -100),
      lines(4, '0 A', '2 B', '4 B', '-2 A', 2, 1, 3),
      knn_input(30, 10), knn_input(300, 50)],
     why='Сортировка по ключу `(расстояние, координата)` сразу учитывает правило равенства. Для больших данных лучше сортировать точки один раз и искать соседей двумя указателями от позиции запроса (`bisect`).')

# 7 ─────────────────────────────────────────
def rect_input(n, m, q):
    a = [[R.randint(-9, 9) for _ in range(m)] for _ in range(n)]
    qs = []
    for _ in range(q):
        r1, r2 = sorted(R.sample(range(1, n + 1), 2)) if n > 1 else (1, 1)
        c1, c2 = sorted(R.sample(range(1, m + 1), 2)) if m > 1 else (1, 1)
        qs.append(f'{r1} {c1} {r2} {c2}')
    return lines(f'{n} {m}', *(' '.join(map(str, r)) for r in a), q, *qs)

task('heatmap', 'Сумма на тепловой карте', 2, 'algo', r'''
Тепловая карта — таблица $n \times m$ из целых чисел. Ответьте на $q$ запросов: сумма чисел в прямоугольнике со строками $r_1..r_2$ и столбцами $c_1..c_2$ (нумерация с 1, границы включительно).

**Ввод.** `n m` ($1 \le n, m \le 500$), затем $n$ строк по $m$ чисел. Затем $q$ ($1 \le q \le 10^5$) и $q$ строк `r1 c1 r2 c2`.

**Вывод.** $q$ чисел, по одному в строке.

Подсказка: $10^5$ запросов по $500 \times 500$ клеток в лоб не успеют.
''', r'''
import sys
data = sys.stdin.read().split()
n, m = int(data[0]), int(data[1])
pos = 2
P = [[0] * (m + 1) for _ in range(n + 1)]
for i in range(1, n + 1):
    row = P[i]; up = P[i - 1]
    for j in range(1, m + 1):
        row[j] = int(data[pos]) + row[j - 1] + up[j] - up[j - 1]
        pos += 1
q = int(data[pos]); pos += 1
out = []
for _ in range(q):
    r1, c1, r2, c2 = map(int, data[pos:pos + 4]); pos += 4
    out.append(P[r2][c2] - P[r1 - 1][c2] - P[r2][c1 - 1] + P[r1 - 1][c1 - 1])
print('\n'.join(map(str, out)))
''', [lines('3 3', '1 2 3', '4 5 6', '7 8 9', 3, '1 1 3 3', '2 2 2 2', '1 2 2 3'),
      lines('1 1', '-5', 1, '1 1 1 1'),
      rect_input(8, 6, 20), rect_input(60, 70, 300)],
     why='Двумерные префиксные суммы: $P[i][j]$ — сумма прямоугольника от $(1,1)$ до $(i,j)$. Ответ на запрос — формула включений-исключений за $O(1)$. Этот приём — часть решения «Тепловой карты» муниципального этапа Москвы 2025/26: там префиксы считают для каждого цвета.')

# 8 ─────────────────────────────────────────
def time_input(n):
    r = []
    for _ in range(n):
        a, b = R.randrange(1440), R.randrange(1440)
        r.append(f'{a // 60:02d}:{a % 60:02d} {b // 60:02d}:{b % 60:02d}')
    return lines(n, *r)

task('night-shift', 'Сеансы обучения через полночь', 1, 'algo', r'''
Модель обучалась $n$ сеансами. Для каждого сеанса известно время начала и конца в формате `ЧЧ:ММ`. Каждый сеанс длился меньше суток; если время конца меньше времени начала, сеанс перешёл через полночь. Если время конца равно времени начала, сеанс длился 0 минут.

**Ввод.** $n$, затем $n$ строк `начало конец`.

**Вывод.** Суммарная длительность в формате `часы:минуты` (минуты двумя цифрами, часы без ограничения).
''', r'''
def mins(s):
    h, m = map(int, s.split(':'))
    return 60 * h + m

n = int(input())
total = 0
for _ in range(n):
    a, b = input().split()
    total += (mins(b) - mins(a)) % 1440
print(f'{total // 60}:{total % 60:02d}')
''', [lines(2, '22:30 01:15', '10:00 12:05'), lines(1, '05:00 05:00'), lines(1, '23:59 00:00'), time_input(10), time_input(100)],
     why='Всё переводим в минуты от полуночи, разность берём по модулю $1440$: в Python `%` от отрицательного числа даёт неотрицательный остаток, поэтому переход через полночь обрабатывается сам.')

# 9 ─────────────────────────────────────────
def speed_input(n):
    a = [R.randint(1, 10**6) for _ in range(n)]
    k = R.randint(n, 3 * n)
    return lines(f'{n} {k}', ' '.join(map(str, a)))

task('gpu-speed', 'Минимальная мощность сервера', 2, 'algo', r'''
Нужно обработать $n$ датасетов, в $i$-м — $a_i$ гигабайт. Сервер мощностью $v$ обрабатывает за час до $v$ гигабайт одного датасета (остаток часа не переносится на другой датасет). Значит, на $i$-й датасет уйдёт $\lceil a_i / v \rceil$ часов. Есть $k$ часов. Найдите минимальное целое $v$, при котором всё успеется.

**Ввод.** `n k` ($1 \le n \le 10^5$, $n \le k \le 10^9$), затем $n$ чисел $a_i$ ($1 \le a_i \le 10^9$).

**Вывод.** Минимальное $v$.
''', r'''
n, k = map(int, input().split())
a = list(map(int, input().split()))

def hours(v):
    return sum((x + v - 1) // v for x in a)

lo, hi = 0, max(a)          # hours(hi) = n <= k, hours(0) — не годится
while hi - lo > 1:
    mid = (lo + hi) // 2
    if hours(mid) <= k: hi = mid
    else: lo = mid
print(hi)
''', [lines('4 8', '3 6 7 11'), lines('1 1', '1000000000'), lines('3 3', '5 5 5'), lines('3 100', '5 5 5'),
      speed_input(10), speed_input(2000)],
     why='Чем больше $v$, тем меньше часов — условие монотонно, значит, бинарный поиск по ответу. $\\lceil x / v \\rceil$ в целых числах: `(x + v - 1) // v`. Сложность $O(n \\log \\max a)$. Тот же приём решал задачу «Высокий спрос» районного этапа СПб 2025/26.')

# 10 ────────────────────────────────────────
def gd_input(n):
    w = R.uniform(-3, 3)
    xs = [round(R.uniform(-2, 2), 2) for _ in range(n)]
    ys = [round(w * x + R.gauss(0, 0.3), 2) for x in xs]
    return lines(f'{n} {R.choice([5, 20, 100])} 0.05', ' '.join(map(str, xs)), ' '.join(map(str, ys)))

task('grad-descent', 'Градиентный спуск руками', 2, 'lin', r'''
Модель $a(x) = w x$ без сдвига, функция потерь $Q(w) = \frac1n \sum_{i=1}^n (w x_i - y_i)^2$. Начиная с $w_0 = 0$, сделайте $k$ шагов градиентного спуска с шагом $\eta$:
$$w \leftarrow w - \eta\, Q'(w), \qquad Q'(w) = \frac2n\sum_{i=1}^n (w x_i - y_i)\, x_i.$$

**Ввод.** `n k eta`, затем строка из $n$ чисел $x_i$ и строка из $n$ чисел $y_i$.

**Вывод.** $w$ после $k$ шагов и значение $Q(w)$, через пробел, с 6 знаками после точки.
''', r'''
n, k, eta = input().split()
n, k, eta = int(n), int(k), float(eta)
x = list(map(float, input().split()))
y = list(map(float, input().split()))
w = 0.0
for _ in range(k):
    g = 2 / n * sum((w * a - b) * a for a, b in zip(x, y))
    w -= eta * g
q = sum((w * a - b) ** 2 for a, b in zip(x, y)) / n
print(f'{w:.6f} {q:.6f}')
''', [lines('3 1 0.1', '1 2 3', '2 4 6'), lines('3 50 0.1', '1 2 3', '2 4 6'), lines('2 3 0.5', '1 -1', '1 -1'),
      gd_input(10), gd_input(50)],
     tol=1e-6,
     why='Градиент считается по **текущему** $w$ для всех объектов, и только потом $w$ обновляется. Пример: $x = (1,2,3)$, $y = (2,4,6)$, $w_0 = 0$: $Q\'(0) = \\frac23(-2 - 8 - 18) = -18{,}67$, $w_1 = 1{,}8667$. С ростом $k$ $w \\to 2$.')

# 11 ────────────────────────────────────────
def gini_input(n):
    xs = R.sample(range(1, 2000), n)
    ys = [1 if x + R.randint(-400, 400) > 1000 else 0 for x in xs]
    return lines(n, ' '.join(map(str, xs)), ' '.join(map(str, ys)))

task('gini-split', 'Лучший сплит по Джини', 3, 'trees', r'''
Решающее дерево выбирает порог $t$ для одного числового признака: объекты с $x < t$ идут влево, остальные вправо. Качество разбиения — взвешенный критерий Джини:
$$\frac{n_L}{n} G_L + \frac{n_R}{n} G_R, \qquad G = 1 - p_0^2 - p_1^2.$$
Пороги берутся посередине между соседними различными значениями $x$ в отсортированном порядке. Найдите порог с минимальным критерием (при равенстве — наименьший порог).

**Ввод.** $n$ ($2 \le n \le 2000$), строка из $n$ различных целых $x_i$, строка из $n$ меток 0/1.

**Вывод.** Порог и значение критерия через пробел, оба с 4 знаками после точки.
''', r'''
n = int(input())
x = list(map(int, input().split()))
y = list(map(int, input().split()))
pts = sorted(zip(x, y))
total1 = sum(y)

def gini(cnt, ones):
    if cnt == 0: return 0.0
    p = ones / cnt
    return 1 - p * p - (1 - p) ** 2

best = None
ones_left = 0
for i in range(1, n):
    ones_left += pts[i - 1][1]
    t = (pts[i - 1][0] + pts[i][0]) / 2
    g = i / n * gini(i, ones_left) + (n - i) / n * gini(n - i, total1 - ones_left)
    if best is None or g < best[1] - 1e-12:
        best = (t, g)
print(f'{best[0]:.4f} {best[1]:.4f}')
''', [lines(6, '1 2 3 4 5 6', '0 0 0 1 1 1'), lines(4, '10 20 30 40', '0 1 0 1'), lines(2, '5 1', '1 1'),
      gini_input(20), gini_input(300)],
     tol=1e-4,
     why='Сортируем объекты по $x$ и идём слева направо, поддерживая число единиц слева — каждый порог оценивается за $O(1)$, всего $O(n \\log n)$. Именно так деревья в sklearn ищут разбиения. Сравнение с допуском `1e-12` защищает от ошибок округления при равных значениях.')

# 12 ────────────────────────────────────────
def km_input(n, k):
    centers = R.sample(range(-100, 100), k)
    xs = [round(R.gauss(R.choice(centers), 8), 1) for _ in range(n)]
    init = sorted(R.sample(xs, k))
    return lines(f'{n} {k}', ' '.join(map(str, xs)), ' '.join(map(str, init)))

task('kmeans-1d', 'k-means на прямой', 2, 'unsup', r'''
Выполните алгоритм k-means для точек на прямой:

1. каждая точка относится к ближайшему центру (при равенстве — к центру с меньшим номером);
2. каждый центр заменяется средним своих точек; если у центра нет точек, он не меняется;
3. шаги 1–2 повторяются, пока назначение точек меняется (не больше 100 итераций).

**Ввод.** `n k`, строка из $n$ чисел (точки), строка из $k$ чисел (начальные центры).

**Вывод.** Итоговые центры в исходном порядке, через пробел, с 4 знаками после точки.
''', r'''
n, k = map(int, input().split())
xs = list(map(float, input().split()))
c = list(map(float, input().split()))
assign = None
for _ in range(100):
    new = [min(range(k), key=lambda j: (abs(x - c[j]), j)) for x in xs]
    if new == assign: break
    assign = new
    for j in range(k):
        pts = [x for x, a in zip(xs, assign) if a == j]
        if pts: c[j] = sum(pts) / len(pts)
print(' '.join(f'{v:.4f}' for v in c))
''', [lines('6 2', '1 2 3 10 11 12', '1 2'), lines('3 2', '0 0 0', '0 5'), lines('4 1', '1 2 3 4', '100'),
      km_input(30, 3), km_input(200, 4)],
     tol=1e-4,
     why='Шаг назначения и шаг пересчёта чередуются, пока назначения не перестанут меняться — тогда и центры больше не изменятся. Пустой кластер — частый крайний случай: делить на 0 нельзя, центр оставляем на месте.')

# 13 ────────────────────────────────────────
def gb_input(n):
    rows = ['student_id,subject,score,cheat_flag,attempt_no']
    for _ in range(n):
        s = R.randint(1, max(3, n // 4))
        score = R.choice(['', str(R.randint(-20, 120)), str(round(R.uniform(0, 100), 1))])
        rows.append(f'{s},{R.choice(["math", "cs", "bio"])},{score},{R.choice(["True", "False", "False", "False"])},{R.choice([1, 1, 2])}')
    return lines(*rows)

task('group-by', 'Group By с очисткой', 2, 'pd', r'''
На стандартный ввод подаётся CSV с заголовком `student_id,subject,score,cheat_flag,attempt_no`. Выполните по порядку:

1. в `score` пустые значения замените на 0, значения меньше 0 — на 0, больше 100 — на 100;
2. удалите строки с `cheat_flag` = `True`;
3. оставьте только `attempt_no` = 1;
4. для каждого ученика посчитайте средний `score` по оставшимся строкам.

**Вывод.** Число учеников со средним **не меньше 60** и максимальный средний балл (с 2 знаками после точки). Если учеников не осталось, выведите `0 0.00`.

Модуль `csv` и `sys.stdin` подойдут; pandas в телефоне грузится долго, но тоже работает: `pd.read_csv(sys.stdin)`.
''', r'''
import sys, csv
from collections import defaultdict
r = csv.DictReader(sys.stdin)
acc = defaultdict(list)
for row in r:
    s = float(row['score']) if row['score'].strip() else 0.0
    s = min(100.0, max(0.0, s))
    if row['cheat_flag'].strip() == 'True': continue
    if int(row['attempt_no']) != 1: continue
    acc[row['student_id']].append(s)
avgs = [sum(v) / len(v) for v in acc.values()]
print(sum(1 for a in avgs if a >= 60), f'{max(avgs) if avgs else 0:.2f}')
''', [lines('student_id,subject,score,cheat_flag,attempt_no', '1,math,80,False,1', '1,cs,,False,1', '2,math,150,False,1', '2,cs,70,True,1', '3,bio,90,False,2'),
      lines('student_id,subject,score,cheat_flag,attempt_no', '1,math,50,True,1'),
      gb_input(40), gb_input(400)],
     tol=1e-2,
     why='Порядок шагов из условия важен: очистка до фильтрации, фильтры до усреднения. `csv.DictReader` читает строки как словари по заголовку. Задача по мотивам «Group By» муниципального этапа Москвы 2025/26 — там те же шаги выполнялись над файлом.')

# 14 ────────────────────────────────────────
def proba_input(n):
    names = R.sample(['cat', 'dog', 'fox', 'owl', 'bee', 'ant', 'cow', 'pig', 'yak', 'emu', 'elk', 'bat'], n)
    return lines(n, *(f'{nm} {R.choice([0.1, 0.25, 0.3, 0.05, 0.25, 0.15])}' for nm in names))

task('top-classes', 'Классы по уверенности модели', 1, 'py', r'''
Классификатор выдал вероятности для $n$ классов. Выведите классы в порядке убывания вероятности, а при равных вероятностях — в алфавитном порядке названий.

**Ввод.** $n$, затем $n$ строк `название вероятность`.

**Вывод.** $n$ названий, по одному в строке.
''', r'''
n = int(input())
rows = []
for _ in range(n):
    name, p = input().split()
    rows.append((name, float(p)))
for name, p in sorted(rows, key=lambda t: (-t[1], t[0])):
    print(name)
''', [lines(4, 'dog 0.3', 'cat 0.3', 'fox 0.1', 'owl 0.3'), lines(1, 'x 1.0'), proba_input(8), proba_input(12)],
     why='Сортировка по кортежу `(-вероятность, имя)`: минус разворачивает порядок только для первого ключа. `reverse=True` здесь не подходит — он развернул бы и алфавит.')

# 15 ────────────────────────────────────────
def plateau_input(n):
    loss, rows = 2.0, []
    for _ in range(n):
        loss = max(0.05, loss * R.uniform(0.85, 1.08))
        rows.append(f'{loss:.3f}')
    return lines(f'{n} {R.choice([1, 2, 3])} 0.5 0.1', *rows)

task('lr-plateau', 'Планировщик learning rate', 2, 'dl', r'''
Планировщик `ReduceLROnPlateau` уменьшает learning rate, когда ошибка на валидации перестаёт улучшаться. Правила:

- храним лучшую ошибку `best` (вначале — бесконечность) и счётчик `bad` (вначале 0);
- после каждой эпохи: если `loss < best`, то `best = loss`, `bad = 0`; иначе `bad += 1`;
- если `bad` стал **больше** `patience`, то `lr = lr * factor` и `bad = 0`.

**Ввод.** `n patience factor lr0`, затем $n$ строк — ошибки по эпохам.

**Вывод.** $n$ строк: learning rate после каждой эпохи (с учётом возможного уменьшения), в формате `{lr:.6g}` (Python: `f'{lr:.6g}'`).
''', r'''
n, patience, factor, lr = input().split()
n, patience, factor, lr = int(n), int(patience), float(factor), float(lr)
best, bad = float('inf'), 0
for _ in range(n):
    loss = float(input())
    if loss < best:
        best, bad = loss, 0
    else:
        bad += 1
    if bad > patience:
        lr *= factor
        bad = 0
    print(f'{lr:.6g}')
''', [lines('6 1 0.5 0.1', '1.0', '0.9', '0.95', '0.92', '0.91', '0.8'), lines('3 0 0.1 1', '1', '1', '1'),
      plateau_input(20), plateau_input(60)],
     tol=1e-9,
     why='Это моделирование состояния — тот же тип, что задача про ограничения скорости районного этапа СПб 2025/26: несколько переменных состояния и аккуратный порядок обновлений. Тонкость — «больше», а не «больше или равно» `patience`.')

# 16 ────────────────────────────────────────
def trace_input():
    a = [R.randint(-9, 9) for _ in range(4)]
    b = R.sample(range(-30, 31), 4)
    return lines(f'{a[0]} {a[1]}', f'{a[2]} {a[3]}', ' '.join(map(str, b)))

task('max-trace', 'Максимальный след', 1, 'math', r'''
Дана матрица $A$ размера $2 \times 2$ и четыре различных числа. Матрица $B$ составляется из этих чисел в любом порядке (24 варианта). Найдите максимальное значение следа $\operatorname{tr}(AB)$ — суммы диагональных элементов произведения.

**Ввод.** Две строки по два числа — матрица $A$. Третья строка — четыре числа.

**Вывод.** Максимальный $\operatorname{tr}(AB)$.
''', r'''
from itertools import permutations
a11, a12 = map(int, input().split())
a21, a22 = map(int, input().split())
nums = list(map(int, input().split()))
best = None
for x, y, z, w in permutations(nums):
    tr = a11 * x + a12 * z + a21 * y + a22 * w
    best = tr if best is None else max(best, tr)
print(best)
''', [lines('-1 4', '5 10', '-4 -5 20 25'), lines('2 -1', '3 5', '1 2 6 7'), trace_input(), trace_input(), trace_input()],
     why='Для $B = \\begin{pmatrix}x & y\\\\ z & w\\end{pmatrix}$: $\\operatorname{tr}(AB) = a_{11}x + a_{12}z + a_{21}y + a_{22}w$. Вариантов всего 24 — перебор. Математически: большие числа ставим против больших коэффициентов (перестановочное неравенство). Задача по мотивам муниципального этапа Москвы 2025/26.')

# 17 ────────────────────────────────────────
task('tree-survive', 'Связь листьев с корнем', 3, 'math', r'''
Полное бинарное дерево высоты $h$ (у корня два ребёнка, у каждого из них два, …, листья на глубине $h$). Каждое ребро независимо остаётся целым с вероятностью $p$. Найдите:

1. математическое ожидание числа листьев, связанных с корнем целыми рёбрами;
2. вероятность того, что с корнем связан **хотя бы один** лист.

**Ввод.** `h p` ($0 \le h \le 50$, $0 \le p \le 1$).

**Вывод.** Два числа через пробел с 6 знаками после точки.
''', r'''
h, p = input().split()
h, p = int(h), float(p)
expected = (2 * p) ** h
q = 1.0                      # высота 0: корень сам лист
for _ in range(h):
    q = 1 - (1 - p * q) ** 2
print(f'{expected:.6f} {q:.6f}')
''', [lines('2 0.9'), lines('0 0.3'), lines('1 0.9'), lines('20 0.9'), lines('10 0.5'), lines('50 0.6'), lines('3 1'), lines('5 0')],
     tol=1e-6,
     why='Ожидание — по линейности: $2^h$ листьев, каждый связан с вероятностью $p^h$, итого $(2p)^h$ (при $p = 0{,}9$ это $1{,}8^h$ — задача районного этапа СПб 2025/26). Вероятность «хотя бы один» — динамика по высоте: корень поддерева высоты $h$ связан с листом, если хотя бы через одного ребёнка: $q_h = 1 - (1 - p\\,q_{h-1})^2$, $q_0 = 1$.')

# 18 ────────────────────────────────────────
def tree_input(n):
    return lines(n, ' '.join(str(R.choice([0, 10, 25, 50, 50, 75, 90, 100])) for _ in range(2 ** n - 1)))

task('tree-paths', 'Вероятности путей в дереве', 2, 'trees', r"""
Полное бинарное дерево глубины $n$. Во внутренних вершинах записаны числа $p$ (проценты): из вершины идём **влево** с вероятностью $p\%$ и вправо с вероятностью $(100 - p)\%$. Вершины пронумерованы по уровням: корень — 1, дети вершины $v$ — $2v$ (левый) и $2v + 1$ (правый). Путь от корня до листа записывается строкой из `0` (влево) и `1` (вправо).

Выведите все $2^n$ строк в порядке **невозрастания** вероятности, а при равных вероятностях — в лексикографическом порядке.

**Ввод.** $n$ ($1 \le n \le 10$), затем $2^n - 1$ чисел $p_1, \dots$ ($0 \le p \le 100$).

**Вывод.** $2^n$ строк.

Подсказка: равные вероятности во float могут оказаться «чуть разными». Считай в целых числах.
""", r"""
n = int(input())
p = list(map(int, input().split()))
res = []
for mask in range(2 ** n):
    s = format(mask, f'0{n}b')
    v, pr = 1, 1
    for ch in s:
        pr *= p[v - 1] if ch == '0' else 100 - p[v - 1]
        v = 2 * v + (ch == '1')
    res.append((-pr, s))
for _, s in sorted(res):
    print(s)
""", [lines(2, '50 50 50'), lines(3, '40 90 20 90 100 70 0'), lines(1, '100'), tree_input(4), tree_input(7), tree_input(10)],
     why='Нумерация «как в куче» ($2v$, $2v+1$) позволяет не строить дерево явно. Произведение процентов — целое число, поэтому равенство вероятностей проверяется точно; деление на $100^n$ порядок не меняет. Сортировка по `(-вероятность, строка)` даёт убывание по первому ключу и алфавит по второму. Задача по мотивам задания 5 муниципального этапа Москвы 2025/26 (там порядок был по неубыванию и глубина 3).')

# 19 ────────────────────────────────────────
def colors_input(n, m, k):
    a = [[R.randint(1, k) for _ in range(m)] for _ in range(n)]
    for c in range(1, k + 1):
        a[R.randrange(n)][R.randrange(m)] = c
    return lines(f'{n} {m} {k}', *(' '.join(map(str, r)) for r in a))

task('all-colors', 'Минимальный прямоугольник со всеми цветами', 3, 'algo', r"""
Таблица $n \times m$, в каждой клетке цвет от 1 до $k$ (каждый цвет встречается хотя бы раз). Найдите **площадь** прямоугольника наименьшей площади, в котором есть клетки всех $k$ цветов.

**Ввод.** `n m k` ($1 \le n, m \le 40$, $1 \le k \le 10$), затем $n$ строк по $m$ чисел.

**Вывод.** Минимальная площадь.

Подсказка: перебери пары строк (верх, низ), а по столбцам двигай два указателя.
""", r"""
n, m, k = map(int, input().split())
a = [list(map(int, input().split())) for _ in range(n)]
best = n * m
for top in range(n):
    col = [[0] * (k + 1) for _ in range(m)]     # col[j][c] — сколько цвета c в столбце j между top и bottom
    for bottom in range(top, n):
        for j in range(m):
            col[j][a[bottom][j]] += 1
        cnt = [0] * (k + 1)
        have = 0
        left = 0
        for right in range(m):
            for c in range(1, k + 1):
                if col[right][c]:
                    if cnt[c] == 0: have += 1
                    cnt[c] += col[right][c]
            while have == k:
                best = min(best, (bottom - top + 1) * (right - left + 1))
                for c in range(1, k + 1):
                    if col[left][c]:
                        cnt[c] -= col[left][c]
                        if cnt[c] == 0: have -= 1
                left += 1
print(best)
""", [lines('3 4 3', '1 1 2 2', '3 1 1 3', '1 2 2 2'), lines('1 1 1', '1'), lines('2 3 2', '1 1 1', '1 1 2'),
      colors_input(6, 7, 4), colors_input(15, 20, 6), colors_input(40, 40, 10)],
     why='Для фиксированных строк сверху и снизу таблица «сжимается» в строку столбцов, где у каждого столбца есть набор цветов. Дальше классические два указателя: расширяем окно вправо, пока не соберём все цвета, и сужаем слева, пока они ещё все есть. Счётчики `col` обновляются при добавлении нижней строки, поэтому их не нужно пересчитывать. Сложность $O(n^2 m k)$. Это задача по мотивам «Тепловой карты» муниципального этапа Москвы 2025/26 (там нужно было вывести сам прямоугольник, а ограничения больше).')

exec(open(pathlib.Path(__file__).resolve().parent / 'code_tasks_more.py', encoding='utf-8').read())
exec(open(pathlib.Path(__file__).resolve().parent / 'code_tasks_ml3.py', encoding='utf-8').read())
exec(open(pathlib.Path(__file__).resolve().parent / 'code_tasks_past.py', encoding='utf-8').read())

out = pathlib.Path(__file__).resolve().parent.parent / 'src/data/academy/codeTasks.ts'
out.write_text('// Сгенерировано scripts/code_tasks.py — не править руками.\n'
               'import type { CodeTask } from \'./codeTypes\'\n\n'
               f'export const CODE_TASKS: CodeTask[] = {json.dumps(TASKS, ensure_ascii=False, indent=1)}\n', encoding='utf-8')
print(len(TASKS), 'задач,', sum(len(t['tests']) for t in TASKS), 'тестов →', out)
