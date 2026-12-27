import { useEffect, useState } from 'react'
import { todayIso } from './validation'

export function useToday(): string {
  const [today, setToday] = useState(todayIso)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => setToday(todayIso())
    const scheduleMidnight = () => {
      const now = new Date()
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      timer = setTimeout(() => {
        refresh()
        scheduleMidnight()
      }, nextMidnight.getTime() - now.getTime() + 1000)
    }
    scheduleMidnight()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return today
}
