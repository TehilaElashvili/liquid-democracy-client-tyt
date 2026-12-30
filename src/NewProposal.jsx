import { useState } from 'react'
import { server, errorMessage } from './server.js'

export default function NewProposal({ topics, onPublished, onCancel }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [topic, setTopic] = useState('')
  const [simulation, setSimulation] = useState(false)
  const [minutes, setMinutes] = useState('2')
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
      const response = simulation
        ? await server.post('/simulations', { title, description, topic, minutes: Number(minutes) })
        : await server.post('/proposals', {
          title,
          description,
          topic,
          opensAt: openNow ? null : new Date(opensAt).toISOString(),
          closesAt: new Date(closesAt).toISOString(),
        })
      onPublished(response.data.proposal)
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

      <label className="choice">
        <input type="checkbox" checked={simulation} onChange={(event) => setSimulation(event.target.checked)} />
        להריץ כסימולציה עם 1,000 חברים מדומים
      </label>
      {simulation ? (
        <label>
          משך הסימולציה
          <select value={minutes} onChange={(event) => setMinutes(event.target.value)}>
            <option value="2">2 דקות (קצב מהיר)</option>
            <option value="5">5 דקות</option>
            <option value="10">10 דקות (קצב רגוע)</option>
          </select>
          <small>הסימולציה נפתחת מיד. היא לא משפיעה על הצבעות אמיתיות, ואפשר רק לצפות בה.</small>
        </label>
      ) : <>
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
      </>}

      <p className="note">אחרי הפרסום אי אפשר לשנות את המועדים או לסגור את ההצבעה ידנית.</p>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions">
      <button type="submit" disabled={sending}>{sending ? 'מפרסמים…' : simulation ? 'הפעלת הסימולציה' : 'פרסום ההצעה'}</button>
      <button type="button" className="secondary" onClick={onCancel} disabled={sending}>ביטול</button>
      </div>
    </form>
  )
}
