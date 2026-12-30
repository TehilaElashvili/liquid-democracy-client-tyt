export default function Dashboard({ team, loading, onRetry }) {
  return (
    <section>
      <h2>הצוות שלנו</h2>
      {loading ? (
        <p role="status">טוענים את פרטי הצוות…</p>
      ) : team ? (
        <>
          <p>שם הצוות <strong><bdi>{team.name}</bdi></strong></p>
          <h3>חברי הצוות</h3>
          <ul>
            {team.members.map((name, index) => (
              <li key={index}>
                <span aria-hidden="true">{name.charAt(0)}</span>
                <bdi>{name}</bdi>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <p role="alert">טעינת פרטי הצוות נכשלה. ודאו שהשרת פועל בכתובת <bdi>localhost:8080</bdi> ונסו שוב.</p>
          <button type="button" className="retry" onClick={onRetry}>ניסיון נוסף</button>
        </>
      )}
    </section>
  )
}
