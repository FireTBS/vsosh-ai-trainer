import { expect, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-03T10:00:00') })
})

test('F1: отсчёт до этапа и изменение даты в профиле', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByLabel('Обратный отсчёт')).toContainText('через 6 дней')
  await page.goto('#/profile')
  await page.locator('#municipal-start').fill('2026-12-13')
  await page.locator('#municipal-end').fill('2026-12-13')
  await page.goto('#/')
  await expect(page.getByLabel('Обратный отсчёт')).toContainText('через 10 дней')
})

test('F4: импорт 100 задач меньше чем за 2 секунды, фильтры', async ({ page, importTasks }) => {
  await importTasks()
  const ms = Number((await page.getByText(/Импортировано задач/).textContent())!.match(/за (\d+) мс/)![1])
  expect(ms).toBeLessThan(2000)
  await page.getByLabel('Блок').selectOption('D')
  await expect(page.getByText('Показано 40 из 100')).toBeVisible()
})

test('F5: таймер тура переживает перезагрузку', async ({ page, importTasks }) => {
  await importTasks()
  await page.goto('#/mock')
  await page.getByLabel('Поиск задач').fill('строка 1')
  await page.getByText(/Выбрать все найденные/).click()
  await page.getByLabel('Длительность в часах').fill('1')
  await page.getByRole('button', { name: 'Начать тур' }).click()
  await page.clock.fastForward('10:00')
  await page.reload()
  await expect(page.locator('p.font-mono')).toHaveText(/^(49:5\d|50:00)$/)
})

test('F7+F8: план дня, ошибка в дневник, повторение завтра первым', async ({ page, importTasks }) => {
  await importTasks()
  await page.goto('#/')
  await expect(page.getByRole('heading', { name: /План на сегодня ·/ })).toBeVisible()
  await page.getByRole('button', { name: 'Не решил' }).first().click()
  await page.goto('#/errors')
  await page.getByRole('button', { name: 'Не знал теорию' }).first().click()
  await page.getByLabel('Что я теперь знаю').first().fill('MSE штрафует большие ошибки сильнее')
  await page.getByRole('button', { name: 'Записать в дневник' }).first().click()
  await expect(page.getByRole('heading', { name: 'Дневник ошибок: 1' })).toBeVisible()

  await page.clock.setSystemTime(new Date('2026-12-04T10:00:00'))
  await page.goto('#/')
  await page.reload()
  await expect(page.getByRole('heading', { name: '1. Повторения: 1' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^2\. План/ })).toBeVisible()
  const headings = await page.getByRole('heading', { level: 2 }).allTextContents()
  expect(headings.findIndex((h) => h.startsWith('1. Повторения: 1'))).toBeLessThan(headings.findIndex((h) => h.startsWith('2. План')))
})

test('F11: экспорт и импорт не теряют данные', async ({ page, importTasks, browser }) => {
  await importTasks()
  await page.goto('#/settings')
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Скачать копию (JSON)' }).click()])
  const file = await dl.path()
  const ctx = await browser.newContext()
  const p2 = await ctx.newPage()
  p2.on('dialog', (d) => d.accept())
  await p2.goto('#/settings')
  await p2.locator('input[accept=".json,application/json"]').setInputFiles(file)
  await expect(p2.getByText(/Загружено: задач 100, тем 56/)).toBeVisible()
  await ctx.close()
})

test('PWA: после первого визита открывается без интернета', async ({ page, context }) => {
  await page.goto('./')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Что делать сегодня' })).toBeVisible()
})

test('F6: Python работает в воркере, бесконечный цикл останавливается', async ({ page }) => {
  await page.clock.uninstall?.()
  await page.goto('#/python')
  await expect(page.getByText(/^Готово/)).toBeVisible({ timeout: 60_000 })
  await page.locator('.cm-content').click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.insertText('print("привет", 2 + 2)')
  await page.getByRole('button', { name: '▶ Запустить' }).click()
  await expect(page.getByLabel('Вывод')).toContainText('привет 4')
  await page.locator('.cm-content').click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.insertText('while True:\n    pass')
  await page.getByRole('button', { name: '▶ Запустить' }).click()
  await expect(page.getByText('Выполняется…')).toBeVisible()
  await page.getByRole('button', { name: '■ Стоп' }).click()
  await expect(page.getByText(/^Готово/)).toBeVisible({ timeout: 60_000 })
})

test('Стартовый набор задач 2025/26 добавляется одной кнопкой', async ({ page }) => {
  await page.goto('#/tasks')
  await page.getByRole('button', { name: 'Добавить 31 задач' }).click()
  await expect(page.getByText('Показано 31 из 31')).toBeVisible()
  await expect(page.getByRole('button', { name: /Добавить \d+ задач/ })).toHaveCount(0)
})

test('ЕГЭ: пробник по номерам даёт тестовый балл и задание на сегодня', async ({ page }) => {
  await page.goto('#/ege/inf')
  await page.getByRole('button', { name: 'Внести пробник' }).click()
  for (let n = 1; n <= 19; n++) await page.getByRole('button', { name: `Задание ${n}`, exact: true }).click()
  await expect(page.getByText(/Итого: 19 первичных → 75 тестовых/)).toBeVisible()
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await page.goto('#/')
  await expect(page.getByText('3. ЕГЭ сегодня', { exact: false })).toBeVisible()
  await expect(page.getByText(/№26\. Сортировка/)).toBeVisible()
})

test('ВсОШ: спринт до района и тур из архива в одно нажатие', async ({ page }) => {
  await page.goto('#/')
  await expect(page.getByText('Спринт к ВсОШ · сегодня')).toBeVisible()
  await page.goto('#/vsosh')
  await expect(page.getByText(/Спринт до этапа: 7/)).toBeVisible()
  await page.getByRole('button', { name: 'Начать' }).first().click()
  await expect(page).toHaveURL(/#\/mock/)
  await expect(page.getByText('Род слов', { exact: false }).first()).toBeVisible()
})
