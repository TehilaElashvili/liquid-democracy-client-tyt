import { useCallback, useEffect, useState } from 'react'
import { server, errorMessage } from './server.js'
import Login from './Login.jsx'
import Dashboard from './Dashboard.jsx'
import Proposals from './Proposals.jsx'
import ProposalPage from './ProposalPage.jsx'
import DelegatePage from './DelegatePage.jsx'
import { useHash } from './useHash.js'

export default function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const page = useHash()
  const proposalId = page.match(/^proposal\/(\d+)$/)?.[1]

  // אחרי רענון הדף שואלים את השרת אם המשתמש עדיין מחובר.
  useEffect(() => {
    server.get('/me')
      .then((response) => enter(response.data.user))
      .catch((failure) => {
        if (failure.response?.status !== 401) setError(errorMessage(failure))
      })
      .finally(() => setChecking(false))
  }, [])

  function enter(loggedInUser) {
    setError('')
    setUser(loggedInUser)
    loadTeam()
  }

  const sessionEnded = useCallback(() => {
    setUser(null)
    setError('החיבור הסתיים. צריך להתחבר שוב.')
  }, [])

  async function logout() {
    setError('')
    try {
      await server.post('/logout')
      setUser(null)
    } catch (failure) {
      setError(errorMessage(failure))
    }
  }

  async function loadTeam() {
    setLoading(true)
    try {
      const info = await server.get('/get-system-info')
      const members = await server.get('/get-team-members')
      if (info.data.success && members.data.success) {
        setTeam({ name: info.data.teamName, members: members.data.teamMembers })
      } else {
        setTeam(null)
      }
    } catch {
      setTeam(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className={user ? 'wide' : undefined}>
      <header>
        <img src="/ballot.svg" alt="" width="38" height="38" />
        דמוקרטיה נזילה
      </header>

      {error && <p role="alert" className="error">{error}</p>}
      {checking ? (
        <p role="status">בודקים אם יש חיבור פעיל…</p>
      ) : user ? (
        <>
          <h1>שלום, <bdi>{user.displayName}</bdi></h1>
          <nav aria-label="ראשי">
            <a href="#" aria-current={page === '' ? 'page' : undefined}>הצבעות</a>
            <a href="#delegate" aria-current={page === 'delegate' ? 'page' : undefined}>הנציג שלי</a>
          </nav>
          {proposalId ? <ProposalPage key={proposalId} id={proposalId} onSessionEnded={sessionEnded} />
            : page === 'delegate' ? <DelegatePage onSessionEnded={sessionEnded} />
              : (
                <>
                  <Proposals onSessionEnded={sessionEnded} />
                  <Dashboard team={team} loading={loading} onRetry={loadTeam} />
                </>
              )}
          <button type="button" className="retry" onClick={logout}>יציאה</button>
        </>
      ) : (
        <Login onLogin={enter} />
      )}
    </main>
  )
}
