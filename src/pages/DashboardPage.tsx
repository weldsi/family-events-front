import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { ProfileCard } from '@/components/ui/ProfileCard';
import { meToAuthUser, hasCapability } from '@/lib/me-mapper';
import { UK, eventStatusUk, rsvpStatusUk } from '@/locale/uk';
import type { GuestInvitationRow } from '@/types/guest-invitation';
import type { MeProfile } from '@/types/me';
import type { EventsHistoryResponse, SavedServiceRow } from '@/types/saved-service';
import type { EventRow } from '@/types/event';
import { useAuthStore } from '@/stores/auth-store';

export function DashboardPage() {
  const cached = useAuthStore((s) => s.user);
  const syncAuthUser = useAuthStore((s) => s.syncAuthUser);
  const canOrganize = hasCapability(cached, 'ORGANIZER');
  const canGuest = hasCapability(cached, 'GUEST');

  const { data, isLoading, error } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const profile = await apiJson<MeProfile>('/users/me');
      syncAuthUser(meToAuthUser(profile));
      return profile;
    },
  });

  const { data: myEvents = [] } = useQuery({
    queryKey: ['dashboard-events'],
    queryFn: () => apiJson<EventRow[]>('/events?period=upcoming'),
    enabled: canOrganize && cached?.activeContext === 'personal',
  });

  const { data: invitations = [] } = useQuery({
    queryKey: ['guest-invitations-preview'],
    queryFn: () => apiJson<GuestInvitationRow[]>('/guests/me/invitations'),
    enabled: canGuest && cached?.activeContext === 'personal',
  });

  const { data: history } = useQuery({
    queryKey: ['events-history'],
    queryFn: () => apiJson<EventsHistoryResponse>('/users/me/events/history?limit=5'),
    enabled: !!cached && cached.activeContext === 'personal',
  });

  const { data: savedServices = [] } = useQuery({
    queryKey: ['saved-services'],
    queryFn: () => apiJson<SavedServiceRow[]>('/users/me/saved-services'),
    enabled: cached?.activeContext === 'personal',
  });

  const previewEvents = myEvents.slice(0, 3);
  const previewInvites = invitations.slice(0, 3);

  return (
    <section className="page dashboard-page">
      <h1>{UK.dashboard.title}</h1>

      {isLoading && !data && <p className="muted">{UK.dashboard.loading}</p>}
      {error && <p className="error">{UK.dashboard.loadError}</p>}

      {data && (
        <>
          <ProfileCard profile={data} />

          {cached?.activeContext === 'personal' && (
            <div className="dashboard-grid">
              {canOrganize && (
                <div className="detail-card dashboard-panel">
                  <div className="dashboard-panel__head">
                    <h2>{UK.dashboard.organizing}</h2>
                    <Link to="/events/new" className="button-link btn-sm">
                      {UK.dashboard.createEvent}
                    </Link>
                  </div>
                  {previewEvents.length === 0 ? (
                    <p className="muted">{UK.dashboard.noOrganizing}</p>
                  ) : (
                    <ul className="event-cards">
                      {previewEvents.map((ev) => (
                        <li key={ev.id} className="event-card">
                          <Link to={`/events/${ev.id}`}>
                            <strong>{ev.title}</strong>
                          </Link>
                          <p className="muted small">
                            {new Date(ev.startAt).toLocaleDateString('uk-UA')} ·{' '}
                            {eventStatusUk(ev.status)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link to="/events" className="dashboard-panel__more">
                    {UK.dashboard.allEvents}
                  </Link>
                </div>
              )}

              {canGuest && (
                <div className="detail-card dashboard-panel">
                  <h2>{UK.dashboard.invitations}</h2>
                  {previewInvites.length === 0 ? (
                    <p className="muted">{UK.dashboard.noInvitations}</p>
                  ) : (
                    <ul className="event-cards">
                      {previewInvites.map((inv) => (
                        <li key={inv.guestId} className="event-card">
                          <Link to={`/events/${inv.eventId}`}>
                            <strong>{inv.eventTitle}</strong>
                          </Link>
                          <p className="muted small">RSVP: {rsvpStatusUk(inv.rsvpStatus)}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link to="/invitations" className="dashboard-panel__more">
                    {UK.dashboard.allInvitations}
                  </Link>
                </div>
              )}
            </div>
          )}

          {cached?.activeContext === 'business' && (
            <div className="detail-card dashboard-panel">
              <h2>{UK.nav.contextBusiness}</h2>
              <p className="muted">{UK.settings.activateVendorLead}</p>
              <div className="hero-actions">
                <Link to="/vendor/bookings" className="button-link">
                  {UK.nav.incomingBookings}
                </Link>
                <Link to="/vendor/services" className="button-link btn-secondary">
                  {UK.nav.services}
                </Link>
              </div>
            </div>
          )}

          {savedServices.length > 0 && cached?.activeContext === 'personal' && (
            <div className="detail-card dashboard-panel">
              <h2>{UK.dashboard.savedServices}</h2>
              <ul className="event-cards">
                {savedServices.map((row) => (
                  <li key={row.id} className="event-card">
                    <Link to={`/catalog/${row.service.id}`}>
                      <strong>{row.service.title}</strong>
                    </Link>
                    <p className="muted small">{row.service.category.name}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {history && history.items.length > 0 && cached?.activeContext === 'personal' && (
            <div className="detail-card dashboard-panel">
              <h2>{UK.dashboard.pastEvents}</h2>
              <ul className="event-cards">
                {history.items.map((item) => (
                  <li key={item.event.id} className="event-card">
                    <Link to={`/events/${item.event.id}`}>
                      <strong>{item.event.title}</strong>
                    </Link>
                    <p className="muted small">
                      {new Date(item.event.endAt).toLocaleDateString('uk-UA')} ·{' '}
                      {eventStatusUk(item.event.status)}
                      {item.kind === 'invited' && ` · RSVP: ${rsvpStatusUk(item.rsvpStatus)}`}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
