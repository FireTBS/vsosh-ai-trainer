# pandas и CSV: обработка данных

Почти в каждом комплекте ВсОШ по ИИ есть задача «дан файл, посчитайте». Муниципальный этап Москвы 2025/26 — задача «Group By», район СПб — «Анализ оценок» с двумя CSV. Обычно ответ — одно-два числа, а файл можно обработать как угодно. Главное — **точно** выполнить все шаги условия в правильном порядке.

## Чтение

```python
import pandas as pd
df = pd.read_csv('grades.csv', sep=';')   # разделитель смотри в файле!
df.head(); df.info(); df.describe()
```

Файл может быть в XLSX/ODS: `pd.read_excel('file.xlsx')`. Если в CSV десятичная запятая: `pd.read_csv(..., decimal=',')`.

## Выбор строк и столбцов

```python
df['score']                     # столбец (Series)
df[['id', 'score']]             # несколько столбцов
df[df['score'] > 50]            # фильтр
df[(df.a > 0) & (df.b == 'x')]  # несколько условий: & | и скобки обязательны
df.loc[3, 'score']              # по метке
df.iloc[0, 2]                   # по позиции
```

## Очистка

```python
df['score'] = df['score'].fillna(0).clip(0, 100)  # пропуски → 0, обрезка в [0, 100]
df = df[df['cheat_flag'] != True]
df = df[df['attempt_no'] == 1]
df = df.drop_duplicates()
```

Внимание: `cheat_flag` может прочитаться как строка `'True'`, а не булево. Проверь `df['cheat_flag'].unique()` прежде чем фильтровать.

## Группировка

```python
avg = df.groupby('student_id')['score'].mean()        # средний балл ученика
stats = df.groupby(['cls', 'gender'])['avg'].agg(['mean', 'count'])
df.groupby('cls').filter(lambda g: len(g) >= 3)       # группы, где ≥ 3 строк
```

Соединение таблиц: `pd.merge(grades, students, on='student_id', how='inner')`.

## Без pandas

Если pandas недоступен, всё делается модулем `csv` и словарями — так и выглядит авторский разбор задачи «Анализ оценок»:

```python
import csv
from collections import defaultdict
grades = defaultdict(list)
with open('grades.csv', encoding='utf-8') as f:
    r = csv.reader(f, delimiter=';'); next(r)  # пропустить заголовок
    for gid, sid, subj, g in r:
        grades[int(sid)].append(int(g))
```

## Порядок шагов важен

«Сначала очистите, потом удалите, потом оставьте первые попытки, потом усредните» — если поменять порядок (например, усреднить до удаления), ответ изменится. Перед отправкой перечитай условие и сверь каждый шаг с кодом.

## Источники

- [pandas: 10 минут до pandas](https://pandas.pydata.org/docs/user_guide/10min.html)
- [Kaggle Learn: Pandas](https://www.kaggle.com/learn/pandas)
- [Модуль csv](https://docs.python.org/3/library/csv.html)
