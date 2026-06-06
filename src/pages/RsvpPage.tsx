import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiPublicJson } from '@/api/http';
import { UK, rsvpStatusUk } from '@/locale/uk';
import { ApiError } from '@/types/api-error';

type RsvpContext = {
  eventTitle: string;
  eventStartsAt: string;
  eventEndsAt: string;
  guestName: string;
  currentStatus: string;
  expiresAt: string;
};

export function RsvpPage() {
  const { token = '' } = useParams();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [dietaryNotes, setDietaryNotes] = useState('');

  const { data, isLoading, isError, error: loadErr } = useQuery({
    queryKey: ['rsvp', token],
    queryFn: () => apiPublicJson<RsvpContext>(`/public/rsvp/${encodeURIComponent(token)}`),
    enabled: Boolean(token),
  });

  const submit = useMutation({
    mutationFn: (status: 'ACCEPTED' | 'DECLINED' | 'MAYBE') =>
      apiPublicJson<{ ok: boolean; status: string }>(`/public/rsvp/${encodeURIComponent(token)}`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          dietaryNotes: dietaryNotes.trim() || undefined,
        }),
      }),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['rsvp', token] });
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.rsvp.submitError);
    },
  });

  if (!token) {
    return (
      <section className="page auth-shell">
        <p className="callout-error">{UK.rsvp.invalid}</p>
      </section>
    );
  }

  if (isLoading) {
    return (
      <section className="page auth-shell">
        <div className="auth-card" style={{ maxWidth: 400 }}>
          <p className="muted" style={{ margin: 0 }}>
            {UK.rsvp.loading}
          </p>
        </div>
      </section>
    );
  }

  if (isError || !data) {
    const msg = loadErr instanceof ApiError ? loadErr.body.message : UK.rsvp.notAvailable;
    return (
      <section className="page auth-shell">
        <div className="auth-card" style={{ maxWidth: 440 }}>
          <h1 style={{ marginTop: 0 }}>{UK.rsvp.title}</h1>
          <p className="callout-error">{msg}</p>
          <p className="muted" style={{ marginBottom: 0 }}>
            <Link to="/">{UK.rsvp.backHome}</Link>
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="page auth-shell">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <h1 style={{ marginTop: 0 }}>{UK.rsvp.invited}</h1>
        <p className="page-lead" style={{ marginBottom: '1rem' }}>
          {UK.rsvp.leadPrefix}, <strong>{data.guestName}</strong>, {UK.rsvp.leadMid}{' '}
          <strong>{data.eventTitle}</strong>.
        </p>
        <div
          className="detail-card"
          style={{ marginBottom: '1.25rem', padding: '1rem 1.15rem', boxShadow: 'none' }}
        >
          <p className="muted small" style={{ margin: '0 0 0.35rem' }}>
            {new Date(data.eventStartsAt).toLocaleString()} —{' '}
            {new Date(data.eventEndsAt).toLocaleString()}
          </p>
          <p className="muted small" style={{ margin: 0 }}>
            {UK.rsvp.validUntil} {new Date(data.expiresAt).toLocaleDateString()}.
          </p>
        </div>
        <p style={{ margin: '0 0 1rem' }}>
          {UK.rsvp.current}:{' '}
          <span className="pill" style={{ textTransform: 'none' }}>
            {rsvpStatusUk(data.currentStatus)}
          </span>
        </p>

        {error && <p className="callout-error">{error}</p>}

        <label className="field">
          <span>{UK.rsvp.dietary}</span>
          <textarea rows={3} value={dietaryNotes} onChange={(e) => setDietaryNotes(e.target.value)} />
        </label>

        <div className="rsvp-actions">
          <button type="button" disabled={submit.isPending} onClick={() => submit.mutate('ACCEPTED')}>
            {UK.rsvp.accept}
          </button>
          <button type="button" disabled={submit.isPending} onClick={() => submit.mutate('MAYBE')}>
            {UK.rsvp.maybe}
          </button>
          <button type="button" disabled={submit.isPending} onClick={() => submit.mutate('DECLINED')}>
            {UK.rsvp.decline}
          </button>
        </div>

        <p className="auth-footer" style={{ border: 'none', paddingTop: '1rem', marginTop: '1rem' }}>
          <Link to="/">{UK.rsvp.home}</Link>
        </p>
      </div>
    </section>
  );
}
