import { useEffect, useState } from 'react'
import { server, serverUrl, errorMessage } from './server.js'

/**
 * לוח חי. השרת שולח את הלוח המלא בחיבור פתוח בכל פעם שהוא משתנה.
 * אם החיבור נופל, הדפדפן מתחבר שוב לבד ומקבל מיד את המצב העדכני.
 */
export function useBoard(proposalId, onSessionEnded) {
  const [board, setBoard] = useState(null)
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let source
    let retry
    let stopped = false

    // לוח ישן שהגיע באיחור לא מחליף לוח חדש יותר.
    const receive = (next) => setBoard((current) =>
      current && Date.parse(current.serverTime) > Date.parse(next.serverTime) ? current : next)

    async function connect() {
      try {
        const response = await server.get(`/proposals/${proposalId}/board`)
        if (stopped) return
        receive(response.data)
        setError('')
      } catch (failure) {
        if (stopped) return
        if (failure.response?.status === 401) return onSessionEnded()
        setError(errorMessage(failure))
        if (failure.response?.status !== 404) retry = setTimeout(connect, 3000)
        return
      }
      source = new EventSource(`${serverUrl}/proposals/${proposalId}/live`, { withCredentials: true })
      source.onopen = () => setConnected(true)
      source.addEventListener('board', (event) => receive(JSON.parse(event.data)))
      source.onerror = () => {
        setConnected(false)
        if (source.readyState === EventSource.CLOSED) {
          retry = setTimeout(connect, 3000)
        }
      }
    }

    connect()
    return () => {
      stopped = true
      clearTimeout(retry)
      source?.close()
    }
  }, [proposalId, onSessionEnded])

  // הפתיחה והסגירה תלויות בשעון ולא בפעולה של מישהו, ולכן מבקשים לוח חדש כשהמועד מגיע.
  useEffect(() => {
    if (!board) return
    const now = Date.parse(board.serverTime)
    const next = [board.proposal.opensAt, board.proposal.closesAt].map(Date.parse).find((time) => time > now)
    if (!next) return
    const timer = setTimeout(async () => {
      try {
        const response = await server.get(`/proposals/${proposalId}/board`)
        setBoard(response.data)
      } catch {
        // החיבור החי ינסה שוב בעצמו
      }
    }, Math.min(next - now + 200, 60_000))
    return () => clearTimeout(timer)
  }, [board, proposalId])

  return { board, connected, error }
}
