# Генераторы датасетов мини-Kaggle (Академия → Арена). Каждый блок пишет train.csv, test.csv
# и кладёт настоящие ответы теста в _Y. Тот же код выполняется в приложении в Pyodide.
# Запуск: python3 scripts/arena_gen.py  — печатает пороги медалей по эталонным решениям и пишет src/data/academy/arenaGen.json

GENS = {}

GENS['churn'] = r'''
import numpy as np, pandas as pd
rs = np.random.RandomState(20261209)
n = 5000
age = rs.randint(16, 75, n)
tenure = rs.exponential(24, n).round().astype(int)
tariff = rs.choice(['Старт', 'Плюс', 'Макс'], n, p=[0.5, 0.35, 0.15])
monthly = (np.select([tariff == 'Старт', tariff == 'Плюс'], [300, 600], 1100) + rs.normal(0, 80, n)).round()
calls = rs.poisson(1.5, n)
city = rs.choice(['СПб', 'Москва', 'Казань', 'Пермь', 'Омск'], n)
app = rs.binomial(1, 0.6, n)
z = (-1.2 + 0.55 * np.maximum(calls - 2, 0) - 0.035 * tenure + 0.0012 * (monthly - 500)
     + 1.1 * ((age < 25) & (tariff == 'Макс')) - 0.8 * app + 0.4 * (city == 'Омск'))
y = rs.binomial(1, 1 / (1 + np.exp(-z)))
monthly = monthly.astype(float)
monthly[rs.rand(n) < 0.05] = np.nan
df = pd.DataFrame({'id': np.arange(n), 'age': age, 'tenure_months': tenure, 'tariff': tariff, 'monthly_rub': monthly,
                   'support_calls': calls, 'city': city, 'uses_app': app, 'churn': y})
df.iloc[:3000].to_csv('train.csv', index=False)
df.iloc[3000:].drop(columns='churn').to_csv('test.csv', index=False)
_Y = y[3000:]
'''

GENS['flats'] = r'''
import numpy as np, pandas as pd
rs = np.random.RandomState(20261210)
n = 5000
district = rs.choice(['Центральный', 'Петроградский', 'Приморский', 'Московский', 'Невский', 'Колпинский'], n, p=[0.12, 0.1, 0.22, 0.2, 0.22, 0.14])
base = pd.Series(district).map({'Центральный': 280, 'Петроградский': 300, 'Приморский': 210, 'Московский': 220, 'Невский': 175, 'Колпинский': 130}).values
rooms = rs.choice([1, 2, 3, 4], n, p=[0.35, 0.35, 0.22, 0.08])
area = (18 + 17 * rooms + rs.gamma(3, 4, n)).round(1)
total_floors = rs.choice([5, 9, 12, 16, 25], n)
floor = np.array([rs.randint(1, t + 1) for t in total_floors])
year = rs.randint(1900, 2025, n)
metro_min = rs.randint(2, 45, n)
k = (1 - 0.006 * metro_min) * (1 - 0.06 * ((floor == 1) | (floor == total_floors))) * (1 + 0.0025 * np.clip(year - 1970, -40, 50))
price = base * area * k / 1000 * np.exp(rs.normal(0, 0.08, n))
df = pd.DataFrame({'id': np.arange(n), 'district': district, 'rooms': rooms, 'area_m2': area, 'floor': floor,
                   'floors_total': total_floors, 'year_built': year, 'metro_minutes': metro_min, 'price_mln': price.round(3)})
df.iloc[:3500].to_csv('train.csv', index=False)
df.iloc[3500:].drop(columns='price_mln').to_csv('test.csv', index=False)
_Y = price[3500:].round(3)
'''

GENS['reviews'] = r'''
import numpy as np, pandas as pd
rs = np.random.RandomState(20261211)
pos = ['отличный', 'удобный', 'быстрый', 'понятный', 'классный', 'надёжный', 'полезный', 'красивый']
neg = ['ужасный', 'медленный', 'глючный', 'неудобный', 'дорогой', 'скучный', 'сломанный', 'кривой']
neu = ['телефон', 'приложение', 'курс', 'интерфейс', 'сервис', 'учебник', 'бот', 'сайт', 'очень', 'просто', 'вообще', 'кстати', 'сегодня']
n = 4000
texts, ys = [], []
for _ in range(n):
    label = rs.binomial(1, 0.35)
    words = list(rs.choice(neu, rs.randint(3, 8)))
    for _ in range(rs.randint(1, 3)):
        flip = rs.rand() < 0.2                 # «не отличный» — отрицание меняет смысл
        good = (label == 1) != flip
        w = rs.choice(pos if good else neg)
        words.insert(rs.randint(0, len(words) + 1), ('не ' + w) if flip else w)
    if rs.rand() < 0.1:                         # шум разметки
        label = 1 - label
    texts.append(' '.join(words)); ys.append(label)
y = np.array(ys)
df = pd.DataFrame({'id': np.arange(n), 'text': texts, 'positive': y})
df.iloc[:2500].to_csv('train.csv', index=False)
df.iloc[2500:].drop(columns='positive').to_csv('test.csv', index=False)
_Y = y[2500:]
'''

GENS['activity'] = r'''
import numpy as np, pandas as pd
rs = np.random.RandomState(20261212)
names = ['сидит', 'идёт', 'бежит', 'едет']
centers = np.array([[0.05, 0.02, 0.98, 0.03], [0.30, 0.25, 1.05, 0.30], [0.90, 0.70, 1.20, 0.85], [0.15, 0.40, 1.00, 0.10]])
n = 4000
cls = rs.choice(4, n, p=[0.35, 0.3, 0.15, 0.2])
X = centers[cls] + rs.normal(0, 0.12, (n, 4)) * (1 + 0.5 * cls[:, None] / 3)
speed = np.select([cls == 0, cls == 1, cls == 2], [0, 5, 11], 35) + rs.normal(0, 4, n)
speed[rs.rand(n) < 0.3] = np.nan            # GPS часто пропадает
df = pd.DataFrame({'id': np.arange(n), 'acc_std_x': X[:, 0].round(4), 'acc_std_y': X[:, 1].round(4), 'acc_mean_z': X[:, 2].round(4),
                   'gyro_std': X[:, 3].round(4), 'gps_kmh': speed.round(1), 'activity': np.array(names)[cls]})
df.iloc[:2500].to_csv('train.csv', index=False)
df.iloc[2500:].drop(columns='activity').to_csv('test.csv', index=False)
_Y = np.array(names)[cls][2500:]
'''

if __name__ == '__main__':
    import json, os, tempfile, pathlib
    import numpy as np, pandas as pd
    from sklearn.metrics import roc_auc_score, mean_squared_error, f1_score, accuracy_score
    from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
    from sklearn.linear_model import LogisticRegression
    from sklearn.feature_extraction.text import CountVectorizer
    d = tempfile.mkdtemp(); os.chdir(d)
    for k, code in GENS.items():
        g = {}; exec(code, g)
        tr, te = pd.read_csv('train.csv'), pd.read_csv('test.csv'); Y = g['_Y']
        if k == 'churn':
            Xtr = pd.get_dummies(tr.drop(columns=['id', 'churn'])); Xte = pd.get_dummies(te.drop(columns='id')).reindex(columns=Xtr.columns, fill_value=0)
            m = HistGradientBoostingClassifier(max_iter=200, learning_rate=0.05).fit(Xtr, tr.churn)
            print(k, 'const', 0.5, 'hgb', roc_auc_score(Y, m.predict_proba(Xte)[:, 1]))
        if k == 'flats':
            Xtr = pd.get_dummies(tr.drop(columns=['id', 'price_mln'])); Xte = pd.get_dummies(te.drop(columns='id')).reindex(columns=Xtr.columns, fill_value=0)
            m = HistGradientBoostingRegressor(max_iter=300).fit(Xtr, tr.price_mln)
            rm = lambda p: mean_squared_error(Y, p) ** 0.5
            print(k, 'const', rm(np.full(len(Y), tr.price_mln.mean())), 'hgb', rm(m.predict(Xte)))
        if k == 'reviews':
            v = CountVectorizer(ngram_range=(1, 2)); A = v.fit_transform(tr.text)
            m = LogisticRegression(max_iter=1000).fit(A, tr.positive)
            v1 = CountVectorizer(); B = v1.fit_transform(tr.text); m1 = LogisticRegression(max_iter=1000).fit(B, tr.positive)
            print(k, 'const1', f1_score(Y, np.ones(len(Y))), 'bow', f1_score(Y, m1.predict(v1.transform(te.text))), 'bigram', f1_score(Y, m.predict(v.transform(te.text))))
        if k == 'activity':
            m = HistGradientBoostingClassifier().fit(tr.drop(columns=['id', 'activity']), tr.activity)
            print(k, 'const', accuracy_score(Y, np.full(len(Y), tr.activity.mode()[0])), 'hgb', accuracy_score(Y, m.predict(te.drop(columns='id'))))
    out = pathlib.Path(__file__).resolve().parent.parent / 'src/data/academy/arenaGen.ts'
    out.write_text('// Сгенерировано из scripts/arena_gen.py — не править руками.\nexport const ARENA_GEN: Record<string, string> = ' + json.dumps(GENS, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('→', out)
