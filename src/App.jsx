import { useState } from 'react'
import Login from './Login.jsx'
import Dashboard from './Dashboard.jsx'

export default function App() {
  const [showDashboard, setShowDashboard] = useState(false)

  return (
    <main>
      <header>
        <img src="/ballot.svg" alt="" width="38" height="38" />
        דמוקרטיה נזילה
      </header>

      {showDashboard ? <Dashboard /> : <Login />}

      <button type="button" onClick={() => setShowDashboard(!showDashboard)}>
        {showDashboard ? 'חזרה למסך ההתחברות' : 'מעבר ללוח הבקרה'}
      </button>
    </main>
  )
}
