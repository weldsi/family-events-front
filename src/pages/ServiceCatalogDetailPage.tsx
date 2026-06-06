import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { SaveServiceButton } from '@/components/SaveServiceButton';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { ServiceCatalogItem } from '@/types/service-catalog';
import { useAuthStore } from '@/stores/auth-store';

export function ServiceCatalogDetailPage() {
  const { id = '' } = useParams();
  const role = useAuthStore((s) => s.user?.role);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['service-public', id],
    queryFn: () => apiJson<ServiceCatalogItem>(`/services/${id}`),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <section className="page">
        <p className="muted">
          <Link to="/catalog">{UK.serviceDetail.backCatalog}</Link>
        </p>
        <h1>{UK.serviceDetail.title}</h1>
        <p>{UK.common.loading}</p>
      </section>
    );
  }

  if (isError || !data) {
    const msg = error instanceof ApiError ? error.body.message : UK.serviceDetail.notFound;
    return (
      <section className="page">
        <p className="muted">
          <Link to="/catalog">{UK.serviceDetail.backCatalog}</Link>
        </p>
        <h1>{UK.serviceDetail.title}</h1>
        <p className="error">{msg}</p>
      </section>
    );
  }

  const vendorName =
    data.vendor.vendorProfile?.companyName ?? `${data.vendor.firstName} ${data.vendor.lastName}`;

  return (
    <section className="page event-detail">
      <p className="muted">
        <Link to="/catalog">{UK.serviceDetail.backCatalog}</Link>
      </p>
      <div className="page-toolbar">
        <h1>{data.title}</h1>
        <span className="pill pill-published">{UK.serviceDetail.active}</span>
        <SaveServiceButton serviceId={data.id} />
      </div>

      <div className="detail-card">
        <p>
          <strong>{UK.serviceDetail.vendor}:</strong> {vendorName}
        </p>
        <p>
          <strong>{UK.serviceDetail.category}:</strong> {data.category.name}
        </p>
        {data.city && (
          <p>
            <strong>{UK.serviceDetail.city}:</strong> {data.city}
          </p>
        )}
        {data.description && <p>{data.description}</p>}
        {data.basePrice && (
          <p>
            <strong>{UK.serviceDetail.priceFrom}:</strong> {formatMoney(data.basePrice)} UAH
          </p>
        )}
      </div>

      <div className="detail-card">
        <h2>{UK.serviceDetail.packages}</h2>
        {data.packages.length === 0 && <p className="muted">{UK.serviceDetail.noPackages}</p>}
        {data.packages.length > 0 && (
          <table className="data-table">
            <thead>
              <tr>
                <th>{UK.serviceDetail.colName}</th>
                <th>{UK.serviceDetail.colPrice}</th>
                <th>{UK.serviceDetail.colDuration}</th>
                <th>{UK.serviceDetail.colMaxGuests}</th>
              </tr>
            </thead>
            <tbody>
              {data.packages.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{formatMoney(p.price)}</td>
                  <td>{UK.serviceDetail.durationMin(p.durationMinutes)}</td>
                  <td>{p.maxGuests ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="detail-card booking-cta">
        <h2>{UK.serviceDetail.booking}</h2>
        {role === 'ORGANIZER' ? (
          data.packages.length === 0 ? (
            <p className="muted">{UK.serviceDetail.noPackagesBook}</p>
          ) : (
            <ul className="booking-package-links">
              {data.packages.map((p) => (
                <li key={p.id}>
                  <Link
                    className="button-link"
                    to={`/bookings/new?serviceId=${encodeURIComponent(data.id)}&packageId=${encodeURIComponent(p.id)}`}
                  >
                    {UK.serviceDetail.requestPackage(p.name)}
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : (
          <p className="muted">
            <Link to="/login">{UK.serviceDetail.loginAsOrganizer}</Link>{' '}
            {UK.serviceDetail.loginToBook}
          </p>
        )}
      </div>
    </section>
  );
}

function formatMoney(raw: string | null): string {
  if (raw == null) return '—';
  const n = Number(raw);
  if (Number.isNaN(n)) return raw;
  return n.toLocaleString('uk-UA', { maximumFractionDigits: 0 });
}
