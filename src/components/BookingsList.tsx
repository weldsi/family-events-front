import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { UK, bookingStatusUk } from '@/locale/uk';
import type { BookingRow } from '@/types/booking';

type BookingsListProps = {
  queryKey: string[];
  endpoint: string;
  title: string;
  emptyText: string;
  subtitleLink: { to: string; label: string };
  renderMeta: (booking: BookingRow) => string;
};

export function BookingsList({
  queryKey,
  endpoint,
  title,
  emptyText,
  subtitleLink,
  renderMeta,
}: BookingsListProps) {
  const { data, isLoading, error } = useQuery({
    queryKey,
    queryFn: () => apiJson<BookingRow[]>(endpoint),
  });

  return (
    <section className="page">
      <h1>{title}</h1>
      <p className="muted">
        <Link to={subtitleLink.to}>{subtitleLink.label}</Link>
      </p>

      {isLoading && <p>{UK.common.loading}</p>}
      {error && <p className="error">{UK.bookings.loadError}</p>}
      {data && data.length === 0 && <p className="muted">{emptyText}</p>}
      {data && data.length > 0 && (
        <ul className="event-cards">
          {data.map((b) => (
            <li key={b.id} className="event-card">
              <Link to={`/bookings/${b.id}`}>
                <strong>{b.service.title}</strong>
              </Link>
              <p className="muted small">{renderMeta(b)}</p>
              <span className={`pill pill-${b.status.toLowerCase().replace(/_/g, '-')}`}>
                {bookingStatusUk(b.status)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
