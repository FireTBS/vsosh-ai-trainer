# Задачи прошлых туров ВсОШ ИИ 2025/26 для сдачи прямо в приложении.
# Условия пересказаны своими словами, тесты наши. Подключается из code_tasks.py через exec.

def word_input():
    V = 'aeiou'
    tails = ['a', 'ion', 'on', 'd', 'z', 'o', 'n', 'e']
    w = ''.join(R.choice('bcdfgklmnprstvz' + V) for _ in range(R.randint(1, 8)))
    t = R.choice(tails)
    if t in 'dz' and R.random() < 0.5: w += R.choice(V)
    return lines(w + t)

task('spb25-gender', 'Район СПб 2025, A: род слов', 1, 'py', r'''
*Задача районного этапа СПб 2025 (условие своими словами). Полный разбор — в путеводителе, глава «Разбор: район СПб 2025».*

Слово из строчных латинских букв (длина от 2 до 40) женского рода, если оно:

1. оканчивается на `a`;
2. оканчивается на `d` или `z`, и перед этой буквой стоит гласная (`a`, `e`, `i`, `o`, `u`);
3. оканчивается на `ion`.

Иначе слово мужского рода. Выведите `f` для женского рода и `m` для мужского.
''', r'''
w = input().strip()
fem = w.endswith('a') or w.endswith('ion') or (w[-1] in 'dz' and w[-2] in 'aeiou')
print('f' if fem else 'm')
''', [lines('gato'), lines('rata'), lines('nation'), lines('bad'), lines('bd'), lines('on'), lines('libertad'), lines('quiz')] + [word_input() for _ in range(6)],
     why='Правило переводится в одно условие `if` с тремя частями через `or`. Ловушки: `strip()` от невидимых символов в конце строки и `nation` — женский род по третьему правилу, хотя оканчивается на `n`.')


def mat_input():
    return lines(f'{round(R.uniform(1, 1000), 3)} {round(R.uniform(-1000, 1000), 3)} {round(R.uniform(1, 1000), 3)}')

task('spb25-matrix', 'Район СПб 2025, F: корень из матрицы', 2, 'math', r'''
*Задача районного этапа СПб 2025 (условие своими словами).*

Дана матрица $A = \begin{pmatrix} a & b \\ 0 & c \end{pmatrix}$, где $1 \le a, c \le 1000$, $|b| \le 1000$. Найдите матрицу $X$, для которой $X \cdot X = A$ (умножение «строка на столбец»).

В оригинале можно было вывести любую подходящую $X$. Здесь, чтобы проверка была однозначной, выведите ту, у которой $x_{21} = 0$, а $x_{11}$ и $x_{22}$ **положительные**.

**Ввод.** Три числа $a$, $b$, $c$.

**Вывод.** $x_{11}$, $x_{12}$, $x_{21}$, $x_{22}$ через пробел (точность $10^{-6}$).
''', r'''
from math import sqrt
a, b, c = map(float, input().split())
p, r = sqrt(a), sqrt(c)
print(f'{p:.12f} {b / (p + r):.12f} 0 {r:.12f}')
''', [lines('1.0 0.0 1.0'), lines('4 5 9'), lines('1 -1000 1'), lines('1000 1000 1')] + [mat_input() for _ in range(4)],
     tol=1e-6,
     why='Ищем $X$ того же вида $\\begin{pmatrix} p & q \\\\ 0 & r \\end{pmatrix}$. Тогда $X^2 = \\begin{pmatrix} p^2 & q(p + r) \\\\ 0 & r^2 \\end{pmatrix}$, откуда $p = \\sqrt a$, $r = \\sqrt c$, $q = b / (p + r)$. Делить можно: $p + r \\ge 2$. Печатай не меньше 12 знаков.')


def speed_input(n):
    zone, hw, ev = 'city', False, []
    for _ in range(n):
        opts = ['limit', 'nolimit', 'cross']
        opts.append('nohighway' if hw else 'highway')
        if not hw: opts.append('nocity' if zone == 'city' else 'city')
        e = R.choice(opts)
        if e == 'limit': ev.append(f'limit {R.randint(5, 130)}'); continue
        if e == 'highway': hw = True
        elif e == 'nohighway': hw = False
        elif e == 'city': zone = 'city'
        elif e == 'nocity': zone = 'out'
        ev.append(e)
    return lines(n, *ev)

task('spb25-speed', 'Район СПб 2025, G: ограничение скорости', 2, 'algo', r'''
*Задача районного этапа СПб 2025 (условие своими словами).*

Лимиты по умолчанию: в городе 60, вне города 90, на магистрали 110. Изначально машина в городе, временного знака нет. События:

- `city` / `nocity` — въезд в город и выезд из него;
- `highway` / `nohighway` — начало и конец магистрали. После конца магистрали действует та зона, где магистраль началась;
- `limit x` — временный знак: максимум становится $x$ (может быть и больше лимита зоны);
- `nolimit` — отмена временного знака;
- `cross` — перекрёсток.

Временный знак отменяют `nolimit`, перекрёсток и любая смена зоны. После отмены действует лимит зоны.

**Ввод.** $n$ ($n \le 1000$), затем $n$ событий. Последовательность корректна.

**Вывод.** После каждого события — текущая максимальная скорость.
''', r'''
DEFAULT = {'city': 60, 'out': 90, 'highway': 110}
zone, before_hw, limit = 'city', 'city', None
out = []
for _ in range(int(input())):
    ev = input().split()
    if ev[0] == 'limit':
        limit = int(ev[1])
    else:
        limit = None
        if ev[0] == 'city': zone = 'city'
        elif ev[0] == 'nocity': zone = 'out'
        elif ev[0] == 'highway': before_hw, zone = zone, 'highway'
        elif ev[0] == 'nohighway': zone = before_hw
    out.append(limit if limit is not None else DEFAULT[zone])
print('\n'.join(map(str, out)))
''', [lines(9, 'cross', 'nocity', 'limit 30', 'nolimit', 'highway', 'limit 130', 'limit 90', 'nolimit', 'nohighway'), lines(1, 'nolimit'),
      speed_input(20), speed_input(200), speed_input(1000)],
     why='Моделирование с тремя переменными: текущая зона, зона до въезда на магистраль и временный знак. Любое событие, кроме `limit`, сбрасывает знак. Главная ошибка — забыть, откуда въехали на магистраль.')


def taxi_input(big):
    hi = 10 ** 9 if big else 100
    while True:
        n, m, A, B, C, D = (R.randint(1, hi) for _ in range(6))
        if A * (n - 1) + B >= D: return lines(n, m, A, B, C, D)

task('spb25-taxi', 'Район СПб 2025, H: высокий спрос', 3, 'algo', r'''
*Задача районного этапа СПб 2025 (условие своими словами).*

Пассажир номер $i$ ($0 \le i < n$) готов заплатить не больше $Ai + B$. Таксист номер $j$ ($0 \le j < m$) поедет за цену не меньше $Cj + D$. Каждый таксист везёт не больше одного пассажира. Выберите целую цену $x > 0$, при которой поедет больше всего пассажиров. Если таких цен несколько, выведите **наибольшую**.

**Ввод.** Числа $n, m, A, B, C, D$ по одному в строке, каждое от 1 до $10^9$. Гарантируется $A(n - 1) + B \ge D$.

**Вывод.** Одно число $x$.
''', r'''
n, m, A, B, C, D = (int(input()) for _ in range(6))
def riders(x):
    if x <= B: return n
    return max(0, n - (x - B + A - 1) // A)
def drivers(x):
    if x < D: return 0
    return min(m, (x - D) // C + 1)
top = A * (n - 1) + B
lo, hi = 1, top
while lo < hi:
    mid = (lo + hi + 1) // 2
    if drivers(mid) <= riders(mid): lo = mid
    else: hi = mid - 1
best = max(min(riders(lo), drivers(lo)), min(riders(lo + 1), drivers(lo + 1)))
lo, hi = 1, top
while lo < hi:
    mid = (lo + hi + 1) // 2
    if riders(mid) >= best: lo = mid
    else: hi = mid - 1
print(lo)
''', [lines(3, 3, 30, 70, 15, 80), lines(1, 1, 1, 5, 1, 5)] + [taxi_input(False) for _ in range(4)] + [taxi_input(True) for _ in range(4)],
     why='При цене $x$ пассажиров $R(x) = n - \\lceil (x - B)/A \\rceil$ (убывает), таксистов $T(x) = \\lfloor (x - D)/C \\rfloor + 1$ (растёт), едет $\\min$. Первый двоичный поиск находит последнюю цену, где таксистов не больше пассажиров: максимум достигается в ней или в следующей. Второй находит наибольшую цену, где пассажиров ещё хватает на этот максимум. Перебор всех цен тоже проходит, но только на маленьких тестах.')


def tree_input():
    return lines(' '.join(str(R.choice([0, 10, 20, 25, 50, 50, 75, 90, 100])) for _ in range(7)))

task('msk25-tree-order', 'Москва 2025, муниц. 5: дерево непринятия решений', 2, 'trees', r'''
*Задача муниципального этапа Москвы 2025/26 (условие своими словами).*

Полное бинарное дерево глубины 3. Внутренние вершины нумеруются по уровням слева направо: корень 1, его дети 2 и 3, затем 4, 5, 6, 7. В вершине $v$ записано $p_v$ процентов: с такой вероятностью идём влево (`0`), иначе вправо (`1`). Каждому листу соответствует строка из трёх символов `0`/`1`.

Выведите все 8 строк по **неубыванию** вероятности, а при равных вероятностях — в лексикографическом порядке.

**Ввод.** 7 целых чисел $p_1, \dots, p_7$ от 0 до 100.
''', r'''
p = list(map(int, input().split()))
res = []
for mask in range(8):
    s = format(mask, '03b'); v = 1; pr = 1
    for ch in s:
        pr *= p[v - 1] if ch == '0' else 100 - p[v - 1]
        v = 2 * v + (ch == '1')
    res.append((pr, s))
print('\n'.join(s for _, s in sorted(res)))
''', [lines('40 90 20 90 100 70 0'), lines('50 50 50 50 50 50 50'), lines('0 0 0 0 0 0 0')] + [tree_input() for _ in range(5)],
     why='Дети вершины $v$ — это $2v$ и $2v + 1$. Перебираем 8 строк, идём от корня и умножаем проценты. Считать нужно в **целых** (произведение процентов), иначе равные вероятности в `float` могут оказаться чуть разными, и порядок при равенстве сломается.')
