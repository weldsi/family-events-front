import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { SaveServiceButton } from '@/components/SaveServiceButton';
import { UK } from '@/locale/uk';
import type { CatalogSort, ServiceCatalogListResponse, ServiceCategoryRow } from '@/types/service-catalog';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const categoryId = searchParams.get('categoryId') ?? '';
  const sort = (searchParams.get('sort') ?? 'created_desc') as CatalogSort;
  const city = searchParams.get('city') ?? '';
  const search = searchParams.get('q') ?? '';

  const queryString = useMemo(() => {
    const qs = new URLSearchParams();
    qs.set('page', String(page));
    qs.set('limit', '12');
    qs.set('sort', sort);
    if (categoryId) qs.set('categoryId', categoryId);
    if (city.trim()) qs.set('city', city.trim());
    if (search.trim()) qs.set('search', search.trim());
    return `?${qs.toString()}`;
  }, [page, categoryId, sort, city, search]);

  const { data: categories } = useQuery({
    queryKey: ['service-categories'],
    queryFn: () => apiJson<ServiceCategoryRow[]>('/services/categories'),
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['services-catalog', queryString],
    queryFn: () => apiJson<ServiceCatalogListResponse>(`/services${queryString}`),
  });

  const setFilter = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    if (!patch.page) next.set('page', '1');
    setSearchParams(next, { replace: true });
  };

  return (
    <section className="page">
      <h1>{UK.catalog.title}</h1>
      <p className="muted">{UK.catalog.lead}</p>

      <div className="filters-row catalog-filters">
        <label className="field inline-field">
          <span>{UK.catalog.category}</span>
          <select
            value={categoryId}
            onChange={(e) => setFilter({ categoryId: e.target.value || null })}
          >
            <option value="">{UK.catalog.all}</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field inline-field">
          <span>{UK.catalog.sort}</span>
          <select value={sort} onChange={(e) => setFilter({ sort: e.target.value })}>
            <option value="created_desc">{UK.catalog.sortNewest}</option>
            <option value="price_asc">{UK.catalog.sortPriceAsc}</option>
            <option value="price_desc">{UK.catalog.sortPriceDesc}</option>
            <option value="title_asc">{UK.catalog.sortTitleAsc}</option>
          </select>
        </label>
        <CatalogTextFilters
          key={`${city}__${search}`}
          searchParams={searchParams}
          setSearchParams={setSearchParams}
          initialCity={city}
          initialSearch={search}
        />
      </div>

      {isLoading && <p className="muted">{UK.common.loading}</p>}
      {error && <p className="error">{UK.catalog.loadError}</p>}

      {data && data.items.length === 0 && <p className="muted">{UK.catalog.empty}</p>}

      {data && data.items.length > 0 && (
        <>
          <ul className="event-cards catalog-cards">
            {data.items.map((s) => (
              <li key={s.id} className="event-card catalog-card">
                <Link to={`/catalog/${s.id}`}>
                  <strong>{s.title}</strong>
                </Link>
                <p className="muted small">
                  {s.vendor.vendorProfile?.companyName ?? `${s.vendor.firstName} ${s.vendor.lastName}`}{' '}
                  · {s.category.name}
                  {s.city ? ` · ${s.city}` : ''}
                </p>
                {s.basePrice && (
                  <p className="catalog-price">
                    {UK.catalog.fromPrice} {formatMoney(s.basePrice)} {UK.catalog.uah}
                  </p>
                )}
                <p className="small">
                  {s.packages.length} {UK.catalog.packages}
                </p>
                <SaveServiceButton serviceId={s.id} />
              </li>
            ))}
          </ul>

          <div className="pagination">
            <button
              type="button"
              className="btn-secondary"
              disabled={page <= 1}
              onClick={() => setFilter({ page: String(page - 1) })}
            >
              {UK.catalog.prev}
            </button>
            <span className="muted">
              {UK.catalog.pageOf(data.page, data.totalPages, data.total)}
            </span>
            <button
              type="button"
              className="btn-secondary"
              disabled={data.totalPages === 0 || page >= data.totalPages}
              onClick={() => setFilter({ page: String(page + 1) })}
            >
              {UK.catalog.next}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function CatalogTextFilters({
  searchParams,
  setSearchParams,
  initialCity,
  initialSearch,
}: {
  searchParams: URLSearchParams;
  setSearchParams: ReturnType<typeof useSearchParams>[1];
  initialCity: string;
  initialSearch: string;
}) {
  const [cityDraft, setCityDraft] = useState(initialCity);
  const [searchDraft, setSearchDraft] = useState(initialSearch);

  const applyTextFilters = () => {
    const next = new URLSearchParams(searchParams);
    if (cityDraft.trim()) next.set('city', cityDraft.trim());
    else next.delete('city');
    if (searchDraft.trim()) next.set('q', searchDraft.trim());
    else next.delete('q');
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <label className="field inline-field flex-grow">
        <span>{UK.catalog.city}</span>
        <input
          value={cityDraft}
          onChange={(e) => setCityDraft(e.target.value)}
          placeholder={UK.catalog.cityPh}
        />
      </label>
      <label className="field inline-field flex-grow">
        <span>{UK.catalog.search}</span>
        <input
          value={searchDraft}
          onChange={(e) => setSearchDraft(e.target.value)}
          placeholder={UK.catalog.searchPh}
        />
      </label>
      <button type="button" className="align-end btn-secondary" onClick={() => applyTextFilters()}>
        {UK.catalog.apply}
      </button>
    </>
  );
}

function formatMoney(raw: string | null): string {
  if (raw == null) return '—';
  const n = Number(raw);
  if (Number.isNaN(n)) return raw;
  return n.toLocaleString('uk-UA', { maximumFractionDigits: 0 });
}
