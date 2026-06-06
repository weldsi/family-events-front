import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { BookingRow } from '@/types/booking';
import type { EventRow } from '@/types/event';
import type { ServiceCatalogItem } from '@/types/service-catalog';

export function BookingNewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const serviceId = searchParams.get('serviceId') ?? '';
  const packageIdParam = searchParams.get('packageId') ?? '';
  const eventIdParam = searchParams.get('eventId') ?? '';

  const [eventId, setEventId] = useState(eventIdParam);
  const [packageId, setPackageId] = useState(packageIdParam);
  const [scheduledAt, setScheduledAt] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: events } = useQuery({
    queryKey: ['events'],
    queryFn: () => apiJson<EventRow[]>('/events'),
  });

  const { data: service, isError: serviceErr } = useQuery({
    queryKey: ['service-public', serviceId],
    queryFn: () => apiJson<ServiceCatalogItem>(`/services/${serviceId}`),
    enabled: Boolean(serviceId),
  });

  const selectedEvent = useMemo(
    () => events?.find((e) => e.id === eventId),
    [events, eventId],
  );

  const create = useMutation({
    mutationFn: () =>
      apiJson<BookingRow>('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          eventId,
          serviceId,
          packageId,
          scheduledAt: new Date(scheduledAt).toISOString(),
          note: note.trim() || undefined,
        }),
      }),
    onSuccess: (b) => {
      void queryClient.invalidateQueries({ queryKey: ['bookings-organizer'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings-vendor'] });
      navigate(`/bookings/${b.id}`, { replace: true });
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.bookings.createFailed);
    },
  });

  const submit = () => {
    setError(null);
    if (!serviceId || !packageId || !eventId || !scheduledAt) {
      setError(UK.bookings.requiredFields);
      return;
    }
    const pkg = service?.packages.find((p) => p.id === packageId);
    if (pkg && selectedEvent) {
      const start = new Date(scheduledAt).getTime();
      const end = start + pkg.durationMinutes * 60_000;
      const ev0 = new Date(selectedEvent.startAt).getTime();
      const ev1 = new Date(selectedEvent.endAt).getTime();
      if (start < ev0 || end > ev1) {
        setError(UK.bookings.outsideEventWindow);
        return;
      }
    }
    create.mutate();
  };

  if (!serviceId) {
    return (
      <section className="page">
        <h1>{UK.bookings.newTitle}</h1>
        <p className="error">{UK.bookings.missingService}</p>
        <p>
          <Link to="/catalog">{UK.nav.catalog}</Link>
        </p>
      </section>
    );
  }

  if (serviceErr || !service) {
    return (
      <section className="page">
        <h1>{UK.bookings.newTitle}</h1>
        <p className="error">{UK.bookings.loadServiceError}</p>
        <Link to="/catalog">{UK.serviceDetail.backCatalog}</Link>
      </section>
    );
  }

  return (
    <section className="page">
      <p className="muted">
        <Link to={`/catalog/${serviceId}`}>← {service.title}</Link>
      </p>
      <h1>{UK.bookings.requestTitle}</h1>
      <p className="muted">{UK.bookings.requestLead}</p>
      {error && <p className="error">{error}</p>}

      <div className="form wide-form">
        <label className="field">
          <span>{UK.bookings.eventLabel}</span>
          <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
            <option value="">{UK.bookings.selectEvent}</option>
            {events?.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title} ({new Date(e.startAt).toLocaleDateString('uk-UA')})
              </option>
            ))}
          </select>
        </label>
        {selectedEvent && (
          <p className="muted small">
            {UK.bookings.eventWindow}: {new Date(selectedEvent.startAt).toLocaleString('uk-UA')} —{' '}
            {new Date(selectedEvent.endAt).toLocaleString('uk-UA')}
          </p>
        )}

        <label className="field">
          <span>{UK.bookings.packageLabel}</span>
          <select value={packageId} onChange={(e) => setPackageId(e.target.value)}>
            <option value="">{UK.bookings.selectPackage}</option>
            {service.packages.map((p) => (
              <option key={p.id} value={p.id}>
                {UK.bookings.packageOption(
                  p.name,
                  Number(p.price).toLocaleString('uk-UA'),
                  p.durationMinutes,
                )}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>{UK.bookings.serviceStart}</span>
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
        </label>

        <label className="field">
          <span>{UK.bookings.noteToVendor}</span>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>

        <button type="button" disabled={create.isPending} onClick={() => submit()}>
          {create.isPending ? UK.bookings.submitting : UK.bookings.submitRequest}
        </button>
      </div>
    </section>
  );
}
