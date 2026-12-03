import { test as base, expect } from '@playwright/test'

/** CSV на 100 задач с тестовыми ссылками (не настоящие задачи). */
export function testCsv(n = 100): string {
  const topics = ['d-linreg', 'a-comb;c-dp', 'b-pd-group', 'Метрики: ROC-AUC', 'c-bs']
  const rows = ['source,year,stage,grade,topics,difficulty,url,notes']
  for (let i = 0; i < n; i++) rows.push(`Тест,2025,региональный,11,"${topics[i % 5]}",${(i % 5) + 1},https://example.com/${i},строка ${i}`)
  return rows.join('\n')
}

export const test = base.extend<{ importTasks: () => Promise<void> }>({
  importTasks: async ({ page }, use) => {
    await use(async () => {
      await page.goto('#/tasks')
      await page.getByRole('heading', { name: 'Банк задач' }).waitFor()
      await page.locator('input[type=file]').setInputFiles({ name: 'tasks.csv', mimeType: 'text/csv', buffer: Buffer.from(testCsv()) })
      await expect(page.getByText(/Импортировано задач: 100/)).toBeVisible()
    })
  },
})
export { expect }
