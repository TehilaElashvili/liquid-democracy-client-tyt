export default function Dashboard({ team, loading, onRetry }) {
  return (
    <section className="team">
      <h2>הצוות שלנו{team && <> · <bdi>{team.name}</bdi></>}</h2>
      {loading ? (
        <p role="status">טוענים את פרטי הצוות…</p>
      ) : team ? (
        <>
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
          <button type="button" className="secondary" onClick={onRetry}>ניסיון נוסף</button>
        </>
      )}
    </section>
  )
}
