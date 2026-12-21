import { useState } from 'react';

const INITIAL_FORM_STATE = {
    title: '',
    subject: '',
    date: '',
    duration: '',
    notes: '',
};

// Vorübergehende Platzhalter, bis die bestehenden Fächer aus Subjects übergeben werden.
const DEFAULT_SUBJECTS = ['Mathematik', 'Informatik', 'Deutsch', 'Englisch'];

function validateForm(values) {
    const nextErrors = {};

    if (!values.title.trim()) {
        nextErrors.title = 'Bitte gib einen Titel oder ein Thema ein.';
    }

    if (!values.subject.trim()) {
        nextErrors.subject = 'Bitte wähle ein Fach aus.';
    }

    if (!values.date) {
        nextErrors.date = 'Bitte wähle ein Datum aus.';
    }

    const durationValue = values.duration.trim();
    const durationNumber = Number(durationValue);

    if (
        !durationValue ||
        !Number.isInteger(durationNumber) ||
        durationNumber < 1
    ) {
        nextErrors.duration = 'Bitte gib eine ganze Zahl von mindestens 1 Minute ein.';
    }

    return nextErrors;
}

export default function SessionForm({
                                        subjects = DEFAULT_SUBJECTS,
                                        onSubmitSession,
                                    }) {
    const [formData, setFormData] = useState(INITIAL_FORM_STATE);
    const [errors, setErrors] = useState({});
    const [feedback, setFeedback] = useState(null);

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((prev) => ({ ...prev, [name]: value }));
        setFeedback(null);

        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: '' }));
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();

        const validationErrors = validateForm(formData);
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            setFeedback(null);
            return;
        }

        const sessionData = {
            title: formData.title.trim(),
            subject: formData.subject.trim(),
            date: formData.date,
            duration: Number(formData.duration),
            notes: formData.notes.trim(),
        };

        setErrors({});

        if (typeof onSubmitSession !== 'function') {
            setFeedback({
                type: 'info',
                text: 'Deine Eingaben sind gültig. Lern-Sessions können aktuell noch nicht gespeichert werden.',
            });
            return;
        }

        try {
            await onSubmitSession(sessionData);
            setFormData(INITIAL_FORM_STATE);
            setFeedback({
                type: 'success',
                text: 'Lern-Session wurde gespeichert.',
            });
        } catch (error) {
            setFeedback({
                type: 'error',
                text:
                    error?.message ||
                    'Die Lern-Session konnte nicht gespeichert werden. Deine Eingaben bleiben erhalten.',
            });
        }
    }

    return (
        <section className="session-form-section" aria-labelledby="session-form-heading">
            <h1 id="session-form-heading">Neue Lern-Session erstellen</h1>

            <form className="session-form" onSubmit={handleSubmit} noValidate>
                <div className="session-form-field">
                    <label htmlFor="session-title">Titel / Thema *</label>
                    <input
                        id="session-title"
                        name="title"
                        type="text"
                        value={formData.title}
                        onChange={handleChange}
                        placeholder="z. B. Quadratische Gleichungen üben"
                        aria-invalid={Boolean(errors.title)}
                        aria-describedby={errors.title ? 'session-title-error' : undefined}
                        required
                    />
                    {errors.title && (
                        <p id="session-title-error" className="session-form-error" role="alert">
                            {errors.title}
                        </p>
                    )}
                </div>

                <div className="session-form-field">
                    <label htmlFor="session-subject">Fach *</label>
                    <select
                        id="session-subject"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        aria-invalid={Boolean(errors.subject)}
                        aria-describedby={errors.subject ? 'session-subject-error' : undefined}
                        required
                    >
                        <option value="">Bitte Fach wählen</option>
                        {subjects.map((subject) => (
                            <option key={subject} value={subject}>
                                {subject}
                            </option>
                        ))}
                    </select>
                    {errors.subject && (
                        <p id="session-subject-error" className="session-form-error" role="alert">
                            {errors.subject}
                        </p>
                    )}
                </div>

                <div className="session-form-row">
                    <div className="session-form-field">
                        <label htmlFor="session-date">Datum *</label>
                        <input
                            id="session-date"
                            name="date"
                            type="date"
                            value={formData.date}
                            onChange={handleChange}
                            aria-invalid={Boolean(errors.date)}
                            aria-describedby={errors.date ? 'session-date-error' : undefined}
                            required
                        />
                        {errors.date && (
                            <p id="session-date-error" className="session-form-error" role="alert">
                                {errors.date}
                            </p>
                        )}
                    </div>

                    <div className="session-form-field">
                        <label htmlFor="session-duration">Dauer (Minuten) *</label>
                        <input
                            id="session-duration"
                            name="duration"
                            type="number"
                            min="1"
                            step="1"
                            value={formData.duration}
                            onChange={handleChange}
                            placeholder="z. B. 45"
                            aria-invalid={Boolean(errors.duration)}
                            aria-describedby={errors.duration ? 'session-duration-error' : undefined}
                            required
                        />
                        {errors.duration && (
                            <p id="session-duration-error" className="session-form-error" role="alert">
                                {errors.duration}
                            </p>
                        )}
                    </div>
                </div>

                <div className="session-form-field">
                    <label htmlFor="session-notes">Notizen (optional)</label>
                    <textarea
                        id="session-notes"
                        name="notes"
                        rows="4"
                        value={formData.notes}
                        onChange={handleChange}
                        placeholder="Kurze Lernziele oder Hinweise..."
                    />
                </div>

                <button type="submit" className="session-form-submit">
                    Lern-Session erstellen
                </button>

                {feedback && (
                    <p
                        className={`session-form-feedback session-form-feedback--${feedback.type}`}
                        role={feedback.type === 'error' ? 'alert' : 'status'}
                    >
                        {feedback.text}
                    </p>
                )}
            </form>
        </section>
    );
}
