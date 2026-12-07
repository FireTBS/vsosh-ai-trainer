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
