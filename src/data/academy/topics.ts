import type { QuizTopic } from '../../lib/academy'

/** Темы квизов Академии. Порядок — как в учебнике по ML. */
export const QUIZ_TOPICS: QuizTopic[] = [
  { id: 'py', title: 'Python', icon: '🐍', group: 'py', about: 'Типы, срезы, списки, словари, функции, частые ловушки' },
  { id: 'np', title: 'NumPy', icon: '🔢', group: 'py', about: 'Массивы, shape, axis, broadcasting, индексация' },
  { id: 'pd', title: 'pandas', icon: '🐼', group: 'py', about: 'DataFrame, loc/iloc, groupby, merge, пропуски' },
  { id: 'ml', title: 'Основы ML', icon: '🤖', group: 'ml', about: 'Задачи ML, train/test, переобучение, API scikit-learn' },
  { id: 'val', title: 'Метрики и валидация', icon: '📏', group: 'ml', about: 'Accuracy, precision, recall, F1, ROC-AUC, MSE, кросс-валидация' },
  { id: 'prep', title: 'Признаки и предобработка', icon: '🧹', group: 'ml', about: 'Масштабирование, категории, пропуски, утечки, feature engineering' },
  { id: 'lin', title: 'Линейные модели', icon: '📈', group: 'ml', about: 'Регрессия, логистическая регрессия, градиентный спуск, регуляризация' },
  { id: 'trees', title: 'Деревья и ансамбли', icon: '🌳', group: 'ml', about: 'Дерево решений, случайный лес, градиентный бустинг' },
  { id: 'unsup', title: 'Без учителя и kNN', icon: '🧩', group: 'ml', about: 'k-means, PCA, kNN, расстояния' },
  { id: 'dl', title: 'Нейросети', icon: '🧠', group: 'ml', about: 'Перцептрон, активации, backprop, PyTorch, переобучение сетей' },
  { id: 'nlp', title: 'Тексты и картинки', icon: '🖼️', group: 'ml', about: 'Bag of words, TF-IDF, эмбеддинги, свёртки, трансформеры' },
  { id: 'math', title: 'Математика олимпиады', icon: '➗', group: 'math', about: 'Вероятность, комбинаторика, оптимизация, линейная алгебра, числа' },
  { id: 'bugs', title: 'Найди ошибку и выбери модель', icon: '🐞', group: 'ml', about: 'В какой строке баг, где утечка, какая модель подходит к задаче' },
  { id: 'algo', title: 'Алгоритмы и код', icon: '⚙️', group: 'algo', about: 'Сложность, ввод-вывод, переборы, задачи с кодом как на ВсОШ' },
  { id: 'ege-math', title: 'ЕГЭ: профильная математика', icon: '📐', group: 'ege', about: 'Вероятность, уравнения, производная, прогрессии, проценты, кредиты, геометрия' },
  { id: 'ege-inf', title: 'ЕГЭ: информатика', icon: '💾', group: 'ege', about: 'Системы счисления, логика, кодирование информации, комбинаторика, динамика, рекурсия' },
  { id: 'ege-rus', title: 'ЕГЭ: русский язык', icon: '✍️', group: 'ege', about: 'Ударения из орфоэпического минимума, нормы, орфография, пунктуация' },
]
