import Subjects from './pages/Subjects.jsx';
import SessionForm from './pages/SessionForm.jsx';

// Startseite. Neue Seiten als eigene Komponenten in src/pages anlegen.
export default function App() {
    return (
        <main className="container">
            <header>
                <h1>Study Buddy Finder</h1>
                <p className="muted">Team: [TEAM F]</p>
            </header>
            <Subjects />
            <SessionForm />
        </main>
    );
}
