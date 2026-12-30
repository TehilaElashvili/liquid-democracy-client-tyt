import { useCallback, useEffect, useState } from 'react'
import { server, errorMessage } from './server.js'

export default function DelegatePage({ onSessionEnded }) {
  const [data, setData] = useState(null)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [sending, setSending] = useState(false)

  const fail = useCallback((failure) => {
    if (failure.response?.status === 401) onSessionEnded()
    else setError(errorMessage(failure))
  }, [onSessionEnded])

  const load = useCallback(
    () => server.get('/members').then((response) => setData(response.data)).catch(fail), [fail])
  useEffect(() => { load() }, [load])

  async function change(request, message) {
    setError('')
    setNotice('')
    setSending(true)
    try {
      await request()
      await load()
      setNotice(message)
      setSearch('')
    } catch (failure) {
      fail(failure)
    } finally {
      setSending(false)
    }
  }

  const choose = (member) => change(
    () => server.post('/delegate-general', null, { params: { delegateId: member.id } }),
    `${member.displayName} מייצג או מייצגת אותך מעכשיו.`)
  const remove = () => change(() => server.delete('/delegate-general'), 'הנציג הוסר. הקול שלך ייספר רק אם תצביע או תצביעי.')

  if (!data) return error ? <p role="alert" className="error">{error}</p> : <p role="status">טוענים…</p>
  const current = data.generalDelegate
  const text = search.trim().toLowerCase()
  const found = data.members.filter((member) =>
    member.displayName.toLowerCase().includes(text) || member.username.includes(text))

  return (
    <section className="narrow">
      <h1>הנציג שלי</h1>
      <p className="lead">הנציג מצביע גם בשמך בכל ההצבעות הפתוחות והעתידיות שבהן לא הצבעת בעצמך. אפשר להחליף או לבטל בכל רגע.</p>

      <div className="panel current-delegate">
        {current ? (
          <>
            <p>הנציג הכללי שלך: <strong><bdi>{current.displayName}</bdi></strong> <bdi>({current.username})</bdi></p>
            <button type="button" className="secondary" onClick={remove} disabled={sending}>ביטול הנציג</button>
          </>
        ) : <p><strong>עדיין אין לך נציג.</strong> הקול שלך נספר רק כשמצביעים בעצמך.</p>}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {notice && <p role="status" className="success">{notice}</p>}

      <h2>{current ? 'החלפת נציג' : 'בחירת נציג'}</h2>
      {data.members.length === 0
        ? <p className="empty">עדיין אין חברים נוספים בקהילה.</p>
        : (
          <label>
            חיפוש לפי שם
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
        )}
      {data.members.length > 0 && found.length === 0 && <p className="empty">לא נמצא חבר בשם הזה.</p>}
      <div className="members">
        {found.slice(0, 30).map((member) => (
          <div key={member.id}>
            <span><bdi>{member.displayName}</bdi> <small><bdi>{member.username}</bdi></small></span>
            {member.id === current?.id
              ? <span className="status open">הנציג שלך</span>
              : <button type="button" disabled={sending} onClick={() => choose(member)}
                  aria-label={`לבחור ב${member.displayName}`}>לבחור</button>}
          </div>
        ))}
      </div>
      {found.length > 30 && <p className="note">מוצגים 30 מתוך {found.length}. אפשר לצמצם בחיפוש.</p>}
    </section>
  )
}
