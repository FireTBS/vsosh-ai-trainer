import { describe, expect, it } from 'vitest'
import { type BankTask, fixPaths, isCorrect, pickNext, pointsFor } from './egeBank'

const t = (o: Partial<BankTask>): BankTask => ({ id: 'x', n: 1, ans: [], ...o })

describe('проверка ответа', () => {
  it('десятичная точка = запятая, 0,90 = 0,9', () => {
    expect(isCorrect(t({ ans: ['0,9'] }), '0.90')).toBe(true)
    expect(isCorrect(t({ ans: ['-2,5'] }), '−2.5')).toBe(true)
  })
  it('ё = е и латиница-двойник в русском слове', () => {
    expect(isCorrect(t({ ans: ['ещё'] }), 'eщe')).toBe(true)
  })
  it('цифры в любом порядке для check=set', () => {
    expect(isCorrect(t({ ans: ['135'], check: 'set' }), '531')).toBe(true)
    expect(isCorrect(t({ ans: ['135'] }), '531')).toBe(false)
  })
  it('информатика 26/27: два числа, за одно верное 1 балл', () => {
    const task = t({ ans: ['12 345'], check: 'pair' })
    expect(pointsFor('inf', task, '12 345', 2)).toBe(2)
    expect(pointsFor('inf', task, '12 999', 2)).toBe(1)
    expect(pointsFor('inf', task, '1 2', 2)).toBe(0)
  })
  it('русский 8: одна-две ошибки в позициях дают 1 балл', () => {
    const task = t({ ans: ['41325'] })
    expect(pointsFor('rus', task, '41325', 2)).toBe(2)
    expect(pointsFor('rus', task, '41352', 2)).toBe(1)
    expect(pointsFor('rus', task, '14352', 2)).toBe(0)
  })
  it('математика: частичных баллов нет', () => {
    expect(pointsFor('math', t({ ans: ['7'] }), '8', 2)).toBe(0)
  })
})

describe('банк', () => {
  it('пути bank/ переписываются на ege-bank/', () => {
    expect(fixPaths('<img src="bank/f/ab/ab1.svg"><a href="bank/info/1.xlsx" download>')).toBe('<img src="./ege-bank/f/ab/ab1.svg"><a href="./ege-bank/info/1.xlsx" download>')
  })
  it('следующее задание того же номера и не то же самое', () => {
    const tasks = [t({ id: 'a', n: 2, ans: ['1'] }), t({ id: 'b', n: 2, ans: ['1'] }), t({ id: 'c', n: 3, ans: ['1'] })]
    const next = pickNext(tasks, 2, 'a', () => 0)
    expect(next?.id).toBe('b')
  })
  it('нерешённые на Решу ЕГЭ — в конце', () => {
    const tasks = [t({ id: 'sd1', n: 1, ans: ['0'] }), t({ id: 'sd2', n: 1, ans: ['5'] })]
    expect(pickNext(tasks, 1, null, () => 0)?.id).toBe('sd2')
  })
})
