import { useState } from 'react';

const INITIAL_FORM_STATE = {
    title: '',
    subject: '',
    date: '',
    duration: '',
    notes: '',
};

function validateForm(values) {
    const nextErrors = {};

    if (!values.title.trim()) {
        nextErrors.title = 'Bitte gib einen Titel oder ein Thema ein.';
    }

    if (!values.subject.trim()) {
        nextErrors.subject = 'Bitte gib ein Fach ein.';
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

export default function SessionForm({ onSubmitSession }) {
    const [formData, setFormData] = useState(INITIAL_FORM_STATE);
    const [errors, setErrors] = useState({});
    const [successMessage, setSuccessMessage] = useState('');

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((prev) => ({ ...prev, [name]: value }));
        setSuccessMessage('');

        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: '' }));
        }
    }

    function handleSubmit(event) {
        event.preventDefault();

        const validationErrors = validateForm(formData);
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            setSuccessMessage('');
            return;
        }

        const sessionData = {
            title: formData.title.trim(),
            subject: formData.subject.trim(),
            date: formData.date,
            duration: Number(formData.duration),
            notes: formData.notes.trim(),
        };

        // TODO (Task 2 – „Sessions speichern“): Hier später die Speicherlogik/API einbinden.
        if (typeof onSubmitSession === 'function') {
            onSubmitSession(sessionData);
        }

        setErrors({});
        setFormData(INITIAL_FORM_STATE);
        setSuccessMessage(
            'Formular erfolgreich ausgefüllt. Das Speichern folgt im nächsten Task („Sessions speichern“).'
        );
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
                    <input
                        id="session-subject"
                        name="subject"
                        type="text"
                        value={formData.subject}
                        onChange={handleChange}
                        placeholder="z. B. Mathematik"
                        aria-invalid={Boolean(errors.subject)}
                        aria-describedby={errors.subject ? 'session-subject-error' : undefined}
                        required
                    />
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

                {successMessage && (
                    <p className="session-form-success" role="status">
                        {successMessage}
                    </p>
                )}
            </form>
        </section>
    );
}
