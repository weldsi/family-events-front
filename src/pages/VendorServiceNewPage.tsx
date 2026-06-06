import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { ServiceCatalogItem, ServiceCategoryRow } from '@/types/service-catalog';

export function VendorServiceNewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [isActive, setIsActive] = useState(true);

  const { data: categories } = useQuery({
    queryKey: ['service-categories'],
    queryFn: () => apiJson<ServiceCategoryRow[]>('/services/categories'),
  });

  const create = useMutation({
    mutationFn: () =>
      apiJson<ServiceCatalogItem>('/services', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          city: city.trim() || undefined,
          categoryId,
          basePrice: basePrice.trim() ? Number(basePrice) : undefined,
          isActive,
        }),
      }),
    onSuccess: (s) => {
      void queryClient.invalidateQueries({ queryKey: ['services-mine'] });
      void queryClient.invalidateQueries({ queryKey: ['services-catalog'] });
      navigate(`/vendor/services/${s.id}`, { replace: true });
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.vendorServices.createFailed);
    },
  });

  const submit = () => {
    setError(null);
    if (!title.trim()) {
      setError(UK.vendorServices.titleRequired);
      return;
    }
    if (!categoryId) {
      setError(UK.vendorServices.categoryRequired);
      return;
    }
    create.mutate();
  };

  return (
    <section className="page">
      <p className="muted">
        <Link to="/vendor/services">{UK.vendorServices.backList}</Link>
      </p>
      <h1>{UK.vendorServices.newTitle}</h1>
      {error && <p className="error">{error}</p>}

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
            <option value="">{UK.vendorServices.selectOption}</option>
            {categories?.map((c) => (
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
          <span>{UK.vendorServices.basePriceOptional}</span>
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
        <button type="button" disabled={create.isPending} onClick={() => submit()}>
          {create.isPending ? UK.vendorServices.creating : UK.vendorServices.create}
        </button>
      </div>
    </section>
  );
}
