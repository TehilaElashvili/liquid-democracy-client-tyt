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

  // מסך חדש מתחיל מלמעלה.
  useEffect(() => { window.scrollTo(0, 0) }, [page])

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

  const brand = (
    <div className="brand">
      <img src="/ballot.svg" alt="" width="36" height="36" />
      דמוקרטיה נזילה
    </div>
  )

  if (checking || !user) {
    return (
      <main className="entry">
        {brand}
        {error && <p role="alert" className="error">{error}</p>}
        {checking ? <p role="status" className="note">בודקים אם יש חיבור פעיל…</p> : <Login onLogin={enter} />}
      </main>
    )
  }

  return (
    <>
      <header className="topbar">
        {brand}
        <nav aria-label="ראשי">
          <a href="#" aria-current={page === '' ? 'page' : undefined}>הצבעות</a>
          <a href="#delegate" aria-current={page === 'delegate' ? 'page' : undefined}>הנציג שלי</a>
        </nav>
        <div className="account">
          <bdi>{user.displayName}</bdi>
          <button type="button" className="secondary" onClick={logout}>יציאה</button>
        </div>
      </header>
      <main>
        {error && <p role="alert" className="error">{error}</p>}
        {proposalId ? <ProposalPage key={proposalId} id={proposalId} onSessionEnded={sessionEnded} />
          : page === 'delegate' ? <DelegatePage onSessionEnded={sessionEnded} />
            : (
              <>
                <Proposals onSessionEnded={sessionEnded} />
                <Dashboard team={team} loading={loading} onRetry={loadTeam} />
              </>
            )}
      </main>
    </>
  )
}
