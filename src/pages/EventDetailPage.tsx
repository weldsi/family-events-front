import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiJson, apiVoid } from '@/api/http';
import { GuestRsvpActions } from '@/components/GuestRsvpActions';
import { UK, eventStatusUk, bookingStatusUk } from '@/locale/uk';
import { useAuthStore } from '@/stores/auth-store';
import { ApiError } from '@/types/api-error';
import { EVENT_STATUSES, type EventRow, type EventStatus } from '@/types/event';
import type { GuestInvitationRow } from '@/types/guest-invitation';
import type { BookingRow } from '@/types/booking';

export function EventDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const isGuest = role === 'GUEST';
  const [error, setError] = useState<string | null>(null);

  const {
    data: ev,
    isLoading,
    isError,
    error: loadError,
  } = useQuery({
    queryKey: ['event', id],
    queryFn: () => apiJson<EventRow>(`/events/${id}`),
    enabled: Boolean(id),
  });

  const { data: guestInvitations } = useQuery({
    queryKey: ['guest-invitations'],
    queryFn: () => apiJson<GuestInvitationRow[]>('/guests/me/invitations'),
    enabled: isGuest,
  });

  const myInvitation = guestInvitations?.find((inv) => inv.eventId === id);

  const { data: eventBookings = [] } = useQuery({
    queryKey: ['event-bookings', id],
    queryFn: () => apiJson<BookingRow[]>(`/bookings/event/${id}`),
    enabled: Boolean(id) && !isGuest,
  });

  const canGuestChat =
    isGuest &&
    myInvitation &&
    (myInvitation.rsvpStatus === 'ACCEPTED' || myInvitation.rsvpStatus === 'MAYBE');

  const patch = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiJson<EventRow>(`/events/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['event', id] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.eventDetail.updateFailed);
    },
  });

  const remove = useMutation({
    mutationFn: () => apiVoid(`/events/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      navigate('/events', { replace: true });
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.eventDetail.deleteFailed);
    },
  });

  if (isLoading) {
    return (
      <section className="page event-detail">
        <p className="breadcrumb">
          <Link to={isGuest ? '/my-events' : '/events'}>
            {isGuest ? UK.myEvents.backToList : UK.events.backToList}
          </Link>
        </p>
        <h1>{UK.eventDetail.title}</h1>
        <p className="muted">{UK.common.loading}</p>
      </section>
    );
  }

  if (isError || !ev) {
    const msg =
      loadError instanceof ApiError ? loadError.body.message : UK.eventDetail.notFound;
    return (
      <section className="page event-detail">
        <p className="breadcrumb">
          <Link to={isGuest ? '/my-events' : '/events'}>
            {isGuest ? UK.myEvents.backToList : UK.events.backToList}
          </Link>
        </p>
        <h1>{UK.eventDetail.title}</h1>
        <p className="callout-error">{msg}</p>
      </section>
    );
  }

  return (
    <section className="page event-detail">
      <p className="breadcrumb">
        <Link to={isGuest ? '/my-events' : '/events'}>
          {isGuest ? UK.myEvents.backToList : UK.events.backToList}
        </Link>
      </p>
      <div className="page-toolbar">
        <h1>{ev.title}</h1>
        <span className={`pill pill-${ev.status.toLowerCase()}`}>
          {eventStatusUk(ev.status)}
        </span>
      </div>

      {error && <p className="callout-error">{error}</p>}

      <div className="detail-card">
        <p>
          <strong>{UK.eventDetail.when}:</strong> {new Date(ev.startAt).toLocaleString()} —{' '}
          {new Date(ev.endAt).toLocaleString()}
        </p>
        {ev.eventType && (
          <p>
            <strong>{UK.eventDetail.type}:</strong> {ev.eventType.name}
          </p>
        )}
        {ev.description && (
          <p>
            <strong>{UK.eventDetail.description}:</strong> {ev.description}
          </p>
        )}
        {ev.location && (
          <p>
            <strong>{UK.eventDetail.venue}:</strong> {ev.location.addressLine}, {ev.location.city}
            {ev.location.country ? `, ${ev.location.country}` : ''}
            {ev.location.notes ? ` — ${ev.location.notes}` : ''}
          </p>
        )}
      </div>

      {isGuest && myInvitation && (
        <div className="detail-card">
          <h2>{UK.eventDetail.guestInviteTitle}</h2>
          <GuestRsvpActions
            guestId={myInvitation.guestId}
            rsvpStatus={myInvitation.rsvpStatus}
            inviteExpiresAt={myInvitation.inviteExpiresAt}
            dietaryNotesDefault={myInvitation.dietaryNotes ?? ''}
          />
          {canGuestChat && (
            <p className="module-links" style={{ marginTop: '1rem' }}>
              <Link to={`/events/${id}/chat`}>{UK.eventDetail.guestChatLink}</Link>
            </p>
          )}
        </div>
      )}

      {!isGuest && (
        <>
          <div className="detail-card">
            <h2>{UK.eventDetail.statusTitle}</h2>
            <label className="field inline-field">
              <select
                value={ev.status}
                onChange={(e) =>
                  patch.mutate({ status: e.target.value as EventStatus })
                }
                disabled={patch.isPending}
              >
                {EVENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {eventStatusUk(s)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <EventEditDetailsForm
            key={`${ev.id}-${ev.updatedAt}`}
            event={ev}
            isPending={patch.isPending}
            onValidationError={setError}
            onSave={(body) => {
              setError(null);
              patch.mutate(body);
            }}
          />

          <EventLocationEditForm
            key={`loc-${ev.id}-${ev.location?.addressLine ?? ''}`}
            event={ev}
            isPending={patch.isPending}
            onSave={(location) => {
              setError(null);
              patch.mutate({ location });
            }}
          />

          <div className="detail-card">
            <h2>{UK.eventDetail.bookingsTitle}</h2>
            {eventBookings.length === 0 && <p className="muted">{UK.eventDetail.noBookings}</p>}
            {eventBookings.length > 0 && (
              <ul className="event-list">
                {eventBookings.map((bk) => (
                  <li key={bk.id}>
                    <Link to={`/bookings/${bk.id}`}>
                      {bk.service.title} — {bookingStatusUk(bk.status)}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="detail-card">
            <h2>{UK.eventDetail.modulesTitle}</h2>
            <div className="module-links">
              <Link to={`/events/${id}/planning`}>{UK.eventDetail.planningLink}</Link>
              <Link to={`/events/${id}/guests`}>{UK.eventDetail.guestsLink}</Link>
              <Link to={`/events/${id}/budget`}>{UK.eventDetail.budgetLink}</Link>
              <Link to={`/events/${id}/chat`}>{UK.eventDetail.chatLink}</Link>
            </div>
          </div>

          <div className="danger-zone">
            <button
              type="button"
              className="danger"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(UK.eventDetail.deleteConfirm)) remove.mutate();
              }}
            >
              {remove.isPending ? UK.eventDetail.deleting : UK.eventDetail.delete}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = d.getFullYear();
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const h = pad(d.getHours());
  const min = pad(d.getMinutes());
  return `${y}-${m}-${day}T${h}:${min}`;
}

function EventEditDetailsForm({
  event,
  onSave,
  isPending,
  onValidationError,
}: {
  event: EventRow;
  onSave: (body: {
    title: string;
    description: string;
    startAt: string;
    endAt: string;
  }) => void;
  isPending: boolean;
  onValidationError: (message: string) => void;
}) {
  const [editTitle, setEditTitle] = useState(event.title);
  const [editDescription, setEditDescription] = useState(event.description ?? '');
  const [editStart, setEditStart] = useState(() => toLocalInput(event.startAt));
  const [editEnd, setEditEnd] = useState(() => toLocalInput(event.endAt));

  const save = () => {
    if (!editStart || !editEnd) {
      onValidationError(UK.eventDetail.startEndRequired);
      return;
    }
    if (new Date(editEnd) <= new Date(editStart)) {
      onValidationError(UK.eventDetail.endAfterStart);
      return;
    }
    onSave({
      title: editTitle.trim(),
      description: editDescription.trim(),
      startAt: new Date(editStart).toISOString(),
      endAt: new Date(editEnd).toISOString(),
    });
  };

  return (
    <div className="detail-card">
      <h2>{UK.eventDetail.editTitle}</h2>
      <div className="form">
        <label className="field">
          <span>{UK.eventDetail.titleLabel}</span>
          <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
        </label>
        <label className="field">
          <span>{UK.eventDetail.description}</span>
          <textarea
            rows={3}
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
          />
        </label>
        <label className="field">
          <span>{UK.eventDetail.starts}</span>
          <input
            type="datetime-local"
            value={editStart}
            onChange={(e) => setEditStart(e.target.value)}
          />
        </label>
        <label className="field">
          <span>{UK.eventDetail.ends}</span>
          <input
            type="datetime-local"
            value={editEnd}
            onChange={(e) => setEditEnd(e.target.value)}
          />
        </label>
        <button type="button" disabled={isPending} onClick={() => save()}>
          {isPending ? UK.eventDetail.saving : UK.eventDetail.saveDetails}
        </button>
      </div>
    </div>
  );
}

function EventLocationEditForm({
  event,
  onSave,
  isPending,
}: {
  event: EventRow;
  onSave: (location: {
    addressLine: string;
    city: string;
    country?: string;
    notes?: string;
  }) => void;
  isPending: boolean;
}) {
  const [addressLine, setAddressLine] = useState(event.location?.addressLine ?? '');
  const [city, setCity] = useState(event.location?.city ?? '');
  const [country, setCountry] = useState(event.location?.country ?? 'UA');
  const [notes, setNotes] = useState(event.location?.notes ?? '');

  return (
    <div className="detail-card">
      <h2>{UK.eventDetail.editVenueTitle}</h2>
      <div className="form">
        <label className="field">
          <span>{UK.eventDetail.addressLine}</span>
          <input value={addressLine} onChange={(e) => setAddressLine(e.target.value)} />
        </label>
        <label className="field">
          <span>{UK.eventDetail.city}</span>
          <input value={city} onChange={(e) => setCity(e.target.value)} />
        </label>
        <label className="field">
          <span>{UK.eventDetail.country}</span>
          <input value={country} onChange={(e) => setCountry(e.target.value)} />
        </label>
        <label className="field">
          <span>{UK.eventDetail.venueNotes}</span>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            onSave({
              addressLine: addressLine.trim(),
              city: city.trim(),
              country: country.trim() || undefined,
              notes: notes.trim() || undefined,
            })
          }
        >
          {isPending ? UK.eventDetail.saving : UK.eventDetail.saveVenue}
        </button>
      </div>
    </div>
  );
}
