import { useState } from 'react'
import { server, errorMessage } from './server.js'

export default function NewProposal({ topics, onPublished, onCancel }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [topic, setTopic] = useState('')
  const [openNow, setOpenNow] = useState(true)
  const [opensAt, setOpensAt] = useState('')
  const [closesAt, setClosesAt] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSending(true)
    try {
      // השדה מכיל שעה מקומית. toISOString ממיר אותה לרגע אחיד שהשרת מבין.
      await server.post('/proposals', {
        title,
        description,
        topic,
        opensAt: openNow ? null : new Date(opensAt).toISOString(),
        closesAt: new Date(closesAt).toISOString(),
      })
      onPublished()
    } catch (failure) {
      setError(errorMessage(failure))
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="panel">
      <h2>הצעה חדשה</h2>
      <label>
        כותרת
        <input type="text" maxLength={255} required placeholder="שאלה שאפשר לענות עליה בעד או נגד"
          value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label>
        הסבר
        <textarea rows={4} maxLength={5000} required
          value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      <label>
        נושא
        <select required value={topic} onChange={(event) => setTopic(event.target.value)}>
          <option value="" disabled>בחירת נושא</option>
          {topics.map((name) => <option key={name}>{name}</option>)}
        </select>
      </label>

      <fieldset>
        <legend>מתי ההצבעה נפתחת?</legend>
        <label className="choice">
          <input type="radio" name="opening" checked={openNow} onChange={() => setOpenNow(true)} />
          מיד עם הפרסום
        </label>
        <label className="choice">
          <input type="radio" name="opening" checked={!openNow} onChange={() => setOpenNow(false)} />
          במועד אחר
        </label>
      </fieldset>
      {!openNow && (
        <label>
          מועד הפתיחה
          <input type="datetime-local" required
            value={opensAt} onChange={(event) => setOpensAt(event.target.value)} />
        </label>
      )}
      <label>
        מועד הסיום
        <input type="datetime-local" required
          value={closesAt} onChange={(event) => setClosesAt(event.target.value)} />
      </label>

      <p className="note">אחרי הפרסום אי אפשר לשנות את המועדים או לסגור את ההצבעה ידנית.</p>
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" disabled={sending}>{sending ? 'מפרסמים…' : 'פרסום ההצעה'}</button>
      <button type="button" className="retry" onClick={onCancel} disabled={sending}>ביטול</button>
    </form>
  )
}
