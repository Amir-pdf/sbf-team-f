import { useEffect, useState } from 'react';
import AuthForm from './pages/AuthForm.jsx';
import Subjects from './pages/Subjects.jsx';
import SessionForm from './pages/SessionForm.jsx';

export default function App() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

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
            <SessionForm />
        </main>
    );
}
