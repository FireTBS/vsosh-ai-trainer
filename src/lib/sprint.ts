// ЕГЭ Спринт (отдельный проект Евгения, github.com/FireTBS/ege-app) лежит внутри APK в папке sprint/.
// В браузерной версии его нет: кнопка не показывается.
import { useEffect, useState } from 'react'
import { db } from '../db/db'
import { startTimer } from '../components/TimeCard'

export const SPRINT_URL = './sprint/index.html'

export function useSprintAvailable(): boolean {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    fetch(SPRINT_URL, { method: 'GET', cache: 'no-store' }).then((r) => setOk(r.ok && (r.headers.get('content-type') ?? '').includes('html'))).catch(() => setOk(false))
  }, [])
  return ok
}

/** Открывает ЕГЭ Спринт и, если таймер ЕГЭ не идёт, включает его. Назад — системной кнопкой «Назад». */
export async function openSprint() {
  const running = await db.timeLog.filter((e) => e.endedAt === null).first()
  if (running?.track !== 'ege') await startTimer('ege')
  window.location.href = SPRINT_URL
}
