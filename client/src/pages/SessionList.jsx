// Zeigt alle gespeicherten Lern-Sessions als übersichtliche Liste an.
export default function SessionList({ sessions = [], loading = false, error = '' }) {
    return (
        <section className="session-list-section" aria-labelledby="session-list-heading">
            <h2 id="session-list-heading">Alle Lern-Sessions</h2>

            {loading && sessions.length === 0 && (
                <p className="muted">Lern-Sessions werden geladen …</p>
            )}

            {error && (
                <p className="error" role="alert">
                    {error}
                </p>
            )}

            {!loading && !error && sessions.length === 0 && (
                <p className="muted">Noch keine Lern-Sessions vorhanden.</p>
            )}

            {sessions.length > 0 && (
                <ul className="session-list">
                    {sessions.map((session) => (
                        <li key={session.id} className="session-card">
                            <h3 className="session-card-title">{session.title}</h3>
                            <p className="session-card-meta muted">
                                {session.subject} · {session.date} · {session.duration} Min.
                            </p>
                            {session.notes && <p className="session-card-notes">{session.notes}</p>}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
