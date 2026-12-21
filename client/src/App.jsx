import { useEffect, useState } from 'react';
import AuthForm from './pages/AuthForm.jsx';
import Subjects from './pages/Subjects.jsx';
import SessionForm from './pages/SessionForm.jsx';
import SessionList from './pages/SessionList.jsx';

export default function App() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [sessions, setSessions] = useState([]);
    const [sessionsLoading, setSessionsLoading] = useState(false);
    const [sessionsError, setSessionsError] = useState('');

    useEffect(() => {
        async function checkSession() {
            try {
                const response = await fetch('/api/auth/session');
                if (!response.ok) throw new Error();
                setProfile(await response.json());
                setError('');
            } catch {
                setProfile(null);
                setError('Anmeldestatus konnte nicht geladen werden.');
            } finally {
                setLoading(false);
            }
        }

        checkSession();
        // Auch nach dem Wechsel zwischen Tabs die Anmeldung prüfen.
        window.addEventListener('focus', checkSession);
        return () => window.removeEventListener('focus', checkSession);
    }, []);

    async function loadSessions() {
        setSessionsLoading(true);
        setSessionsError('');
        try {
            const res = await fetch('/api/sessions');
            if (res.status === 401) return window.location.replace('/login');
            if (!res.ok) throw new Error();
            setSessions(await res.json());
        } catch {
            setSessionsError('Lern-Sessions konnten nicht geladen werden.');
        } finally {
            setSessionsLoading(false);
        }
    }

    useEffect(() => {
        if (profile?.id) {
            loadSessions();
        }
    }, [profile?.id]);

    async function handleCreateSession(sessionData) {
        let res;
        try {
            res = await fetch('/api/sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(sessionData),
            });
        } catch {
            throw new Error(
                'Verbindung zum Server fehlgeschlagen. Deine Eingaben bleiben erhalten.'
            );
        }

        if (res.status === 401) {
            window.location.replace('/login');
            throw new Error('Bitte melde dich zuerst an.');
        }

        if (!res.ok) {
            let message =
                'Die Lern-Session konnte nicht gespeichert werden. Deine Eingaben bleiben erhalten.';
            try {
                const data = await res.json();
                if (data?.error) message = data.error;
            } catch {
                // Antwort ist kein JSON – Standard-Fehlermeldung behalten.
            }
            throw new Error(message);
        }

        const created = await res.json();
        await loadSessions();
        return created;
    }

    async function logout() {
        try {
            const response = await fetch('/api/auth/logout', { method: 'POST' });
            if (!response.ok) throw new Error();
            window.location.replace('/login');
        } catch {
            setError('Abmelden fehlgeschlagen. Versuche es erneut.');
        }
    }

    if (loading) return null;

    if (!profile) {
        return (
            <main className="auth-page">
                <AuthForm register={window.location.pathname === '/register'} sessionError={error} />
            </main>
        );
    }

    return (
        <main className="container">
            <header className="account-nav">
                <span>{profile.name}</span>
                <button type="button" onClick={logout}>Abmelden</button>
            </header>
            {error && <p className="error" role="alert">{error}</p>}
            <Subjects />
            <SessionForm onSubmitSession={handleCreateSession} />
            <SessionList
                sessions={sessions}
                loading={sessionsLoading}
                error={sessionsError}
            />
        </main>
    );
}
