import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { UK } from '@/locale/uk';
import type { ServiceCatalogItem } from '@/types/service-catalog';

export function VendorServicesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['services-mine'],
    queryFn: () => apiJson<ServiceCatalogItem[]>('/services/mine'),
  });

  return (
    <section className="page">
      <div className="page-toolbar">
        <h1>{UK.vendorServices.myTitle}</h1>
        <Link to="/vendor/services/new" className="button-link">
          {UK.vendorServices.newService}
        </Link>
      </div>
      <p className="muted">
        <Link to="/catalog">{UK.vendorServices.viewCatalog}</Link>
      </p>

      {isLoading && <p>{UK.common.loading}</p>}
      {error && <p className="error">{UK.vendorServices.loadError}</p>}
      {data && data.length === 0 && <p className="muted">{UK.vendorServices.empty}</p>}
      {data && data.length > 0 && (
        <ul className="event-cards">
          {data.map((s) => (
            <li key={s.id} className="event-card">
              <div className="page-toolbar" style={{ marginBottom: '0.25rem' }}>
                <Link to={`/vendor/services/${s.id}`}>
                  <strong>{s.title}</strong>
                </Link>
                <span className={`pill ${s.isActive ? 'pill-published' : 'pill-draft'}`}>
                  {s.isActive ? UK.vendorServices.active : UK.vendorServices.hidden}
                </span>
              </div>
              <p className="muted small">
                {s.category.name}
                {s.city ? ` · ${s.city}` : ''} · {UK.vendorServices.packagesCount(s.packages.length)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
