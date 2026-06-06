import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiJson, apiVoid } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { ServiceCatalogItem, ServiceCategoryRow, ServicePackageRow } from '@/types/service-catalog';

export function VendorServiceEditPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const { data: categories } = useQuery({
    queryKey: ['service-categories'],
    queryFn: () => apiJson<ServiceCategoryRow[]>('/services/categories'),
  });

  const { data: svc, isLoading, isError, error } = useQuery({
    queryKey: ['service-mine', id],
    queryFn: () => apiJson<ServiceCatalogItem>(`/services/mine/${id}`),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <section className="page">
        <p className="muted">
          <Link to="/vendor/services">{UK.vendorServices.backList}</Link>
        </p>
        <h1>{UK.vendorServices.editTitle}</h1>
        <p>{UK.common.loading}</p>
      </section>
    );
  }

  if (isError || !svc || !categories) {
    const msg = error instanceof ApiError ? error.body.message : UK.vendorServices.notFound;
    return (
      <section className="page">
        <p className="muted">
          <Link to="/vendor/services">{UK.vendorServices.backList}</Link>
        </p>
        <h1>{UK.vendorServices.editTitle}</h1>
        <p className="error">{msg}</p>
      </section>
    );
  }

  return (
    <VendorServiceEditBody
      key={svc.updatedAt}
      serviceId={id}
      svc={svc}
      categories={categories}
      navigate={navigate}
    />
  );
}

function VendorServiceEditBody({
  serviceId,
  svc,
  categories,
  navigate,
}: {
  serviceId: string;
  svc: ServiceCatalogItem;
  categories: ServiceCategoryRow[];
  navigate: ReturnType<typeof useNavigate>;
}) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState(svc.title);
  const [description, setDescription] = useState(svc.description ?? '');
  const [city, setCity] = useState(svc.city ?? '');
  const [categoryId, setCategoryId] = useState(svc.categoryId);
  const [basePrice, setBasePrice] = useState(svc.basePrice ?? '');
  const [isActive, setIsActive] = useState(svc.isActive);

  const [pkgName, setPkgName] = useState('');
  const [pkgPrice, setPkgPrice] = useState('');
  const [pkgDuration, setPkgDuration] = useState('60');
  const [pkgGuests, setPkgGuests] = useState('');

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['service-mine', serviceId] });
    void queryClient.invalidateQueries({ queryKey: ['services-mine'] });
    void queryClient.invalidateQueries({ queryKey: ['services-catalog'] });
    void queryClient.invalidateQueries({ queryKey: ['service-public', serviceId] });
  };

  const patchService = useMutation({
    mutationFn: () =>
      apiJson<ServiceCatalogItem>(`/services/${serviceId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          categoryId,
          isActive,
          city: city.trim() || null,
          basePrice: basePrice === '' || basePrice === null ? null : Number(basePrice),
        }),
      }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.vendorServices.updateFailed);
    },
  });

  const removeService = useMutation({
    mutationFn: () => apiVoid(`/services/${serviceId}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['services-mine'] });
      void queryClient.invalidateQueries({ queryKey: ['services-catalog'] });
      navigate('/vendor/services', { replace: true });
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.vendorServices.deleteFailed);
    },
  });

  const addPackage = useMutation({
    mutationFn: () =>
      apiJson<ServicePackageRow>(`/services/${serviceId}/packages`, {
        method: 'POST',
        body: JSON.stringify({
          name: pkgName.trim(),
          price: Number(pkgPrice),
          durationMinutes: pkgDuration ? Number(pkgDuration) : 60,
          maxGuests: pkgGuests.trim() ? Number(pkgGuests) : undefined,
        }),
      }),
    onSuccess: () => {
      setError(null);
      setPkgName('');
      setPkgPrice('');
      setPkgDuration('60');
      setPkgGuests('');
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.vendorServices.addPackageFailed);
    },
  });

  const patchPackage = useMutation({
    mutationFn: (p: { packageId: string; body: Record<string, unknown> }) =>
      apiJson<ServicePackageRow>(`/services/${serviceId}/packages/${p.packageId}`, {
        method: 'PATCH',
        body: JSON.stringify(p.body),
      }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.vendorServices.packageUpdateFailed);
    },
  });

  const deletePackage = useMutation({
    mutationFn: (packageId: string) =>
      apiVoid(`/services/${serviceId}/packages/${packageId}`, { method: 'DELETE' }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.vendorServices.packageDeleteFailed);
    },
  });

  const saveService = () => {
    setError(null);
    if (!title.trim() || !categoryId) {
      setError(UK.vendorServices.titleCategoryRequired);
      return;
    }
    patchService.mutate();
  };

  const submitPackage = () => {
    setError(null);
    if (!pkgName.trim() || pkgPrice.trim() === '') {
      setError(UK.vendorServices.packageNamePriceRequired);
      return;
    }
    addPackage.mutate();
  };

  return (
    <section className="page">
      <p className="muted">
        <Link to="/vendor/services">{UK.vendorServices.backList}</Link>
      </p>
      <h1>{UK.vendorServices.editTitle}</h1>
      {error && <p className="error">{error}</p>}

      <div className="detail-card">
        <h2>{UK.vendorServices.details}</h2>
        <div className="form wide-form">
          <label className="field">
            <span>{UK.vendorServices.title}</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.vendorServices.description}</span>
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.vendorServices.category}</span>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{UK.vendorServices.city}</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.vendorServices.basePrice}</span>
            <input
              type="number"
              min={0}
              step={1}
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
            />
          </label>
          <label className="field checkbox-field">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <span>{UK.vendorServices.visibleInCatalog}</span>
          </label>
          <button type="button" disabled={patchService.isPending} onClick={() => saveService()}>
            {patchService.isPending ? UK.vendorServices.saving : UK.vendorServices.saveService}
          </button>
        </div>
      </div>

      <div className="detail-card">
        <h2>{UK.vendorServices.packages}</h2>
        {svc.packages.length === 0 && <p className="muted">{UK.vendorServices.noPackages}</p>}
        {svc.packages.map((p) => (
          <PackageRow
            key={`${p.id}:${p.name}:${p.price}:${p.durationMinutes}:${p.maxGuests ?? ''}`}
            pkg={p}
            disabled={patchPackage.isPending}
            onSave={(body) => patchPackage.mutate({ packageId: p.id, body })}
            onDelete={() => {
              if (window.confirm(UK.vendorServices.deletePackageConfirm)) deletePackage.mutate(p.id);
            }}
          />
        ))}

        <h3 className="subheading">{UK.vendorServices.addPackage}</h3>
        <div className="form pkg-form">
          <label className="field">
            <span>{UK.vendorServices.title}</span>
            <input value={pkgName} onChange={(e) => setPkgName(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.vendorServices.price}</span>
            <input
              type="number"
              min={0}
              step={1}
              value={pkgPrice}
              onChange={(e) => setPkgPrice(e.target.value)}
            />
          </label>
          <label className="field">
            <span>{UK.vendorServices.duration}</span>
            <input value={pkgDuration} onChange={(e) => setPkgDuration(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.vendorServices.maxGuests}</span>
            <input value={pkgGuests} onChange={(e) => setPkgGuests(e.target.value)} />
          </label>
          <button type="button" disabled={addPackage.isPending} onClick={() => submitPackage()}>
            {addPackage.isPending ? UK.vendorServices.adding : UK.vendorServices.addPackage}
          </button>
        </div>
      </div>

      <div className="danger-zone">
        <button
          type="button"
          className="danger"
          disabled={removeService.isPending}
          onClick={() => {
            if (window.confirm(UK.vendorServices.deleteServiceConfirm)) {
              removeService.mutate();
            }
          }}
        >
          {removeService.isPending ? UK.vendorServices.deleting : UK.vendorServices.deleteService}
        </button>
      </div>
    </section>
  );
}

function PackageRow({
  pkg,
  disabled,
  onSave,
  onDelete,
}: {
  pkg: ServicePackageRow;
  disabled: boolean;
  onSave: (body: Record<string, unknown>) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(pkg.name);
  const [price, setPrice] = useState(pkg.price);
  const [duration, setDuration] = useState(String(pkg.durationMinutes));
  const [guests, setGuests] = useState(pkg.maxGuests != null ? String(pkg.maxGuests) : '');

  return (
    <div className="package-row">
      <label className="field">
        <span>{UK.vendorServices.title}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="field">
        <span>{UK.vendorServices.price}</span>
        <input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label className="field">
        <span>{UK.vendorServices.duration}</span>
        <input value={duration} onChange={(e) => setDuration(e.target.value)} />
      </label>
      <label className="field">
        <span>{UK.vendorServices.maxGuests}</span>
        <input value={guests} onChange={(e) => setGuests(e.target.value)} />
      </label>
      <div className="package-row-actions">
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onSave({
              name: name.trim(),
              price: Number(price),
              durationMinutes: duration ? Number(duration) : undefined,
              maxGuests: guests.trim() === '' ? null : Number(guests),
            })
          }
        >
          {UK.common.save}
        </button>
        <button type="button" className="secondary-btn" onClick={onDelete}>
          {UK.common.remove}
        </button>
      </div>
    </div>
  );
}
