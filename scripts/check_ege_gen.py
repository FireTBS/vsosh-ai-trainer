"""Независимая проверка тренажёров ЕГЭ: ответ пересчитывается по тексту условия другим кодом.
Запуск: node scripts/dump-gen.mjs 120 | python3 scripts/check_ege_gen.py
"""
import json, math, re, sys
from fractions import Fraction
from itertools import product

qs = [q for q in json.load(sys.stdin) if q['topic'].startswith('ege')]
nums = lambda s: [int(x) for x in re.findall(r'-?\d+', s.replace(' ', '').replace(' 000', '000'))]
def dec(s): return float(s.replace(',', '.'))

def check(q):
    k = q['id'].rsplit('-', 1)[0][4:]
    t = q['q']
    a = q['ans']
    if k == 'em-tickets':
        n, m = nums(t)[:2]; return Fraction(n - m, n) == Fraction(a[0])
    if k == 'em-dice':
        s = nums(t)[0]; c = sum(1 for x in range(1, 7) for y in range(1, 7) if x + y == s)
        return abs(round(c / 36, 2) - float(a[0])) < 1e-9
    if k == 'em-log':
        b, y, _, x = nums(t)[:4]; return round(math.log(y / x, b), 9) == float(a[0])
    if k == 'em-powers':
        b, m, _, n, _, kk = nums(t)[:6]; return b ** (m + n - kk) == int(a[0])
    if k == 'em-progr':
        _, a1, d, n = nums(t)[:4]; return n * (2 * a1 + (n - 1) * d) // 2 == int(a[0])
    if k == 'em-logeq':
        m = re.search(r'log_\{(\d+)\}\(x ([+-]) (\d+)\) = (\d+)', t); b, sg, c, kk = m.groups()
        return int(b) ** int(kk) - (int(c) if sg == '+' else -int(c)) == int(a[0])
    if k == 'em-sqrteq':
        m = re.search(r'sqrt\{(\d*)x ([+-]) (\d+)\} = (\d+)', t); aa, sg, b, c = m.groups()
        aa = int(aa or 1); b = int(b) if sg == '+' else -int(b); x = Fraction(int(c) ** 2 - b, aa)
        return x == int(a[0]) and aa * x + b >= 0
    if k == 'em-extremum':
        m = re.search(r'x\^3 - (\d+)x', t); p = math.isqrt(int(m.group(1)) // 3)
        return (-p if 'максимума' in t else p) == int(a[0])
    if k == 'em-deriv':
        m = re.search(r'= (-?\d+)x\^2 ([+-]) (\d+)x .*x_0 = (-?\d+)', t); aa, sg, b, x0 = m.groups()
        b = int(b) if sg == '+' else -int(b); return 2 * int(aa) * int(x0) + b == int(a[0])
    if k == 'em-vectors':
        x1, y1, x2, y2 = nums(t)[:4]; return x1 * x2 + y1 * y2 == int(a[0])
    if k == 'em-percent':
        p1, p2 = nums(t)[:2]; return abs(((1 + p1 / 100) * (1 - p2 / 100) - 1) * 100 - float(a[0])) < 1e-9
    if k == 'em-atleast':
        p1, p2 = [dec(x) for x in re.findall(r'\d+,\d+', t)][:2]; return abs(1 - p1 * p2 - float(a[0])) < 1e-9
    if k == 'em-factory':
        s1, d1, d2 = nums(t)[:3]; return abs((s1 * d1 + (100 - s1) * d2) / 1e4 - float(a[0])) < 1e-12
    if k == 'em-credit-diff':
        S, n, r = nums(t)[:3]
        debt, paid = S, 0
        for i in range(n):
            debt = debt * (100 + r) / 100; nxt = S * (n - i - 1) / n; paid += debt - nxt; debt = nxt
        return abs(paid - S - int(a[0])) < 1e-6
    if k == 'em-annuity2':
        S, r = nums(t)[:2]; kk = 1 + r / 100; X = int(a[0]); return abs((S * kk - X) * kk - X) < 1e-6
    if k == 'em-motion':
        t_, v, u = nums(t)[:3]; S = int(a[0]); return abs(S / (v - u) + S / (v + u) - t_) < 1e-9
    if k == 'em-applied':
        v = int(re.search(r'= (\d+)t', t).group(1)); h = int(re.search(r'не меньше (\d+)', t).group(1)); T = int(a[0]); return abs(math.sqrt(v * v - 20 * h) / 5 - T) < 1e-9
    if k == 'em-work':
        aa, b = nums(t)[:2]; return abs(aa * b / (aa + b) - float(a[0])) < 1e-9
    if k == 'em-inscribed':
        if 'Центральный' in t: return nums(t)[0] / 2 == int(a[0])
        return 90 - nums(t)[0] == int(a[0])
    if k == 'em-trig':
        k_ = int(re.search(r'\$(\d+)\\sin', t).group(1))
        m_ = re.search(r'cos\\alpha = (-?)\\frac\{(\d+)\}\{(\d+)\}', t); ca = Fraction(int(m_.group(2)), int(m_.group(3))) * (-1 if m_.group(1) else 1)
        iv = re.search(r'alpha \\in \((.*?)\)\$', t).group(1)
        lo = {'0': 0, '\\frac{\\pi}{2}': 1, '\\pi': 2, '\\frac{3\\pi}{2}': 3}[iv.split(';')[0].strip()]
        mid = (lo + 0.5) * math.pi / 2
        if (math.cos(mid) > 0) != (ca > 0): return False
        sa = math.copysign(math.sqrt(1 - float(ca) ** 2), math.sin(mid))
        return abs(k_ * sa - float(a[0])) < 1e-9
    if k == 'em-line':
        x1, y1, x2, y2 = [int(v) for v in re.findall(r'-?\d+', re.search(r'точки (.*?)\. ', t).group(1))]
        kk = Fraction(y2 - y1, x2 - x1); b = y1 - kk * x1
        if 'Найдите $k$' in t: v = kk
        elif 'Найдите $b$' in t: v = b
        else: v = kk * int(re.search(r'f\((-?\d+)\)\$\.$', t).group(1)) + b
        return v == int(a[0])
    if k == 'em-cylinder':
        R, h = nums(t)[:2]; return Fraction(R * R * h, 3 if 'конуса' in t else 1) == Fraction(a[0])
    if k == 'em-pair':
        n, m = nums(t)[:2]; from math import comb; return abs(comb(m, 2) / comb(n, 2) - float(a[0])) < 1e-12
    if k == 'ei-mask':
        parts = [int(x) for x in re.search(r'(\d+\.\d+\.\d+\.\d+)', t).group(1).split('.')]
        zeros = sum(8 - bin(x).count('1') for x in parts); return 2 ** zeros - 2 == int(a[0])
    if k == 'ei-fano':
        import heapq
        given = re.findall(r'— ([01]+)', t); kk = int(re.search(r'остальных (\d+)', t).group(1))
        # свободные узлы дерева: перебор префиксов до длины 4, не конфликтующих с данными кодами
        def ok(p): return all(not p.startswith(g) and not g.startswith(p) for g in given)
        free = [p for L in range(1, 5) for p in (format(i, f'0{L}b') for i in range(2 ** L))]
        free = [p for p in free if ok(p) and (len(p) == 1 or not ok(p[:-1]))]
        assert len(free) == 1, free
        h = [1] * kk; heapq.heapify(h); cost = 0
        while len(h) > 1:
            x = heapq.heappop(h) + heapq.heappop(h); cost += x; heapq.heappush(h, x)
        return kk * len(free[0]) + cost == int(a[0])
    if k == 'ei-game':
        add = int(re.search(r'добавить в кучу (\d+)', t).group(1)); mul = int(re.search(r'в (\d+) раза', t).group(1)); S = int(re.search(r'не менее (\d+) камн', t).group(1))
        from functools import lru_cache
        @lru_cache(None)
        def win(x, d):  # игрок на ходу выигрывает не более чем за d своих ходов
            if d == 0: return False
            ms = [x + add, x * mul]
            return any(y >= S for y in ms) or any(all(win(z, d - 1) for z in (y + add, y * mul)) and not any(z >= S for z in (y + add, y * mul)) for y in ms)
        def L1(x):
            ms = [x + add, x * mul]
            return not win(x, 1) and all(y < S and win(y, 1) for y in ms)
        return min(x for x in range(1, S) if L1(x)) == int(a[0])
    if k == 'ei-editor':
        A, B = re.search(r'нашлось\((1+)\) ИЛИ нашлось\((2+)\)', t).groups(); n = int(re.search(r'из (\d+) единиц', t).group(1))
        cur = [1] * n  # моделируем списком, а не строковыми replace
        def find(seq, d, L):
            for i in range(len(seq) - L + 1):
                if all(v == d for v in seq[i:i + L]): return i
            return -1
        while True:
            i = find(cur, 1, len(A))
            if i >= 0: cur[i:i + len(A)] = [2]; continue
            j = find(cur, 2, len(B))
            if j >= 0: cur[j:j + len(B)] = [1]; continue
            break
        return ''.join(map(str, cur)) == a[0]
    if k == 'ei-segments':
        p1, p2, q1, q2 = [int(x) for x in re.findall(r'\[(\d+); (\d+)\]', t)[0] + re.findall(r'\[(\d+); (\d+)\]', t)[1]]
        bad = [x / 2 for x in range(0, 400) if p1 <= x / 2 <= p2 and not (q1 <= x / 2 <= q2)]
        return abs((max(bad) - min(bad)) - int(a[0])) <= 1
    if k == 'ei-turtle':
        a_, b_ = int(re.search(r'Вперёд (\d+) Направо 90 Вперёд', t).group(1)), int(re.search(r'Направо 90 Вперёд (\d+) Направо 90\]', t).group(1))
        # фигура: x от 0 до b_, y от 0 до a_ (черепаха идёт вверх, потом направо)
        pts = [(x, y) for x in range(-1, b_ + 2) for y in range(-1, a_ + 2)]
        if 'строго внутри' in t: c_ = sum(1 for x, y in pts if 0 < x < b_ and 0 < y < a_)
        else: c_ = sum(1 for x, y in pts if 0 <= x <= b_ and 0 <= y <= a_)
        return c_ == int(a[0])
    if k == 'em-pyth':
        bc, ac = nums(t)[:2]; ab = math.hypot(bc, ac)
        f = {'cos': ac / ab, 'sin': bc / ab, 'tg': bc / ac}[re.search(r'(cos|sin|tg)\}? A', t).group(1)]
        return abs(f - float(a[0])) < 1e-9 and len(a[0]) < 8
    if k == 'ei-ones':
        aa, b, c = nums(t)[1], nums(t)[3], nums(t)[4]; return bin(4 ** aa + 2 ** b - c).count('1') == int(a[0])
    if k == 'ei-base':
        n, base = nums(t)[:2]; d = []
        while n: d.append(n % base); n //= base
        v = len(d) if 'Сколько цифр' in t else d.count(0) if 'нулей' in t else sum(d)
        return v == int(a[0])
    if k == 'ei-password':
        L, alph, users = nums(t)[:3]; bits = (alph - 1).bit_length(); return -(-L * bits // 8) * users == int(a[0])
    if k == 'ei-programs':
        a0, b0 = nums(t)[-2:]; mul = 3 if 'умножить на 3' in t else 2; steps = [1, 2] if 'прибавить 2' in t else [1]
        f = {a0: 1}
        for x in range(a0, b0):
            for y in [x + s for s in steps] + [x * mul]:
                if y <= b0: f[y] = f.get(y, 0) + f.get(x, 0)
        return f.get(b0, 0) == int(a[0])
    if k == 'ei-truth':
        m = re.search(r'\$\((.+)\) (∧|∨) \((.+)\)\$', t); A, op, B = m.groups()
        py = lambda e: e.replace('¬', ' not ').replace('∨', ' or ').replace('∧', ' and ').replace('≡', '==').replace('→', '<=')
        cnt = sum(1 for x, y, z, w in product([0, 1], repeat=4) if (eval(py(A)) and eval(py(B)) if op == '∧' else eval(py(A)) or eval(py(B))))
        return cnt == int(a[0])
    if k == 'ei-image':
        w, h, colors = nums(t)[:3]; return abs(w * h * math.log2(colors) / 8 / 1024 - float(a[0])) < 1e-9
    if k == 'ei-sound':
        hz, depth, sec = nums(t)[-3:] if 'моно' in t else nums(t)[-3:]
        ch = 1 if 'моно' in t else 2 if 'стерео' in t else 4
        return math.floor(hz * 1000 * depth * ch * sec / 8 / 2 ** 20 + 0.5) == int(a[0])
    if k == 'ei-words':
        L = nums(t)[0]; letters = re.search(r'из букв ([А-Я, ]+) \(', t).group(1).split(', '); kk = len(letters)
        words = list(product(letters, repeat=L)); T = letters[0]
        if 'ровно один' in t: v = sum(1 for w in words if w.count(T) == 1)
        elif 'хотя бы' in t: v = sum(1 for w in words if T in w)
        else: v = sum(1 for w in words if w[0] != T)
        return v == int(a[0])
    if k == 'ei-recur':
        c = nums(t)[0]; m = int(re.search(r'= (\d) \\cdot F', t).group(1)); n = int(re.search(r'Найдите \$F\((\d+)\)', t).group(1))
        sys.setrecursionlimit(10000)
        F = lambda n: c if n <= 1 else F(n - 1) + n if n % 2 == 0 else m * F(n - 2)
        return F(n) == int(a[0])
    if k == 'ei-automaton':
        X = nums(t)[-1]
        def R(n):
            s = bin(n)[2:]
            for _ in range(2): s += str(s.count('1') % 2)
            return int(s, 2)
        n = 1
        while R(n) <= X: n += 1
        return R(n) == int(a[0])
    if k == 'er-stress':
        return q['ans'] == 0
    return None

bad = unchecked = 0
for q in qs:
    try:
        ok = check(q)
    except Exception as e:
        ok = False; print('исключение', q['id'], e)
    if ok is None: unchecked += 1
    elif not ok:
        bad += 1; print('✗', q['id'], q['q'][:120], q['ans'])
print(f'тренажёры ЕГЭ: {len(qs)}, пересчитано {len(qs) - unchecked}, ошибок {bad}')
sys.exit(1 if bad else 0)
