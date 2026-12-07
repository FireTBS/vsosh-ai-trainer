import { describe, expect, it } from 'vitest'
import { codeHints, numericHints } from './mistake'

describe('разбор ошибки', () => {
  it('узнаёт знак, проценты, обратную дробь, ±1', () => {
    expect(numericHints('-4', '4')[0]).toContain('знаком')
    expect(numericHints('25', '0.25').join()).toContain('100 раз')
    expect(numericHints('4', '0.25').join()).toContain('обратная')
    expect(numericHints('9', '10').join()).toContain('на единицу')
    expect(numericHints('abc', '1')[0]).toContain('не распознан')
    expect(numericHints('0,33', '0.333')).toHaveLength(1)
  })
  it('объясняет вывод программы', () => {
    expect(codeHints('1 2', '1  2', null)[0]).toContain('формат')
    expect(codeHints('1\n2', '', null)[0]).toContain('ничего не вывела')
    expect(codeHints('3 1 2', '1 2 3', null).join()).toContain('порядок')
    expect(codeHints('5', '6', null).join()).toContain('на единицу')
    expect(codeHints('1', '', 'IndexError: list index out of range')[0]).toContain('границы')
    expect(codeHints('1', '', "ValueError: invalid literal for int() with base 10: '1 2'")[0]).toContain('формате')
  })
})
