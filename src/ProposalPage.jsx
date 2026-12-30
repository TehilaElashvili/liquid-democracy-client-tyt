import { useEffect, useState } from 'react'
import { server, errorMessage } from './server.js'
import { useBoard } from './useBoard.js'
import { formatTime, STATUS_LABELS } from './format.js'

const CHOICES = { FOR: 'בעד', AGAINST: 'נגד' }

export default function ProposalPage({ id, onSessionEnded }) {
  const { board, connected, error } = useBoard(id, onSessionEnded)

  if (!board) {
    return (
      <section>
        <a href="#">חזרה להצבעות</a>
        {error ? <p role="alert" className="error">{error}</p> : <p role="status">טוענים את ההצבעה…</p>}
      </section>
    )
  }

  const { proposal, tally, events } = board
  return (
    <section>
      <a href="#" className="back">חזרה להצבעות</a>
      {proposal.simulation && (
        <p className="simulation-note"><strong>סימולציה.</strong> כל המצביעים מדומים, והתוצאה לא משפיעה על הצבעות אמיתיות.</p>
      )}
      <div className="proposal-tags">
        <span className={`status ${proposal.status.toLowerCase()}`}>{STATUS_LABELS[proposal.status]}</span>
        <span>{proposal.topic}</span>
        {proposal.status !== 'CLOSED' && !connected && <span role="status">מתחברים לעדכונים…</span>}
      </div>
      <h1 className="proposal-title"><bdi>{proposal.title}</bdi></h1>
      <p className="description">{proposal.description}</p>
      <p className="times">
        פתיחה: {formatTime(proposal.opensAt)} · סיום: {formatTime(proposal.closesAt)}
        <TimeLeft board={board} />
      </p>

      <div className="board">
      <div className="board-side">
      <Results tally={tally} status={proposal.status} />
      {!proposal.simulation && (
        <MyVote key={id} board={board} onSessionEnded={onSessionEnded} />
      )}
      </div>
      <EventLog events={events} simulation={proposal.simulation} />
      </div>
    </section>
  )
}

/** ספירה לאחור לפי שעון השרת: מודדים כמה זמן עבר מאז שהלוח התקבל. */
function TimeLeft({ board }) {
  const [now, setNow] = useState(() => Date.parse(board.serverTime))
  useEffect(() => {
    const serverTime = Date.parse(board.serverTime)
    const received = performance.now()
    const tick = () => setNow(serverTime + performance.now() - received)
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [board.serverTime])

  const { status, opensAt, closesAt } = board.proposal
  if (status === 'CLOSED') return null
  const seconds = Math.max(0, Math.ceil((Date.parse(status === 'OPEN' ? closesAt : opensAt) - now) / 1000))
  const days = Math.floor(seconds / 86400)
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, '0')).join(':')
  return (
    <strong> · {status === 'OPEN' ? 'נסגרת בעוד' : 'נפתחת בעוד'} {days > 0 && `${days} ימים ו-`}<bdi>{clock}</bdi></strong>
  )
}

function Results({ tally, status }) {
  const share = (count) => `${tally.members ? (count / tally.members) * 100 : 0}%`
  const verdict = tally.totalFor === tally.totalAgainst ? 'תיקו'
    : tally.totalFor > tally.totalAgainst ? 'ההצעה התקבלה' : 'ההצעה נדחתה'
  return (
    <div className="panel results">
      <h2>{status === 'CLOSED' ? `תוצאה סופית: ${verdict}` : 'תוצאות עד עכשיו'}</h2>
      <div className="numbers">
        <div className="for">
          <span>בעד</span><strong>{tally.totalFor}</strong>
          <small>{tally.directFor} הצביעו בעצמם<br />{tally.totalFor - tally.directFor} דרך נציג</small>
        </div>
        <div className="against">
          <span>נגד</span><strong>{tally.totalAgainst}</strong>
          <small>{tally.directAgainst} הצביעו בעצמם<br />{tally.totalAgainst - tally.directAgainst} דרך נציג</small>
        </div>
        <div>
          <span>לא נספרו</span><strong>{tally.uncounted}</strong>
          <small>מתוך {tally.members} חברים</small>
        </div>
      </div>
      <div className="bar" aria-hidden="true">
        <i className="for" style={{ width: share(tally.totalFor) }} />
        <i className="rest" style={{ width: share(tally.uncounted) }} />
        <i className="against" style={{ width: share(tally.totalAgainst) }} />
      </div>
    </div>
  )
}

function MyVote({ board, onSessionEnded }) {
  const [mine, setMine] = useState(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const id = board.proposal.id

  // גם פעולה של הנציג משנה את הקול שלי, ולכן בודקים שוב בכל לוח חדש.
  useEffect(() => {
    let current = true
    server.get(`/proposals/${id}/my-vote`)
      .then((response) => { if (current) setMine(response.data) })
      .catch((failure) => {
        if (!current) return
        if (failure.response?.status === 401) onSessionEnded()
        else setError(errorMessage(failure))
      })
    return () => { current = false }
  }, [board, id, onSessionEnded])

  async function act(request) {
    setError('')
    setSending(true)
    try {
      setMine((await request()).data)
    } catch (failure) {
      if (failure.response?.status === 401) onSessionEnded()
      else setError(errorMessage(failure))
    } finally {
      setSending(false)
    }
  }

  if (!mine) return error ? <p role="alert" className="error">{error}</p> : null
  const direct = mine.source === 'DIRECT'
  return (
    <div className="panel my-vote">
      <h2>הקול שלי</h2>
      <p role="status"><strong>{mine.message}</strong></p>
      {mine.hint && <p>{mine.hint}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {board.proposal.status === 'OPEN' && (
        <div className="vote-buttons">
          {Object.entries(CHOICES).map(([choice, label]) => (
            <button key={choice} type="button" disabled={sending} className={choice.toLowerCase()}
              aria-pressed={direct && mine.choice === choice}
              onClick={() => act(() => server.put(`/proposals/${id}/vote`, null, { params: { choice } }))}>
              {direct && mine.choice === choice ? `✓ הצבעת ${label}` : `להצביע ${label}`}
            </button>
          ))}
          {direct && (
            <button type="button" className="secondary" disabled={sending}
              onClick={() => act(() => server.delete(`/proposals/${id}/vote`))}>
              ביטול ההצבעה
            </button>
          )}
        </div>
      )}
      {board.proposal.status !== 'CLOSED' && <a href="#delegate">בחירה או החלפה של נציג</a>}
    </div>
  )
}

function EventLog({ events, simulation }) {
  const [selectedId, setSelectedId] = useState(null)
  if (events.length === 0) return <p className="panel">עוד לא היו אירועים בהצבעה הזאת.</p>
  const selected = events.find((event) => event.id === selectedId)
  const shown = selected ?? events[0]
  return (
    <div className="panel">
      <h2>{selected ? 'האירוע שבחרת' : 'האירוע האחרון'}</h2>
      <div className="spotlight">
        <p><strong>{shown.description}</strong></p>
        <p className="change">
          <Change label="בעד" total={shown.totalFor} delta={shown.deltaFor} />
          <Change label="נגד" total={shown.totalAgainst} delta={shown.deltaAgainst} />
          <Change label="לא נספרו" total={shown.uncounted} delta={-shown.deltaFor - shown.deltaAgainst} />
        </p>
        {selected && (
          <button type="button" className="secondary" onClick={() => setSelectedId(null)}>חזרה לאירוע האחרון</button>
        )}
      </div>
      <h2>יומן האירועים</h2>
      <p className="hint">לוחצים על אירוע כדי לעצור עליו ולראות מה הוא שינה.{simulation && ' השמות מדומים.'}</p>
      <ol className="events">
        {events.map((event) => (
          <li key={event.id}>
            <button type="button" aria-pressed={event.id === shown.id} onClick={() => setSelectedId(event.id)}>
              <span className="event-head">
                <time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleTimeString('he-IL')}</time>
                <Impact label="בעד" delta={event.deltaFor} />
                <Impact label="נגד" delta={event.deltaAgainst} />
              </span>
              <span>{event.description}</span>
              <Expected event={event} />
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** כמה קולות האירוע הוסיף או הוריד, כדי לסרוק את היומן בלי לפתוח כל שורה. */
function Impact({ label, delta }) {
  if (delta === 0) return null
  return (
    <span className={`impact ${label === 'בעד' ? 'for' : 'against'}`}>{label} <bdi>{delta > 0 ? '+' : ''}{delta}</bdi></span>
  )
}

function Change({ label, total, delta }) {
  return (
    <span>{label}: {delta === 0 ? <b>{total}</b> : (
      <b>{total - delta} ← {total} <bdi>({delta > 0 ? '+' : ''}{delta})</bdi></b>
    )}</span>
  )
}

/** בתרחיש ארבעת החברים מציגים אם הספירה בפועל שווה לתוצאה מהטבלה במטלה. */
function Expected({ event }) {
  if (!event.expected) return null
  const [inFavor, against, uncounted] = event.expected.split(',')
  const matches = event.expected === `${event.totalFor},${event.totalAgainst},${event.uncounted}`
  return (
    <span className={matches ? 'match' : 'mismatch'}>
      {matches ? '✓ כצפוי' : '✗ שונה מהצפוי'}: {inFavor} בעד, {against} נגד, {uncounted} לא נספרו
    </span>
  )
}
