import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { UK, eventStatusUk } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { EventRow, EventStatus, EventTypeRow } from '@/types/event';

type Step = 0 | 1 | 2;

export function EventNewPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(0);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventTypeId, setEventTypeId] = useState('');
  const [status, setStatus] = useState<EventStatus>('DRAFT');

  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');

  const [addLocation, setAddLocation] = useState(false);
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('UA');
  const [notes, setNotes] = useState('');

  const { data: types } = useQuery({
    queryKey: ['event-types'],
    queryFn: () => apiJson<EventTypeRow[]>('/events/types'),
  });

  const create = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim() || undefined,
        status,
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        eventTypeId: eventTypeId || undefined,
      };
      if (addLocation) {
        body.location = {
          addressLine: addressLine.trim(),
          city: city.trim(),
          country: country.trim() || 'UA',
          notes: notes.trim() || undefined,
        };
      }
      return apiJson<EventRow>('/events', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    onSuccess: (ev) => {
      navigate(`/events/${ev.id}`, { replace: true });
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.eventNew.createFailed);
    },
  });

  const next = () => {
    setError(null);
    if (step === 0) {
      if (!title.trim()) {
        setError(UK.eventNew.titleRequired);
        return;
      }
      setStep(1);
      return;
    }
    if (step === 1) {
      if (!startAt || !endAt) {
        setError(UK.eventNew.datesRequired);
        return;
      }
      if (new Date(endAt) <= new Date(startAt)) {
        setError(UK.eventNew.endAfterStart);
        return;
      }
      setStep(2);
    }
  };

  const back = () => {
    setError(null);
    if (step > 0) setStep((s) => (s - 1) as Step);
  };

  const submit = () => {
    setError(null);
    if (addLocation) {
      if (!addressLine.trim() || !city.trim()) {
        setError(UK.eventNew.locationRequired);
        return;
      }
    }
    create.mutate();
  };

  return (
    <section className="page">
      <p className="muted">
        <Link to="/events">{UK.eventNew.backEvents}</Link>
      </p>
      <h1>{UK.eventNew.title}</h1>
      <ol className="wizard-steps">
        <li className={step === 0 ? 'active' : ''}>{UK.eventNew.stepBasics}</li>
        <li className={step === 1 ? 'active' : ''}>{UK.eventNew.stepSchedule}</li>
        <li className={step === 2 ? 'active' : ''}>{UK.eventNew.stepLocation}</li>
      </ol>

      {error && <p className="error">{error}</p>}

      {step === 0 && (
        <div className="form">
          <label className="field">
            <span>{UK.eventNew.titleLabel}</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.eventNew.description}</span>
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.eventNew.eventType}</span>
            <select value={eventTypeId} onChange={(e) => setEventTypeId(e.target.value)}>
              <option value="">{UK.eventNew.optional}</option>
              {types?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{UK.eventNew.status}</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as EventStatus)}
            >
              {(['DRAFT', 'PUBLISHED', 'CANCELLED'] as EventStatus[]).map((s) => (
                <option key={s} value={s}>
                  {eventStatusUk(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {step === 1 && (
        <div className="form">
          <label className="field">
            <span>{UK.eventNew.starts}</span>
            <input
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
            />
          </label>
          <label className="field">
            <span>{UK.eventNew.ends}</span>
            <input
              type="datetime-local"
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
            />
          </label>
        </div>
      )}

      {step === 2 && (
        <div className="form">
          <label className="field checkbox-field">
            <input
              type="checkbox"
              checked={addLocation}
              onChange={(e) => setAddLocation(e.target.checked)}
            />
            <span>{UK.eventNew.addVenue}</span>
          </label>
          {addLocation && (
            <>
              <label className="field">
                <span>{UK.eventNew.address}</span>
                <input value={addressLine} onChange={(e) => setAddressLine(e.target.value)} />
              </label>
              <label className="field">
                <span>{UK.eventNew.city}</span>
                <input value={city} onChange={(e) => setCity(e.target.value)} />
              </label>
              <label className="field">
                <span>{UK.eventNew.country}</span>
                <input value={country} onChange={(e) => setCountry(e.target.value)} />
              </label>
              <label className="field">
                <span>{UK.eventNew.notes}</span>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} />
              </label>
            </>
          )}
        </div>
      )}

      <div className="wizard-actions">
        {step > 0 && (
          <button type="button" onClick={back}>
            {UK.eventNew.back}
          </button>
        )}
        {step < 2 && (
          <button type="button" onClick={next}>
            {UK.eventNew.next}
          </button>
        )}
        {step === 2 && (
          <button type="button" disabled={create.isPending} onClick={() => submit()}>
            {create.isPending ? UK.eventNew.creating : UK.eventNew.create}
          </button>
        )}
      </div>
    </section>
  );
}
