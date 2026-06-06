import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { UK, bookingStatusUk } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { BookingRow } from '@/types/booking';
import type { PaymentRow } from '@/types/saved-service';
import { useAuthStore } from '@/stores/auth-store';

export function BookingDetailPage() {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const [error, setError] = useState<string | null>(null);
  const [payMessage, setPayMessage] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [cancelNote, setCancelNote] = useState('');

  const { data: b, isLoading, isError, error: loadErr } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => apiJson<BookingRow>(`/bookings/${id}`),
    enabled: Boolean(id),
  });

  const { data: payment } = useQuery({
    queryKey: ['booking-payment', id],
    queryFn: () => apiJson<PaymentRow | null>(`/bookings/${id}/payment`),
    enabled: Boolean(id),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['booking', id] });
    void queryClient.invalidateQueries({ queryKey: ['booking-payment', id] });
    void queryClient.invalidateQueries({ queryKey: ['bookings-organizer'] });
    void queryClient.invalidateQueries({ queryKey: ['bookings-vendor'] });
  };

  const vendorPatch = useMutation({
    mutationFn: (body: { status: 'CONFIRMED' | 'REJECTED'; declineReason?: string }) =>
      apiJson<BookingRow>(`/bookings/${id}/vendor`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.bookings.updateFailed);
    },
  });

  const mockPay = useMutation({
    mutationFn: () => apiJson<PaymentRow>(`/bookings/${id}/pay`, { method: 'POST' }),
    onSuccess: () => {
      setError(null);
      setPayMessage(UK.bookings.paySuccess);
      invalidate();
    },
    onError: (e) => {
      setPayMessage(null);
      setError(e instanceof ApiError ? e.body.message : UK.bookings.payFailed);
    },
  });

  const organizerCancel = useMutation({
    mutationFn: () =>
      apiJson<BookingRow>(`/bookings/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ note: cancelNote.trim() || undefined }),
      }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.bookings.cancelFailed);
    },
  });

  if (isLoading) {
    return (
      <section className="page">
        <p>{UK.common.loading}</p>
      </section>
    );
  }

  if (isError || !b) {
    const msg = loadErr instanceof ApiError ? loadErr.body.message : UK.bookings.notFound;
    return (
      <section className="page">
        <h1>{UK.bookings.title}</h1>
        <p className="error">{msg}</p>
        {role === 'ORGANIZER' && <Link to="/bookings">{UK.bookings.backMy}</Link>}
        {role === 'VENDOR' && <Link to="/vendor/bookings">{UK.bookings.backIncoming}</Link>}
      </section>
    );
  }

  const isPaid = b.status === 'PAID' || payment?.status === 'SUCCEEDED' || b.payment?.status === 'SUCCEEDED';

  const back =
    role === 'VENDOR' ? (
      <Link to="/vendor/bookings">{UK.bookings.backIncoming}</Link>
    ) : (
      <Link to="/bookings">{UK.bookings.backMy}</Link>
    );

  return (
    <section className="page event-detail">
      <p className="muted">{back}</p>
      <div className="page-toolbar">
        <h1>{b.service.title}</h1>
        <span className={`pill pill-${b.status.toLowerCase().replace(/_/g, '-')}`}>
          {bookingStatusUk(b.status)}
        </span>
      </div>
      {error && <p className="error">{error}</p>}
      {payMessage && <p className="callout-success">{payMessage}</p>}

      <div className="detail-card">
        <p>
          <strong>{UK.bookings.event}:</strong> {b.event.title}
        </p>
        <p>
          <strong>{UK.bookings.package}:</strong> {b.package.name} ·{' '}
          {Number(b.totalAmount).toLocaleString('uk-UA')} UAH
        </p>
        <p>
          <strong>{UK.bookings.scheduled}:</strong> {new Date(b.scheduledAt).toLocaleString('uk-UA')}
        </p>
        <p>
          <strong>{UK.bookings.paymentStatus}:</strong>{' '}
          {isPaid ? UK.bookings.paymentPaid : UK.bookings.paymentPending}
        </p>
        {b.note && (
          <p>
            <strong>{UK.bookings.note}:</strong> {b.note}
          </p>
        )}
        {b.declineReason && (
          <p>
            <strong>{UK.bookings.vendorReason}:</strong> {b.declineReason}
          </p>
        )}
        <p className="muted small">
          {UK.bookings.organizerLabel}: {b.organizer.firstName} {b.organizer.lastName} ({b.organizer.email})
        </p>
        <div className="module-links">
          <Link to={`/bookings/${id}/chat`}>{UK.chat.openBookingChat}</Link>
        </div>
      </div>

      {role === 'ORGANIZER' && b.status === 'CONFIRMED' && !isPaid && (
        <div className="detail-card">
          <h2>{UK.bookings.paymentStatus}</h2>
          <button type="button" disabled={mockPay.isPending} onClick={() => mockPay.mutate()}>
            {mockPay.isPending ? UK.bookings.paying : UK.bookings.payMock}
          </button>
        </div>
      )}

      {role === 'VENDOR' && b.status === 'PENDING' && (
        <div className="detail-card">
          <h2>{UK.bookings.respond}</h2>
          <div className="booking-actions">
            <button
              type="button"
              disabled={vendorPatch.isPending}
              onClick={() => vendorPatch.mutate({ status: 'CONFIRMED' })}
            >
              {UK.bookings.confirm}
            </button>
          </div>
          <label className="field">
            <span>{UK.bookings.declineReason}</span>
            <textarea
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="danger"
            disabled={vendorPatch.isPending}
            onClick={() => {
              if (!declineReason.trim()) {
                setError(UK.bookings.rejectReasonRequired);
                return;
              }
              vendorPatch.mutate({ status: 'REJECTED', declineReason: declineReason.trim() });
            }}
          >
            {UK.bookings.reject}
          </button>
        </div>
      )}

      {role === 'ORGANIZER' && (b.status === 'PENDING' || b.status === 'CONFIRMED') && (
        <div className="detail-card">
          <h2>{UK.bookings.cancelTitle}</h2>
          <label className="field">
            <span>{UK.bookings.cancelNote}</span>
            <textarea rows={2} value={cancelNote} onChange={(e) => setCancelNote(e.target.value)} />
          </label>
          <button
            type="button"
            className="danger"
            disabled={organizerCancel.isPending}
            onClick={() => {
              if (window.confirm(UK.bookings.cancelConfirm)) organizerCancel.mutate();
            }}
          >
            {organizerCancel.isPending ? UK.bookings.cancelling : UK.bookings.cancelAction}
          </button>
        </div>
      )}
    </section>
  );
}
