# ВсОШ-ИИ Тренер

PWA для подготовки к ВсОШ по информатике (профиль «Искусственный интеллект»). Данные хранятся только в браузере (IndexedDB).

## Запуск

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # тесты логики (Vitest)
npm run build    # сборка в dist/
```

## Статус

- [x] Шаг 1: каркас, модель данных, профиль и календарь (F1), экран «Сегодня»
- [x] Шаг 2: карта тем (F2), банк задач (F4)
- [x] Шаг 3: туры (F5), диагностика (F3)
- [x] Шаг 4: песочница Python (F6)
- [x] Шаг 5: дневник ошибок (F7)
- [x] Шаг 6: планировщик (F8), дашборд (F9)
- [x] Шаг 7: PWA, уведомления (F10), экспорт (F11)
- [ ] Шаг 8: тесты, контент, релиз

## Банк задач: формат CSV

Колонки: `source,year,stage,grade,topics,difficulty,url,notes`. Обязательна только `url`.
`topics` — id или точные названия тем через `;` (id видны в `src/data/topics.ts`). `difficulty` — 1–5.
Разделитель `,` или `;`. Шаблон можно скачать на экране «Задачи».

## Песочница Python

Ядро Pyodide копируется из `node_modules/pyodide` в `public/pyodide` скриптом `scripts/copy-pyodide.mjs` (запускается сам перед `dev`, `build`, `test`).
Пакеты numpy, pandas, scikit-learn скачиваются с CDN jsDelivr при первом `import`. Версии в Pyodide 314.0.8: Python 3.14.2, numpy 2.4.6, pandas 3.0.2, scikit-learn 1.8.0.
