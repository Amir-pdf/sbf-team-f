import { useState } from 'react';

export default function AuthForm({ register, sessionError }) {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const registered = !register && new URLSearchParams(window.location.search).has('registered');

    async function handleSubmit(event) {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        setError('');
        setBusy(true);
        try {
            const response = await fetch(register ? '/api/auth/register' : '/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                setError((await response.json()).error);
                return;
            }
            window.location.replace(register ? '/login?registered' : '/');
        } catch {
            setError('Server nicht erreichbar. Bitte versuche es erneut.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="auth-card">
            <h1>{register ? 'Konto erstellen' : 'Anmelden'}</h1>
            {registered && !error && <p role="status">Konto erstellt. Du kannst dich jetzt anmelden.</p>}
            <form method="post" onSubmit={handleSubmit}>
                {register && (
                    <label>
                        Name
                        <input name="name" autoComplete="name" required />
                    </label>
                )}
                <label>
                    E-Mail-Adresse
                    <input type="email" name="email" autoComplete="username" required />
                </label>
                <label>
                    Passwort
                    <input type="password" name="password" required
                           autoComplete={register ? 'new-password' : 'current-password'} />
                </label>
                {(error || sessionError) && <p className="error" role="alert">{error || sessionError}</p>}
                <button className="account-action" disabled={busy}>
                    {busy ? 'Bitte warten …' : register ? 'Registrieren' : 'Anmelden'}
                </button>
            </form>
            <p className="auth-switch">
                {register ? 'Schon registriert? ' : 'Noch kein Konto? '}
                <a href={register ? '/login' : '/register'}>
                    {register ? 'Anmelden' : 'Konto erstellen'}
                </a>
            </p>
        </section>
    );
}
