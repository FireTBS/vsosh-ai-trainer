// Данные Академии для экранов: банк вопросов (лениво) и история из базы.
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from '../db/db'
import type { Question } from './academy'

let bankPromise: Promise<Question[]> | null = null
export const loadBank = () => (bankPromise ??= import('../data/academy/bank').then((m) => m.ALL_QUESTIONS))

export function useBank(): Question[] | null {
  const [qs, setQs] = useState<Question[] | null>(null)
  useEffect(() => {
    let live = true
    loadBank().then((b) => live && setQs(b))
    return () => { live = false }
  }, [])
  return qs
}

export function useAcademyData() {
  return useLiveQuery(async () => ({
    answers: await db.quizAnswers.toArray(),
    cards: await db.quizCards.toArray(),
    certs: await db.certificates.toArray(),
    reads: await db.chapterReads.toArray(),
    logic: await db.logicSolved.toArray(),
    codes: await db.codeSolutions.toArray(),
  }))
}
