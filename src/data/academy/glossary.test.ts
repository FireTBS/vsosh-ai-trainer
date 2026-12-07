import { describe, expect, it } from 'vitest'
import { GLOSSARY, termsIn } from './glossary'
import { findChapter } from './books'

describe('словарь терминов', () => {
  it('у каждого термина существует глава и уникальный id', () => {
    expect(new Set(GLOSSARY.map((t) => t.id)).size).toBe(GLOSSARY.length)
    for (const t of GLOSSARY) if (t.ch) expect(findChapter(t.ch.split('/')[0], t.ch.split('/')[1]), t.id).toBeTruthy()
  })
  it('находит термины и не путает predict со словарём', () => {
    expect(termsIn('Найдите ROC-AUC модели').map((t) => t.id)).toContain('rocauc')
    expect(termsIn('model.predict(X)').map((t) => t.id)).not.toContain('dict')
    expect(termsIn('Маска сети 255.255.255.0').map((t) => t.id)).toContain('mask')
  })
})
