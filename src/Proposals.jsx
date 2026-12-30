import { useCallback, useEffect, useState } from 'react'
import { server, errorMessage } from './server.js'
import NewProposal from './NewProposal.jsx'
import { formatTime, STATUS_LABELS } from './format.js'

const GROUPS = [
  { status: 'OPEN', title: 'פתוחות להצבעה' },
  { status: 'SCHEDULED', title: 'ייפתחו בהמשך' },
  { status: 'CLOSED', title: 'הסתיימו' },
]
const MAX_WAIT = 60_000

/** כמה זמן לחכות עד שהצעה כלשהי תיפתח או תיסגר לפי שעון השרת, ולכל היותר דקה. */
function timeToNextChange({ serverTime, proposals }) {
  const now = Date.parse(serverTime)
  const upcoming = proposals
    .flatMap((proposal) => [Date.parse(proposal.opensAt), Date.parse(proposal.closesAt)])
    .filter((time) => time > now)
    .map((time) => time - now + 200)
  return Math.min(MAX_WAIT, ...upcoming)
}

export default function Proposals({ onSessionEnded }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [writing, setWriting] = useState(false)
  const [demoError, setDemoError] = useState('')

  const load = useCallback(async () => {
    try {
      const response = await server.get('/proposals')
      setData(response.data)
      setError('')
    } catch (failure) {
      if (failure.response?.status === 401) onSessionEnded()
      else setError(errorMessage(failure))
    }
  }, [onSessionEnded])

  useEffect(() => { load() }, [load])

  // טוענים מחדש כשמצב של הצעה עומד להשתנות. השרת הוא שקובע את המצב, לא הדפדפן.
  useEffect(() => {
    if (!data && !error) return
    const timer = setTimeout(load, data && !error ? timeToNextChange(data) : 5000)
    return () => clearTimeout(timer)
  }, [data, error, load])

  function published(proposal) {
    setWriting(false)
    if (proposal.simulation) window.location.hash = `proposal/${proposal.id}`
    else load()
  }

  async function startFourMembers() {
    try {
      published((await server.post('/simulations/four-members')).data.proposal)
    } catch (failure) {
      if (failure.response?.status === 401) onSessionEnded()
      else setDemoError(errorMessage(failure))
    }
  }

  if (!data) {
    return error
      ? <p role="alert" className="error">{error}</p>
      : <p role="status">טוענים את ההצעות…</p>
  }

  return (
    <section>
      {error && <p role="alert" className="error">{error}</p>}
      {writing
        ? <NewProposal topics={data.topics} onPublished={published} onCancel={() => setWriting(false)} />
        : <button type="button" onClick={() => setWriting(true)}>פרסום הצעה חדשה</button>}

      {data.proposals.length === 0 && !writing && (
        <p className="empty">עדיין אין הצעות בקהילה. אפשר לפרסם את הראשונה.</p>
      )}
      {GROUPS.map((group) => {
        const proposals = data.proposals.filter((proposal) => proposal.status === group.status)
        return proposals.length > 0 && (
          <div key={group.status}>
            <h2>{group.title} ({proposals.length})</h2>
            {proposals.map((proposal) => (
              <article key={proposal.id} className="proposal">
                <div className="proposal-tags">
                  <span className={`status ${group.status.toLowerCase()}`}>{STATUS_LABELS[group.status]}</span>
                  <span>{proposal.topic}</span>
                  {proposal.simulation && <span className="status simulation">סימולציה</span>}
                </div>
                <h3><a href={`#proposal/${proposal.id}`}><bdi>{proposal.title}</bdi></a></h3>
                <p className="description">{proposal.description}</p>
                <dl>
                  <div><dt>פתיחה</dt><dd><time dateTime={proposal.opensAt}>{formatTime(proposal.opensAt)}</time></dd></div>
                  <div><dt>סיום</dt><dd><time dateTime={proposal.closesAt}>{formatTime(proposal.closesAt)}</time></dd></div>
                  <div><dt>פורסם על ידי</dt><dd><bdi>{proposal.authorName}</bdi></dd></div>
                </dl>
              </article>
            ))}
          </div>
        )
      })}

      <h2>תרחיש ארבעת החברים</h2>
      <p>נועה, עומר, יעל ודני פועלים לפי הסדר במשך כדקה, ואחרי כל פעולה הספירה מושווית לתוצאה הצפויה.</p>
      {demoError && <p role="alert" className="error">{demoError}</p>}
      <button type="button" className="retry" onClick={startFourMembers}>הפעלת התרחיש</button>
    </section>
  )
}
