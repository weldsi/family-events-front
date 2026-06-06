import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { UK, eventStatusUk } from '@/locale/uk';
import { EVENT_STATUSES, type EventRow, type EventStatus } from '@/types/event';
import { useAuthStore } from '@/stores/auth-store';

export function EventsListPage() {
  const role = useAuthStore((s) => s.user?.role);
  const [status, setStatus] = useState<EventStatus | ''>('');
  const [period, setPeriod] = useState<'upcoming' | 'past' | ''>('upcoming');
  const [search, setSearch] = useState('');
  const [searchDraft, setSearchDraft] = useState('');

  const isOrganizer = role === 'ORGANIZER';

  const queryString = useMemo(() => {
    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    if (period) qs.set('period', period);
    if (search.trim()) qs.set('search', search.trim());
    const s = qs.toString();
    return s ? `?${s}` : '';
  }, [status, period, search]);

  const { data, isLoading, error } = useQuery({
    queryKey: ['events', status, period, search],
    queryFn: () => apiJson<EventRow[]>(`/events${queryString}`),
    enabled: isOrganizer,
  });

  if (role === 'GUEST') {
    return <Navigate to="/invitations" replace />;
  }

  return (
    <section className="page">
      <div className="page-toolbar">
        <h1>{UK.events.title}</h1>
        {isOrganizer && (
          <Link to="/events/new" className="button-link">
            {UK.events.newEvent}
          </Link>
        )}
      </div>

      {!isOrganizer && <p className="muted">{UK.events.noAccess}</p>}

      {isOrganizer && (
        <>
          <div className="filters-row">
            <div className="tab-row">
              <button
                type="button"
                className={period === 'upcoming' ? 'tab active' : 'tab'}
                onClick={() => setPeriod('upcoming')}
              >
                {UK.events.tabUpcoming}
              </button>
              <button
                type="button"
                className={period === 'past' ? 'tab active' : 'tab'}
                onClick={() => setPeriod('past')}
              >
                {UK.events.tabPast}
              </button>
            </div>
            <label className="field inline-field">
              <span>{UK.events.status}</span>
              <select
                value={status}
                onChange={(e) => setStatus((e.target.value || '') as EventStatus | '')}
              >
                <option value="">{UK.events.all}</option>
                {EVENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {eventStatusUk(s)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field inline-field flex-grow">
              <span>{UK.events.search}</span>
              <input
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder={UK.events.searchPlaceholder}
              />
            </label>
            <button
              type="button"
              className="align-end btn-secondary"
              onClick={() => setSearch(searchDraft)}
            >
              {UK.events.applyFilters}
            </button>
          </div>

          {isLoading && <p className="muted">{UK.common.loading}</p>}
          {error && <p className="error">{UK.events.loadError}</p>}
          {data && data.length === 0 && <p className="muted">{UK.events.empty}</p>}
          {data && data.length > 0 && (
            <ul className="event-cards">
              {data.map((ev) => (
                <li key={ev.id} className="event-card">
                  <Link to={`/events/${ev.id}`}>
                    <strong>{ev.title}</strong>
                  </Link>
                  <div className="event-meta">
                    <span className={`pill pill-${ev.status.toLowerCase()}`}>
                      {eventStatusUk(ev.status)}
                    </span>
                    <span>
                      {new Date(ev.startAt).toLocaleString()} —{' '}
                      {new Date(ev.endAt).toLocaleString()}
                    </span>
                  </div>
                  {ev.eventType && <p className="muted small">{ev.eventType.name}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
