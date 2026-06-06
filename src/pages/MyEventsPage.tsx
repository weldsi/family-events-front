import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { GuestRsvpActions } from '@/components/GuestRsvpActions';
import { UK, eventStatusUk, rsvpStatusUk } from '@/locale/uk';
import type { GuestInvitationRow } from '@/types/guest-invitation';

export function MyEventsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['guest-invitations'],
    queryFn: () => apiJson<GuestInvitationRow[]>('/guests/me/invitations'),
  });

  return (
    <section className="page">
      <p className="breadcrumb">
        <Link to="/dashboard">← {UK.dashboard.title}</Link>
      </p>
      <h1>{UK.myEvents.title}</h1>
      <p className="page-lead">{UK.myEvents.lead}</p>

      {isLoading && <p className="muted">{UK.common.loading}</p>}
      {isError && <p className="error">{UK.myEvents.loadError}</p>}

      {!isLoading && !isError && (data?.length ?? 0) === 0 && (
        <p className="muted">{UK.myEvents.empty}</p>
      )}

      {data && data.length > 0 && (
        <ul className="event-list">
          {data.map((inv) => (
            <li key={inv.guestId} className="event-card">
              <div className="event-card__head">
                <h2>
                  <Link to={`/events/${inv.eventId}`}>{inv.eventTitle}</Link>
                </h2>
                <span className={`pill pill-${inv.eventStatus.toLowerCase()}`}>
                  {eventStatusUk(inv.eventStatus)}
                </span>
              </div>
              <p className="muted small">
                {new Date(inv.eventStartsAt).toLocaleString()} —{' '}
                {new Date(inv.eventEndsAt).toLocaleString()}
              </p>
              <p className="muted small">
                {UK.myEvents.rsvpLabel}: {rsvpStatusUk(inv.rsvpStatus)}
              </p>
              <GuestRsvpActions
                guestId={inv.guestId}
                rsvpStatus={inv.rsvpStatus}
                inviteExpiresAt={inv.inviteExpiresAt}
                dietaryNotesDefault={inv.dietaryNotes ?? ''}
                showStatus={false}
              />
              <p className="small" style={{ marginTop: '0.75rem' }}>
                <Link to={`/events/${inv.eventId}`}>{UK.myEvents.viewDetails}</Link>
                {(inv.rsvpStatus === 'ACCEPTED' || inv.rsvpStatus === 'MAYBE') && (
                  <>
                    {' · '}
                    <Link to={`/events/${inv.eventId}/chat`}>{UK.myEvents.openChat}</Link>
                  </>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
