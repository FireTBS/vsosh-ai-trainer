// Шаблоны для песочницы (F6). Данные небольшие и встроены в код, чтобы всё работало без файлов.

export const TEMPLATES: { name: string; code: string }[] = [
  {
    name: 'Чтение CSV (pandas)',
    code: `import io
import pandas as pd

# Свой файл: кнопка «Загрузить файл», затем pd.read_csv("имя_файла.csv")
csv = """city,rooms,area,price
СПб,1,35,7.5
СПб,2,54,11.2
Москва,1,38,12.1
Москва,3,80,27.0
Казань,2,60,7.9
Казань,,45,6.1
"""
df = pd.read_csv(io.StringIO(csv))
print(df.head())
print()
print(df.info())
print()
print("Пропуски по столбцам:")
print(df.isna().sum())
print()
print("Средняя цена по городам:")
print(df.groupby("city")["price"].mean().round(2))
`,
  },
  {
    name: 'train/test split',
    code: `import numpy as np
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(42)
X = rng.normal(size=(100, 3))
y = (X[:, 0] + X[:, 1] > 0).astype(int)

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=42, stratify=y
)
print("train:", X_train.shape, "test:", X_test.shape)
print("доля класса 1 в train:", y_train.mean().round(2), "в test:", y_test.mean().round(2))
`,
  },
  {
    name: 'Линейная регрессия + метрики',
    code: `import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score

# Малый набор: y = 3x + 2 + шум
rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(50, 1))
y = 3 * X[:, 0] + 2 + rng.normal(0, 1, size=50)

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=0)
model = LinearRegression().fit(X_train, y_train)
pred = model.predict(X_test)

print(f"коэффициент: {model.coef_[0]:.3f}, сдвиг: {model.intercept_:.3f}")
print(f"MSE: {mean_squared_error(y_test, pred):.3f}")
print(f"MAE: {mean_absolute_error(y_test, pred):.3f}")
print(f"R2:  {r2_score(y_test, pred):.3f}")
`,
  },
  {
    name: 'Классификация + метрики',
    code: `from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, confusion_matrix

X, y = make_classification(n_samples=300, n_features=5, weights=[0.7, 0.3], random_state=1)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=1, stratify=y)

clf = LogisticRegression().fit(X_train, y_train)
pred = clf.predict(X_test)
proba = clf.predict_proba(X_test)[:, 1]

print("accuracy :", round(accuracy_score(y_test, pred), 3))
print("precision:", round(precision_score(y_test, pred), 3))
print("recall   :", round(recall_score(y_test, pred), 3))
print("F1       :", round(f1_score(y_test, pred), 3))
print("ROC-AUC  :", round(roc_auc_score(y_test, proba), 3))
print("матрица ошибок:")
print(confusion_matrix(y_test, pred))
`,
  },
  {
    name: 'Версии библиотек',
    code: `import sys, numpy, pandas, sklearn
print("Python      ", sys.version.split()[0])
print("numpy       ", numpy.__version__)
print("pandas      ", pandas.__version__)
print("scikit-learn", sklearn.__version__)
`,
  },
]
