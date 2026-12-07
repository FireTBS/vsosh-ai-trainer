"""Независимая проверка второй волны ML-генераторов: ответ пересчитывается по тексту условия.
Запуск: node scripts/dump-gen.mjs 120 | python3 scripts/check_ml2_gen.py
"""
import json, math, re, sys

qs = [q for q in json.load(sys.stdin) if q['id'].startswith('gen-ml-')]
f = lambda s: float(s.replace(',', '.'))
nums = lambda s: [f(x) for x in re.findall(r'-?\d+(?:,\d+)?', s)]
H = lambda ps: -sum(p * math.log2(p) for p in ps if p > 0)

def calc(k, t):
    if k == 'ml-entropy':
        a, b = nums(t)[:2]; return H([a / (a + b), b / (a + b)])
    if k == 'ml-infogain':
        a, b, a1, b1 = nums(t)[:4]; n = a + b; a2, b2 = a - a1, b - b1; nl, nr = a1 + b1, a2 + b2
        return H([a / n, b / n]) - nl / n * H([a1 / nl, b1 / nl]) - nr / n * H([a2 / nr, b2 / nr])
    if k == 'ml-kmeans':
        xs = [int(x) for x in re.search(r'Точки: ([\d, ]+)\.', t).group(1).split(', ')]
        c1, c2 = [int(x) for x in re.findall(r'c_\d = (\d+)', t)]
        g = {1: [x for x in xs if abs(x - c1) < abs(x - c2)], 2: [x for x in xs if abs(x - c2) < abs(x - c1)]}
        w = int(re.search(r'равен \$c_(\d)', t).group(1)); return sum(g[w]) / len(g[w])
    if k == 'ml-logloss':
        ps = [f(x) for x in re.search(r'класса 1: (.*?)\. Ист', t).group(1).split('; ')]
        ys = [int(x) for x in re.search(r'метки: (.*?)\. Най', t).group(1).split('; ')]
        return -sum(math.log(p if y else 1 - p) for p, y in zip(ps, ys)) / len(ps)
    if k == 'ml-softmax':
        z = [int(x) for x in re.search(r'z = \((.*?)\)', t).group(1).split('; ')]; kk = int(re.search(r'класса (\d)', t).group(1)) - 1
        return math.exp(z[kk]) / sum(math.exp(x) for x in z)
    if k == 'ml-ridge-step':
        lam = f(re.search(r'lambda = ([-\d,]+)', t).group(1)); w = f(re.search(r'w = ([-\d,]+)\$', t).group(1))
        g = f(re.search(r'равен ([-\d,]+),', t).group(1)); lr = f(re.search(r'шаг обучения ([\d,]+)\.', t).group(1))
        return w - lr * (g + 2 * lam * w)
    if k == 'ml-pca':
        ev = [int(x) for x in re.search(r'матрицы данных: ([\d, ]+)\.', t).group(1).split(', ')]; thr = int(re.search(r'(\d+)%', t).group(1))
        for kk in range(1, len(ev) + 1):
            if sum(ev[:kk]) / sum(ev) >= thr / 100 - 1e-12: return kk
    if k == 'ml-tfidf':
        N, df, L, c = [int(x) for x in nums(t)[:4]]; return c / L * math.log2(N / df)
    if k == 'ml-attn':
        vs = [[int(x) for x in v.split(', ')] for v in re.findall(r'= \(([-\d, ]+)\)', t)]
        q, k1, k2 = vs; s1 = sum(a * b for a, b in zip(q, k1)) / 2; s2 = sum(a * b for a, b in zip(q, k2)) / 2
        return math.exp(s1) / (math.exp(s1) + math.exp(s2))
    if k == 'ml-early':
        vals = [f(x) for x in re.search(r'эпохам: (.*?)\. Исп', t).group(1).split('; ')]; p = int(re.search(r'patience\) (\d)', t).group(1))
        best, since = math.inf, 0
        for i, v in enumerate(vals, 1):
            if v < best: best, since = v, 0
            else:
                since += 1
                if since == p: return i
        return len(vals)
    if k == 'ml-lr-decay':
        lr, step, g, _, ep = nums(t)[:5]; return lr * g ** (int(ep) // int(step))
    if k == 'ml-bootstrap':
        n = nums(t)[0]; return (1 - 1 / n) ** n
    raise KeyError(k)

bad = 0
for q in qs:
    k = q['id'].rsplit('-', 1)[0][4:]
    try:
        v = calc(k, q['q'].replace('{,}', ',')); a = f(q['ans'][0]); tol = max(q.get('tol') or 0, 1e-9)
        if abs(v - a) > tol: bad += 1; print('✗', q['id'], v, q['ans'])
    except Exception as e:
        bad += 1; print('исключение', q['id'], repr(e))
print(f'ML-генераторы (вторая волна): {len(qs)}, ошибок {bad}')
sys.exit(1 if bad else 0)
