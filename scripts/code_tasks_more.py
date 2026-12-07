# Вторая порция задач с кодом: в духе КЕГЭ (задания 17, 24–27) и ВсОШ по ИИ (метрики, тексты, оптимизация).
# Подключается из code_tasks.py через exec — использует его task(), lines() и R.

# ── КЕГЭ ─────────────────────────────────────────────────────────────

def seq_input(n, lo, hi):
    return lines(n, *[R.randint(lo, hi) for _ in range(n)])

task('kege-17-pairs', 'КЕГЭ 17: пары соседей', 2, 'ege-inf', r'''
Дана последовательность целых чисел. Рассматриваются пары **соседних** элементов. Подходящая пара — та, в которой хотя бы одно число кратно 3, а сумма пары меньше максимального элемента всей последовательности.

Выведите количество подходящих пар и максимальную сумму среди них через пробел. Если таких пар нет, выведите `0 0`.

**Ввод.** $n$ ($2 \le n \le 10^5$), затем $n$ чисел по одному в строке, по модулю не больше $10^4$.
''', r'''
import sys
d = sys.stdin.read().split()
n = int(d[0]); a = list(map(int, d[1:1 + n]))
mx = max(a)
cnt, best = 0, None
for x, y in zip(a, a[1:]):
    if (x % 3 == 0 or y % 3 == 0) and x + y < mx:
        cnt += 1
        best = x + y if best is None else max(best, x + y)
print(cnt, best if best is not None else 0)
''', [lines(6, 3, 10, 4, 6, -2, 9), lines(2, 1, 2), lines(5, 9, 9, 9, 9, 9), seq_input(50, -100, 100), seq_input(1000, -10000, 10000), seq_input(3000, -10000, 10000)],
     why='Один проход по `zip(a, a[1:])` перебирает все соседние пары за $O(n)$. Важно взять максимум **всей** последовательности заранее, а не текущий. Кратность отрицательных чисел в Python работает правильно: `-6 % 3 == 0`.')


def str_input(n, alpha):
    return ''.join(R.choice(alpha) for _ in range(n)) + '\n'

task('kege-24-run', 'КЕГЭ 24: самая длинная цепочка', 2, 'ege-inf', r'''
Дана строка из заглавных латинских букв. Найдите длину самой длинной подстроки, в которой **никакие две соседние буквы не совпадают**.

**Ввод.** Одна строка длиной до $10^6$.

**Вывод.** Одно число.
''', r'''
s = input().strip()
best = cur = 1
for i in range(1, len(s)):
    cur = cur + 1 if s[i] != s[i - 1] else 1
    best = max(best, cur)
print(best)
''', [lines('ABBACDDA'), lines('AAAA'), lines('ABCDE'), str_input(100, 'AB'), str_input(5000, 'ABC'), str_input(20000, "XYZ")],
     why='Идём по строке и держим длину текущей «хорошей» цепочки: если буква отличается от предыдущей, цепочка продолжается, иначе начинается заново с длины 1. Ответ — максимум за проход. Это шаблон почти для всех задач 24: «длина текущего отрезка + сброс при нарушении».')

task('kege-24-letters', 'КЕГЭ 24: подстрока с ограничением на букву', 3, 'ege-inf', r'''
Дана строка из заглавных латинских букв и число $k$. Найдите длину самой длинной подстроки, в которой буква `A` встречается **не больше $k$ раз**.

**Ввод.** В первой строке $k$ ($0 \le k \le 1000$), во второй — строка длиной до $10^6$.
''', r'''
k = int(input())
s = input().strip()
best = left = cnt = 0
for right, ch in enumerate(s):
    if ch == 'A': cnt += 1
    while cnt > k:
        if s[left] == 'A': cnt -= 1
        left += 1
    best = max(best, right - left + 1)
print(best)
''', [lines(1, 'BAACAB'), lines(0, 'AAAA'), lines(2, 'BCD'), lines(3, str_input(200, 'ABC').strip()), lines(10, str_input(10000, "AAB").strip()), lines(500, str_input(20000, "ABCDEF").strip())],
     why='Два указателя: правая граница идёт вперёд, а левая сдвигается, пока букв `A` в окне больше $k$. Каждая граница проходит строку один раз — $O(n)$. Перебор всех подстрок за $O(n^2)$ на строке в миллион символов не успеет.')

task('kege-25-mask', 'КЕГЭ 25: числа по маске', 3, 'ege-inf', r'''
Маска числа состоит из цифр и символов: `?` — ровно одна любая цифра, `*` — любая последовательность цифр (возможно, пустая). Найдите все числа, **не превосходящие $N$**, которые подходят под маску и делятся на $d$. Выведите их в порядке возрастания, каждое в отдельной строке. Если таких нет, выведите `-1`. Числа записываются без ведущих нулей.

**Ввод.** Маска, затем $N$ ($N \le 10^7$) и $d$ через пробел.
''', r'''
from fnmatch import fnmatchcase
mask = input().strip()
N, d = map(int, input().split())
res = [x for x in range(d, N + 1, d) if fnmatchcase(str(x), mask)]
print('\n'.join(map(str, res)) if res else -1)
''', [lines('1?2*5', '100000 5'), lines('*00', '2000 7'), lines('9?9', '1000 11'), lines('12*3?', '1000000 13'), lines('*7*7', '10000000 2023'), lines('?', '9 10')],
     why='Модуль `fnmatch` понимает ровно такие маски: `?` — один символ, `*` — любая строка. Перебираем только кратные $d$ (`range(d, N + 1, d)`) — это в $d$ раз быстрее перебора всех чисел. Без `fnmatch` маску можно превратить в регулярное выражение: `?` → `\\d`, `*` → `\\d*`.')

def pack_input(n, cap):
    return lines(f'{cap} {n}', *[R.randint(1, cap // 3) for _ in range(n)])

task('kege-26-pack', 'КЕГЭ 26: архив на диске', 2, 'ege-inf', r'''
На диск объёмом $S$ нужно записать как можно **больше** файлов из списка. Выведите через пробел максимальное число файлов и максимальный размер файла, при котором это число ещё достигается (то есть среди всех способов записать максимум файлов выберите тот, где самый большой файл — наибольший).

**Ввод.** $S$ и $n$, затем $n$ размеров файлов по одному в строке.
''', r'''
import sys
d = list(map(int, sys.stdin.read().split()))
S, n = d[0], d[1]
a = sorted(d[2:2 + n])
total = cnt = 0
while cnt < n and total + a[cnt] <= S:
    total += a[cnt]; cnt += 1
# заменяем самый большой из взятых на самый большой возможный из оставшихся
rest = S - (total - a[cnt - 1]) if cnt else S
best = max(x for x in a[cnt - 1:] if x <= rest) if cnt else 0
print(cnt, best)
''', [lines('100 6', 80, 30, 50, 40, 30, 20), lines('10 3', 20, 30, 40), lines('9 4', 3, 3, 3, 3), pack_input(100, 1000), pack_input(1000, 50000), pack_input(2000, 10 ** 6)],
     why='Жадность: чтобы взять больше файлов, берём самые маленькие. Получили $k$ файлов. Чтобы максимизировать самый большой, выкидываем $k$-й (самый большой из взятых) и на его место ставим наибольший файл из оставшихся (включая его самого), который влезает в освободившееся место. Обычно ошибаются, если пытаются сразу «брать большие» — тогда файлов становится меньше.')

def pairs_input(n, hi):
    return lines(n, *[R.randint(1, hi) for _ in range(n)])

task('kege-27-pairs', 'КЕГЭ 27: пары с суммой, кратной k', 3, 'ege-inf', r'''
Дана последовательность натуральных чисел и число $k$. Найдите количество пар $(i < j)$, для которых $a_i + a_j$ делится на $k$.

**Ввод.** В первой строке $n$ и $k$ ($1 \le k \le 1000$, $n \le 10^6$), далее $n$ чисел по одному в строке.

Перебор всех пар за $O(n^2)$ на миллионе чисел не успеет — нужно решение за $O(n + k)$.
''', r'''
import sys
d = list(map(int, sys.stdin.read().split()))
n, k = d[0], d[1]
cnt = [0] * k
ans = 0
for x in d[2:2 + n]:
    r = x % k
    ans += cnt[(k - r) % k]
    cnt[r] += 1
print(ans)
''', [lines('5 3', 1, 2, 3, 4, 6), lines('4 2', 1, 3, 5, 7), lines('3 7', 7, 14, 21), pairs_input(1000, 1000).replace('1000\n', '1000 13\n', 1), pairs_input(3000, 10 ** 6).replace("3000\n", "3000 97\n", 1), pairs_input(4000, 10 ** 9).replace("4000\n", "4000 1000\n", 1)],
     why='Сумма делится на $k$, когда остатки дополняют друг друга: $r_i + r_j \\equiv 0 \\pmod k$. Идём слева направо и для каждого числа прибавляем, сколько **уже встретилось** чисел с остатком $(k - r) \\bmod k$. Так каждая пара считается ровно один раз. Это главный приём задания 27: хранить статистику по остаткам вместо перебора пар.')

def grid_input(n, m, p):
    rows = [''.join('#' if R.random() < p else '.' for _ in range(m)) for _ in range(n)]
    rows[0] = '.' + rows[0][1:]
    rows[-1] = rows[-1][:-1] + '.'
    return lines(f'{n} {m}', *rows)

task('kege-robot', 'Робот: самый дорогой путь', 2, 'ege-inf', r'''
Робот стоит в левой верхней клетке таблицы $n \times m$ и ходит только **вправо** или **вниз** до правой нижней клетки. В каждой клетке лежит монета, робот собирает монеты со всех клеток пути (включая первую и последнюю). Найдите максимальную и минимальную сумму через пробел.

**Ввод.** $n$ и $m$ ($1 \le n, m \le 500$), затем таблица.
''', r'''
n, m = map(int, input().split())
a = [list(map(int, input().split())) for _ in range(n)]
INF = float('inf')
mx = [[-INF] * m for _ in range(n)]
mn = [[INF] * m for _ in range(n)]
for i in range(n):
    for j in range(m):
        if i == 0 and j == 0:
            mx[i][j] = mn[i][j] = a[0][0]; continue
        up_mx = mx[i - 1][j] if i else -INF; left_mx = mx[i][j - 1] if j else -INF
        up_mn = mn[i - 1][j] if i else INF; left_mn = mn[i][j - 1] if j else INF
        mx[i][j] = max(up_mx, left_mx) + a[i][j]
        mn[i][j] = min(up_mn, left_mn) + a[i][j]
print(mx[-1][-1], mn[-1][-1])
''', [lines('2 3', '1 2 3', '4 5 6'), lines('1 1', 7), lines('3 1', 1, 2, 3)] +
     [lines(f'{n} {m}', *[' '.join(str(R.randint(1, 100)) for _ in range(m)) for _ in range(n)]) for n, m in [(5, 5), (30, 40), (60, 60)]],
     why='Динамика по таблице (задание 18 КЕГЭ, только в коде): в клетку можно прийти сверху или слева, поэтому лучший путь до неё — лучший из двух соседей плюс монета в клетке. Заполняем строку за строкой, ответ — в правом нижнем углу. В Excel это та же формула `=МАКС(сверху; слева) + клетка`.')

# ── ML и данные ─────────────────────────────────────────────────────

def score_input(n):
    ys = [R.randint(0, 1) for _ in range(n)]
    if len(set(ys)) == 1: ys[0] = 1 - ys[0]
    return lines(n, *[f'{y} {round(R.random() * 0.6 + 0.4 * y, 3)}' for y in ys])

task('roc-auc', 'ROC-AUC без библиотек', 3, 'val', r'''
Даны настоящие классы (0 или 1) и оценки модели. Посчитайте ROC-AUC: долю пар «объект класса 1, объект класса 0», в которых у объекта класса 1 оценка **больше**; пары с равными оценками считаются за половину.

**Ввод.** $n$ ($2 \le n \le 2 \cdot 10^5$), далее $n$ строк: класс и оценка. Есть хотя бы по одному объекту каждого класса.

**Вывод.** AUC с точностью не хуже $10^{-6}$.
''', r'''
import sys
d = sys.stdin.read().split()
n = int(d[0])
items = sorted((float(d[2 + 2 * i]), int(d[1 + 2 * i])) for i in range(n))
pos = sum(y for _, y in items); neg = n - pos
good = 0.0
neg_below = 0
i = 0
while i < n:
    j = i
    while j < n and items[j][0] == items[i][0]: j += 1
    p = sum(y for _, y in items[i:j]); q = (j - i) - p
    good += p * neg_below + p * q / 2       # равные оценки — половина
    neg_below += q
    i = j
print(f'{good / (pos * neg):.6f}')
''', [lines(4, '1 0.9', '0 0.1', '1 0.4', '0 0.5'), lines(2, '1 0.5', '0 0.5'), lines(3, '0 0.2', '1 0.2', '1 0.9'), score_input(50), score_input(5000), score_input(2000)], tol=1e-6,
     why='Определение через пары даёт $O(n^2)$. Быстрее отсортировать по оценке и идти снизу вверх, считая, сколько объектов класса 0 уже ниже: каждый объект класса 1 «выигрывает» у всех них. Группы равных оценок обрабатываем целиком и даём им половину. Итого $O(n \\log n)$ — так AUC и считается в sklearn (через ранги).')

def vec_input(n, d, q):
    out = [f'{n} {d}']
    out += [' '.join(str(R.randint(-5, 5)) or '1' for _ in range(d)) for _ in range(n)]
    out.append(str(q))
    out += [' '.join(str(R.randint(-5, 5)) for _ in range(d)) for _ in range(q)]
    return lines(*out)

task('cosine-nn', 'Ближайший текст по косинусу', 2, 'nlp', r'''
В базе $n$ эмбеддингов размерности $d$. Для каждого из $q$ запросов выведите номер (с 1) самого похожего по **косинусному сходству** вектора базы. При равенстве — меньший номер. Нулевые векторы имеют сходство 0 со всеми.

**Ввод.** $n$ и $d$, $n$ строк базы, затем $q$ и $q$ строк запросов. $n, q \le 300$, $d \le 50$.
''', r'''
import math
n, d = map(int, input().split())
base = [list(map(int, input().split())) for _ in range(n)]
q = int(input())
norm = lambda v: math.sqrt(sum(x * x for x in v))
bn = [norm(v) for v in base]
for _ in range(q):
    v = list(map(int, input().split())); vn = norm(v)
    best, bi = -2, 0
    for i, u in enumerate(base):
        s = sum(x * y for x, y in zip(u, v)) / (bn[i] * vn) if bn[i] and vn else 0
        if s > best + 1e-12: best, bi = s, i + 1
    print(bi)
''', [lines('3 2', '1 0', '0 1', '1 1', 2, '2 2', '-1 0'), lines('2 3', '1 2 3', '2 4 6', 1, '1 2 3'), vec_input(20, 5, 10), vec_input(100, 20, 100)],
     why='$\\cos(u, v) = \\frac{u \\cdot v}{\\|u\\| \\|v\\|}$ — сходство направлений, длина вектора не важна (у `1 2 3` и `2 4 6` косинус 1). Нормы базы считаем один раз заранее. Сравнение с допуском `1e-12` нужно, чтобы при равенстве остался меньший номер, несмотря на погрешность float. Так работает поиск по эмбеддингам в RAG-системах.')

def tfidf_input(n):
    words = ['ml', 'data', 'model', 'tree', 'loss', 'grad', 'cat', 'dog']
    docs = [' '.join(R.choice(words) for _ in range(R.randint(1, 8))) for _ in range(n)]
    return lines(n, *docs, R.choice(words))

task('tf-idf', 'TF-IDF слова', 2, 'nlp', r'''
Дано $n$ документов (слова через пробел) и слово $w$. Для каждого документа выведите TF-IDF слова $w$ с 6 знаками после точки:

- $\text{tf}$ = (сколько раз $w$ в документе) / (число слов в документе);
- $\text{idf} = \ln \dfrac{n}{\text{df}}$, где df — число документов, содержащих $w$ (если df = 0, выведите нули).

**Ввод.** $n$, затем $n$ строк-документов, затем слово $w$.
''', r'''
import math
n = int(input())
docs = [input().split() for _ in range(n)]
w = input().strip()
df = sum(1 for doc in docs if w in doc)
for doc in docs:
    if df == 0 or not doc: print('0.000000'); continue
    print(f'{doc.count(w) / len(doc) * math.log(n / df):.6f}')
''', [lines(3, 'cat dog cat', 'dog', 'bird', 'cat'), lines(2, 'a b', 'a', 'a'), lines(2, 'x', 'y', 'z'), tfidf_input(10), tfidf_input(500)], tol=1e-6,
     why='TF показывает, насколько слово важно внутри документа, IDF — насколько оно редкое по коллекции. Слово, которое есть во всех документах, получает $\\ln 1 = 0$ — оно ничего не различает. В sklearn формула сглаженная ($\\ln\\frac{1+n}{1+df} + 1$) и ещё нормирует векторы, поэтому числа отличаются — на олимпиаде всегда читай, какая формула дана.')

def lin_input(n):
    a, b = R.randint(-5, 5), R.randint(-20, 20)
    xs = [R.randint(-50, 50) for _ in range(n)]
    if len(set(xs)) == 1: xs[0] += 1
    return lines(n, *[f'{x} {a * x + b + R.randint(-3, 3)}' for x in xs])

task('ols-1d', 'Линейная регрессия по формуле', 2, 'lin', r'''
По $n$ точкам $(x_i, y_i)$ найдите коэффициенты прямой $y = kx + b$, минимизирующей сумму квадратов ошибок. Выведите $k$ и $b$ через пробел с 6 знаками после точки. Гарантируется, что не все $x_i$ равны.

**Ввод.** $n$ ($2 \le n \le 10^5$), затем $n$ пар чисел.
''', r'''
import sys
d = list(map(float, sys.stdin.read().split()))
n = int(d[0]); xs = d[1::2][:n]; ys = d[2::2][:n]
mx = sum(xs) / n; my = sum(ys) / n
k = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
b = my - k * mx
print(f'{k:.6f} {b:.6f}')
''', [lines(3, '0 1', '1 3', '2 5'), lines(2, '1 1', '3 1'), lines(4, '0 0', '1 1', '2 0', '3 1'), lin_input(20), lin_input(1000), lin_input(2000)], tol=1e-5,
     why='Производные суммы квадратов по $k$ и $b$ приравниваем к нулю и получаем $k = \\frac{\\sum (x_i - \\bar x)(y_i - \\bar y)}{\\sum (x_i - \\bar x)^2} = \\frac{\\operatorname{cov}(x, y)}{\\operatorname{var}(x)}$, $b = \\bar y - k \\bar x$. Прямая МНК всегда проходит через точку средних $(\\bar x, \\bar y)$. Центрирование перед суммированием даёт меньше погрешности, чем формула через $\\sum x^2$.')

def softmax_input(n):
    return lines(n, ' '.join(str(round(R.uniform(-10, 10), 2)) for _ in range(n)))

task('softmax', 'Устойчивый softmax', 1, 'dl', r'''
Даны логиты $z_1, \dots, z_n$. Выведите вероятности $\text{softmax}(z)_i = \dfrac{e^{z_i}}{\sum_j e^{z_j}}$ через пробел с 6 знаками. Логиты бывают до $\pm 1000$ — наивная формула переполнится.

**Ввод.** $n$, затем $n$ чисел в одной строке.
''', r'''
import math
n = int(input())
z = list(map(float, input().split()))
m = max(z)
e = [math.exp(v - m) for v in z]
s = sum(e)
print(' '.join(f'{v / s:.6f}' for v in e))
''', [lines(3, '1 2 3'), lines(2, '1000 1000'), lines(3, '-1000 0 1000'), softmax_input(10), softmax_input(200)], tol=1e-6,
     why='Softmax не меняется, если из всех логитов вычесть одно и то же число: $e^{z_i - m} / \\sum e^{z_j - m}$. Вычитаем максимум — тогда самый большой показатель равен 0, а `exp(1000)` больше не переполняет float. Так сделано во всех библиотеках (`torch.softmax`, `scipy.special.softmax`).')

def lev_input():
    a = ''.join(R.choice('acgt') for _ in range(R.randint(1, 60)))
    b = ''.join(R.choice('acgt') for _ in range(R.randint(1, 60)))
    return lines(a, b)

task('levenshtein', 'Расстояние Левенштейна', 2, 'algo', r'''
Сколько минимум операций (вставить символ, удалить символ, заменить символ) нужно, чтобы превратить первую строку во вторую? Так модели проверки орфографии ищут похожие слова.

**Ввод.** Две строки длиной до 1000.
''', r'''
a = input().strip(); b = input().strip()
prev = list(range(len(b) + 1))
for i, ca in enumerate(a, 1):
    cur = [i] + [0] * len(b)
    for j, cb in enumerate(b, 1):
        cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb))
    prev = cur
print(prev[-1])
''', [lines('kitten', 'sitting'), lines('abc', 'abc'), lines('a', 'bcd'), lev_input(), lev_input(), lines(''.join(R.choice('ab') for _ in range(1000)), ''.join(R.choice('ab') for _ in range(1000)))],
     why='$D[i][j]$ — расстояние между первыми $i$ символами $a$ и первыми $j$ символами $b$. Последний шаг — удаление ($D[i-1][j] + 1$), вставка ($D[i][j-1] + 1$) или замена/совпадение ($D[i-1][j-1] + [a_i \\ne b_j]$). Храним только две строки таблицы: память $O(|b|)$, время $O(|a| \\cdot |b|)$.')

def bfs_input(n, m, p):
    return grid_input(n, m, p)

task('maze-bfs', 'Кратчайший путь в лабиринте', 2, 'algo', r'''
Лабиринт $n \times m$: `.` — свободно, `#` — стена. Из левого верхнего угла нужно дойти до правого нижнего, ходя в 4 стороны. Выведите минимальное число шагов или `-1`, если пути нет. Углы всегда свободны.

**Ввод.** $n$ и $m$ ($1 \le n, m \le 1000$), затем $n$ строк.
''', r'''
import sys
from collections import deque
d = sys.stdin.read().split()
n, m = int(d[0]), int(d[1]); g = d[2:2 + n]
dist = [[-1] * m for _ in range(n)]
dist[0][0] = 0
q = deque([(0, 0)])
while q:
    i, j = q.popleft()
    for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        a, b = i + di, j + dj
        if 0 <= a < n and 0 <= b < m and g[a][b] == '.' and dist[a][b] < 0:
            dist[a][b] = dist[i][j] + 1
            q.append((a, b))
print(dist[n - 1][m - 1])
''', [lines('3 3', '..#', '#..', '#..'), lines('2 2', '.#', '#.'), lines('1 1', '.'), bfs_input(10, 10, 0.25), bfs_input(100, 100, 0.3), bfs_input(150, 150, 0.2)],
     why='Поиск в ширину обходит клетки слоями по расстоянию, поэтому первый раз, когда мы дошли до клетки, — кратчайший. `deque.popleft` работает за $O(1)$, а `list.pop(0)` — за $O(n)$ и на миллионе клеток не успеет. Помечаем клетку при добавлении в очередь, а не при извлечении, иначе одна клетка попадёт в очередь много раз.')

def ma_input(n, w):
    return lines(f'{n} {w}', ' '.join(str(R.randint(0, 100)) for _ in range(n)))

task('moving-avg', 'Скользящее среднее для временного ряда', 1, 'algo', r'''
Для временного ряда длины $n$ и окна $w$ выведите скользящие средние всех окон из $w$ подряд идущих значений (их $n - w + 1$) через пробел с 3 знаками.

**Ввод.** $n$ и $w$ ($1 \le w \le n \le 10^6$), затем $n$ чисел в одной строке.
''', r'''
import sys
d = sys.stdin.read().split()
n, w = int(d[0]), int(d[1]); a = list(map(int, d[2:2 + n]))
s = sum(a[:w]); res = [s / w]
for i in range(w, n):
    s += a[i] - a[i - w]
    res.append(s / w)
print(' '.join(f'{x:.3f}' for x in res))
''', [lines('5 2', '1 2 3 4 5'), lines('3 3', '3 3 3'), lines('4 1', '4 0 4 0'), ma_input(30, 7), ma_input(10000, 100), ma_input(1500, 300)], tol=1e-3,
     why='Пересчитывать сумму каждого окна — $O(nw)$. При сдвиге окна на одну позицию в сумму входит новый элемент и выходит старый, поэтому сумма обновляется за $O(1)$, всё решение — за $O(n)$. В pandas это `s.rolling(w).mean()`. Скользящие средние — базовые признаки в задачах на временные ряды.')

def vote_input(n, k):
    return lines(f'{n} {k}', *[' '.join(str(R.randint(0, 3)) for _ in range(k)) for _ in range(n)])

task('majority-vote', 'Ансамбль голосованием', 1, 'trees', r'''
$k$ моделей предсказали классы (целые числа) для $n$ объектов. Для каждого объекта выведите класс, за который проголосовало больше всего моделей; при равенстве — **меньший** класс.

**Ввод.** $n$ и $k$, затем $n$ строк по $k$ чисел.
''', r'''
from collections import Counter
n, k = map(int, input().split())
out = []
for _ in range(n):
    c = Counter(map(int, input().split()))
    top = max(c.values())
    out.append(min(x for x, v in c.items() if v == top))
print('\n'.join(map(str, out)))
''', [lines('3 3', '1 1 2', '0 1 2', '2 2 2'), lines('1 2', '5 3'), vote_input(20, 5), vote_input(2000, 7)],
     why='`Counter` считает голоса. Правило «при равенстве меньший класс» нужно реализовать явно: `Counter.most_common` при равенстве возвращает элементы в порядке первого появления, а не по возрастанию — частая ловушка. Голосование нескольких разных моделей почти всегда точнее каждой из них, если их ошибки не совпадают.')

def strat_input(n):
    return lines(n, ' '.join(str(R.choice([0, 0, 0, 1, 2])) for _ in range(n)))

task('stratified-split', 'Стратифицированное разбиение', 2, 'val', r'''
Нужно разбить объекты на $K$ фолдов так, чтобы доли классов в фолдах были как можно ближе. Правило: объекты каждого класса берутся **в порядке появления** и раздаются по кругу фолдам $0, 1, \dots, K-1, 0, 1, \dots$, причём для каждого следующего класса раздача продолжается с того фолда, на котором остановился предыдущий класс. Классы обрабатываются по возрастанию.

Выведите номер фолда для каждого объекта в исходном порядке.

**Ввод.** $n$ и $K$ в первой строке, во второй — $n$ меток классов.
''', r'''
n, K = map(int, input().split())
y = list(map(int, input().split()))
fold = [0] * n
cur = 0
for c in sorted(set(y)):
    for i in range(n):
        if y[i] == c:
            fold[i] = cur
            cur = (cur + 1) % K
print(' '.join(map(str, fold)))
''', [lines('6 2', '0 1 0 1 0 1'), lines('5 5', '3 3 3 3 3'), lines('7 3', '1 0 0 2 1 0 2')] + [s.replace('\n', ' 3\n', 1) for s in [strat_input(30), strat_input(1000)]],
     why='Раздача по кругу внутри каждого класса гарантирует, что в каждом фолде объектов класса почти поровну (разница не больше 1). Так работает идея `StratifiedKFold`: без стратификации редкий класс может целиком попасть в один фолд, и оценка качества станет случайной. Продолжение раздачи с места остановки выравнивает и размеры фолдов.')
