import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, apiJson, apiVoid } from '@/api/http';
import { parseApiError } from '@/api/parse-api-error';
import { UK, guestImportIssuesMessage, rsvpStatusUk } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { GuestRow, RsvpStatus } from '@/types/guest';
import type { EventRow } from '@/types/event';

export function EventGuestsPage() {
  const { eventId = '' } = useParams();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [importCsv, setImportCsv] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const { data: ev } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => apiJson<EventRow>(`/events/${eventId}`),
    enabled: Boolean(eventId),
  });

  const { data: guests = [], isLoading } = useQuery({
    queryKey: ['event-guests', eventId],
    queryFn: () => apiJson<GuestRow[]>(`/events/${eventId}/guests`),
    enabled: Boolean(eventId),
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['event-guests', eventId] });

  const createGuest = useMutation({
    mutationFn: () =>
      apiJson<GuestRow>(`/events/${eventId}/guests`, {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
        }),
      }),
    onSuccess: () => {
      setError(null);
      setFullName('');
      setEmail('');
      setPhone('');
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.guests.addFail);
    },
  });

  const importMutation = useMutation({
    mutationFn: () =>
      apiJson<{ created: number; errors: string[]; truncated: boolean }>(
        `/events/${eventId}/guests/import`,
        { method: 'POST', body: JSON.stringify({ csv: importCsv }) },
      ),
    onSuccess: (r) => {
      setError(
        r.errors.length ? guestImportIssuesMessage(r.created, r.errors, r.truncated) : null,
      );
      if (!r.errors.length) setImportCsv('');
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.guests.importFail);
    },
  });

  const patchGuest = useMutation({
    mutationFn: (p: { id: string; body: Record<string, unknown> }) =>
      apiJson<GuestRow>(`/events/${eventId}/guests/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify(p.body),
      }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.guests.saveFail);
    },
  });

  const deleteGuest = useMutation({
    mutationFn: (id: string) => apiVoid(`/events/${eventId}/guests/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.guests.deleteFail);
    },
  });

  const sendInvite = useMutation({
    mutationFn: (guestId: string) =>
      apiJson<{ ok: boolean }>(`/events/${eventId}/guests/${guestId}/invite`, { method: 'POST' }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.guests.inviteFail);
    },
  });

  const inviteAll = useMutation({
    mutationFn: () =>
      apiJson<{ sent: number; errors: string[] }>(`/events/${eventId}/guests/invite-all`, {
        method: 'POST',
      }),
    onSuccess: (r) => {
      setError(r.errors.length ? r.errors.slice(0, 3).join('; ') : null);
      setMessage(UK.guests.inviteAllDone(r.sent));
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.guests.inviteFail);
    },
  });

  const exportGuests = async () => {
    setError(null);
    try {
      const res = await apiFetch(`/events/${eventId}/guests/export`);
      if (!res.ok) {
        const text = await res.text();
        let payload: unknown = null;
        if (text) {
          try {
            payload = JSON.parse(text) as unknown;
          } catch {
            payload = text;
          }
        }
        throw parseApiError(res.status, payload);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `guests-${eventId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof ApiError ? e.body.message : UK.guests.exportFail);
    }
  };

  if (!eventId) return <p className="error">{UK.guests.missingEvent}</p>;

  return (
    <section className="page event-guests">
      <p className="breadcrumb">
        <Link to={`/events/${eventId}`}>
          ← {ev?.title ?? UK.guests.eventFallback}
        </Link>
      </p>
      <h1>{UK.guests.title}</h1>
      <p className="page-lead">{UK.guests.lead}</p>
      {error && <p className="callout-error">{error}</p>}
      {message && <p className="callout-success">{message}</p>}

      <div className="detail-card">
        <h2>{UK.guests.addTitle}</h2>
        <div className="form guest-add-form">
          <label className="field">
            <span>{UK.guests.name}</span>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.guests.email}</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.guests.phone}</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <button
            type="button"
            disabled={createGuest.isPending}
            onClick={() => {
              if (!fullName.trim()) {
                setError(UK.guests.nameRequired);
                return;
              }
              createGuest.mutate();
            }}
          >
            {UK.guests.add}
          </button>
        </div>
      </div>

      <div className="detail-card">
        <h2>{UK.guests.importTitle}</h2>
        <p className="muted small">{UK.guests.importHint}</p>
        <textarea
          className="csv-textarea"
          rows={6}
          value={importCsv}
          placeholder={UK.guests.csvPlaceholder}
          onChange={(e) => setImportCsv(e.target.value)}
        />
        <button type="button" disabled={importMutation.isPending} onClick={() => importMutation.mutate()}>
          {UK.guests.import}
        </button>
      </div>

      <div className="detail-card">
        <h2>{UK.guests.exportTitle}</h2>
        <button type="button" className="btn-secondary" onClick={() => void exportGuests()}>
          {UK.guests.exportCsv}
        </button>
      </div>

      <div className="detail-card">
        <h2>{UK.guests.listTitle}</h2>
        <button
          type="button"
          className="btn-secondary"
          disabled={inviteAll.isPending || guests.length === 0}
          onClick={() => inviteAll.mutate()}
        >
          {inviteAll.isPending ? UK.guests.inviteAllPending : UK.guests.inviteAll}
        </button>
        {isLoading && <p className="muted">{UK.guests.loading}</p>}
        {!isLoading && guests.length === 0 && <p className="muted">{UK.guests.empty}</p>}
        {!isLoading && guests.length > 0 && (
          <div className="guest-table-wrap table-shell">
            <table className="data-table guest-table">
              <thead>
                <tr>
                  <th>{UK.guests.colName}</th>
                  <th>{UK.guests.colEmail}</th>
                  <th>{UK.guests.colRsvp}</th>
                  <th>{UK.guests.colSeat}</th>
                  <th>{UK.guests.colTable}</th>
                  <th>{UK.guests.colInvite}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {guests.map((g) => (
                  <GuestRowEditor
                    key={`${g.id}:${g.seatLabel ?? ''}:${g.tableName ?? ''}:${g.rsvpStatus}`}
                    guest={g}
                    disabled={patchGuest.isPending}
                    onPatch={(body) => patchGuest.mutate({ id: g.id, body })}
                    onInvite={() => sendInvite.mutate(g.id)}
                    onDelete={() => {
                      if (window.confirm(UK.guests.removeConfirm)) deleteGuest.mutate(g.id);
                    }}
                    invitePending={sendInvite.isPending}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function GuestRowEditor({
  guest,
  disabled,
  onPatch,
  onInvite,
  onDelete,
  invitePending,
}: {
  guest: GuestRow;
  disabled: boolean;
  onPatch: (body: Record<string, unknown>) => void;
  onInvite: () => void;
  onDelete: () => void;
  invitePending: boolean;
}) {
  const [seat, setSeat] = useState(guest.seatLabel ?? '');
  const [table, setTable] = useState(guest.tableName ?? '');

  return (
    <tr>
      <td>{guest.fullName}</td>
      <td>{guest.email ?? '—'}</td>
      <td>
        <select
          value={guest.rsvpStatus}
          disabled={disabled}
          onChange={(e) => onPatch({ rsvpStatus: e.target.value as RsvpStatus })}
        >
          {(['INVITED', 'ACCEPTED', 'DECLINED', 'MAYBE'] as const).map((s) => (
            <option key={s} value={s}>
              {rsvpStatusUk(s)}
            </option>
          ))}
        </select>
      </td>
      <td>
        <input
          className="table-input"
          value={seat}
          onChange={(e) => setSeat(e.target.value)}
          onBlur={() => onPatch({ seatLabel: seat.trim() || null })}
        />
      </td>
      <td>
        <input
          className="table-input"
          value={table}
          onChange={(e) => setTable(e.target.value)}
          onBlur={() => onPatch({ tableName: table.trim() || null })}
        />
      </td>
      <td>
        <button type="button" disabled={invitePending || !guest.email} onClick={onInvite}>
          {UK.guests.emailRsvp}
        </button>
      </td>
      <td>
        <button type="button" className="link-button" onClick={onDelete}>
          {UK.guests.removeGuest}
        </button>
      </td>
    </tr>
  );
}
