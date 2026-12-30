import { useState } from 'react'
import { server, errorMessage } from './server.js'

export default function Login({ onLogin }) {
  const [registering, setRegistering] = useState(false)
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSending(true)
    try {
      const response = registering
        ? await server.post('/register', { username, displayName, password })
        : await server.post('/login', { username, password })
      onLogin(response.data.user)
    } catch (failure) {
      setError(errorMessage(failure))
      setSending(false)
    }
  }

  function switchMode() {
    setRegistering(!registering)
    setPassword('')
    setError('')
  }

  return (
    <section>
      <h1>{registering ? 'הרשמה' : 'התחברות'}</h1>
      <p>{registering ? 'פותחים חשבון ומקבלים קול אחד בכל החלטה.' : 'נכנסים לחשבון כדי להצביע ולבחור נציג.'}</p>

      <form onSubmit={submit}>
        <label>
          שם משתמש
          <input type="text" dir="ltr" autoComplete="username" autoCapitalize="none" required
            value={username} onChange={(event) => setUsername(event.target.value)} />
          {registering && <small>3 עד 30 תווים: אותיות באנגלית, ספרות או קו תחתון</small>}
        </label>
        {registering && (
          <label>
            שם לתצוגה
            <input type="text" autoComplete="name" maxLength={150} required
              value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
            <small>כך יראו אותך חברי הקהילה</small>
          </label>
        )}
        <label>
          סיסמה
          <input type="password" dir="ltr" required
            autoComplete={registering ? 'new-password' : 'current-password'}
            value={password} onChange={(event) => setPassword(event.target.value)} />
          {registering && <small>לפחות 8 תווים</small>}
        </label>

        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" disabled={sending}>
          {sending ? 'רק רגע…' : registering ? 'יצירת חשבון' : 'כניסה'}
        </button>
      </form>

      <button type="button" className="secondary" onClick={switchMode} disabled={sending}>
        {registering ? 'כבר יש לי חשבון' : 'אין לי חשבון, להרשמה'}
      </button>
    </section>
  )
}
