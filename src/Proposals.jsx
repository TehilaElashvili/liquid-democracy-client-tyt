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

function When({ time }) {
  return <time dateTime={time}>{formatTime(time)}</time>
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
      <div className="page-head">
        <h1>הצבעות</h1>
        {!writing && <button type="button" onClick={() => setWriting(true)}>פרסום הצעה חדשה</button>}
      </div>
      {writing && (
        <NewProposal topics={data.topics} onPublished={published} onCancel={() => setWriting(false)} />
      )}

      {data.proposals.length === 0 && !writing && (
        <p className="empty">עדיין אין הצעות בקהילה. אפשר לפרסם את הראשונה.</p>
      )}
      {GROUPS.map((group) => {
        const proposals = data.proposals.filter((proposal) => proposal.status === group.status)
        return proposals.length > 0 && (
          <div key={group.status}>
            <h2>{group.title} <span className="count">{proposals.length}</span></h2>
            <div className="cards">
            {proposals.map((proposal) => (
              <article key={proposal.id} className="proposal">
                <div className="proposal-tags">
                  <span className={`status ${group.status.toLowerCase()}`}>{STATUS_LABELS[group.status]}</span>
                  <span>{proposal.topic}</span>
                  {proposal.simulation && <span className="status simulation">סימולציה</span>}
                </div>
                <h3><a href={`#proposal/${proposal.id}`}><bdi>{proposal.title}</bdi></a></h3>
                <p className="description">{proposal.description}</p>
                <p className="meta">
                  {group.status === 'SCHEDULED' && <span>נפתחת <When time={proposal.opensAt} /></span>}
                  <span>{group.status === 'CLOSED' ? 'נסגרה' : 'נסגרת'} <When time={proposal.closesAt} /></span>
                  <span>מאת <bdi>{proposal.authorName}</bdi></span>
                </p>
              </article>
            ))}
            </div>
          </div>
        )
      })}

      <div className="panel demo">
        <div>
          <h2>תרחיש ארבעת החברים</h2>
          <p>נועה, עומר, יעל ודני פועלים לפי הסדר במשך כדקה, ואחרי כל פעולה הספירה מושווית לתוצאה הצפויה.</p>
        </div>
        <button type="button" className="secondary" onClick={startFourMembers}>הפעלת התרחיש</button>
      </div>
      {demoError && <p role="alert" className="error">{demoError}</p>}
    </section>
  )
}
