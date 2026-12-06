# ML-тур: шаблон решения за 15 минут

На региональном и заключительном этапе есть тур, где дают данные и просят предсказания для скрытого теста. Баллы зависят от метрики. Побеждает не тот, кто знает самую модную модель, а тот, кто быстро получает честный бейзлайн и дальше улучшает его, **проверяя каждое изменение на валидации**.

## План на тур

1. **5 минут — данные.** Размер, типы столбцов, пропуски, баланс классов, метрика из условия, формат ответа.
2. **10 минут — бейзлайн и сабмит.** Константа → логистическая регрессия → градиентный бустинг. Сразу отправь бустинг: теперь у тебя есть баллы.
3. **Остальное время — улучшения.** Признаки, подбор порога под метрику, гиперпараметры, ансамбль. Каждое — через кросс-валидацию.
4. **Последние 20 минут** — финальный сабмит лучшей по валидации модели. Не экспериментируй в конце.

## Шаблон (проверен на scikit-learn)

```python
import pandas as pd
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.compose import make_column_transformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.dummy import DummyClassifier

train = pd.read_csv('train.csv')
test = pd.read_csv('test.csv')
y = train['target']
X = train.drop(columns=['id', 'target'])
X_test = test.drop(columns=['id'])

num = X.select_dtypes('number').columns.tolist()
cat = X.select_dtypes(exclude='number').columns.tolist()
prep = make_column_transformer(
    (make_pipeline(SimpleImputer(strategy='median'), StandardScaler()), num),
    (make_pipeline(SimpleImputer(strategy='most_frequent'),
                   OneHotEncoder(handle_unknown='ignore')), cat),
)
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
models = {
    'константа': DummyClassifier(strategy='most_frequent'),
    'логрегрессия': make_pipeline(prep, LogisticRegression(max_iter=2000)),
    'бустинг': make_pipeline(prep, HistGradientBoostingClassifier(
        max_iter=300, learning_rate=0.05, random_state=42)),
}
for name, model in models.items():
    s = cross_val_score(model, X, y, cv=cv, scoring='f1')   # метрика из условия!
    print(f'{name:14s} {s.mean():.4f} ± {s.std():.4f}')

best = models['бустинг'].fit(X, y)
pd.DataFrame({'id': test['id'], 'target': best.predict(X_test)}) \
  .to_csv('submission.csv', index=False)
```

Почему так:

- **Pipeline** — предобработка учится внутри каждого фолда, утечки нет.
- **`handle_unknown='ignore'`** — в тесте может встретиться новая категория, без этого параметра код упадёт.
- **Константа** показывает нижнюю планку: F1 = 0 у «всегда большинство» сразу говорит, что accuracy здесь бесполезна.
- **± std** по фолдам — если улучшение меньше разброса, это, скорее всего, шум.

## Метрика решает

| Метрика в условии | Что предсказывать | Приём |
|---|---|---|
| accuracy | класс | порог 0,5 |
| F1 | класс | подобрать порог по out-of-fold вероятностям |
| ROC-AUC, log loss | **вероятность** (`predict_proba`) | порог не нужен; для log loss не выдавай 0 и 1 |
| MAE | число | модель с `loss='absolute_error'`, медиана в листьях |
| MSE, RMSE | число | обычная регрессия; при длинном хвосте — обучение на $\log(1 + y)$ |

Подбор порога под F1 по out-of-fold вероятностям:

```python
import numpy as np
from sklearn.model_selection import cross_val_predict
from sklearn.metrics import f1_score
p = cross_val_predict(models['бустинг'], X, y, cv=cv, method='predict_proba')[:, 1]
ts = np.linspace(0.05, 0.95, 91)
best_t = ts[np.argmax([f1_score(y, p >= t) for t in ts])]
```

## Что обычно даёт прирост

1. **Признаки из предметной области**: отношения, разности, агрегаты по группам (`groupby().transform('mean')`), признаки из дат.
2. **Правильная валидация**: если данные по времени — `TimeSeriesSplit`; если строки одного пользователя — `GroupKFold`. Неверная валидация обманет на скрытом тесте.
3. **Подбор нескольких гиперпараметров бустинга**: `learning_rate`, `max_iter`, `max_leaf_nodes`, `min_samples_leaf`, `l2_regularization`.
4. **Усреднение моделей**: среднее вероятностей бустинга и логистической регрессии часто лучше каждой по отдельности.

## Ошибки, которые стоят баллов

- Валидация на train (или подбор параметров по тесту).
- Перепутан порядок строк в сабмите или пропущен `id`.
- Классы вместо вероятностей при ROC-AUC.
- Признаки, которых нет в тесте (утечка из будущего).
- Последний сабмит хуже лучшего: на финал выбирай по валидации, а не по последнему запуску.

## Тренировка

«Путь Kaggle» в Академии, шаги Spaceship Titanic и Playground Series: возьми этот шаблон и доведи до сабмита за 15 минут, затем улучшай.

## Источники

- [scikit-learn: Pipeline и ColumnTransformer](https://scikit-learn.org/stable/modules/compose.html)
- [scikit-learn: HistGradientBoosting](https://scikit-learn.org/stable/modules/ensemble.html#histogram-based-gradient-boosting)
- [Kaggle Learn: Intermediate ML](https://www.kaggle.com/learn/intermediate-machine-learning)
