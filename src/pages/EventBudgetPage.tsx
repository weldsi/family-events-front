import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiJson, apiVoid } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { BudgetCategoryRow, BudgetSummary, ExpenseRow } from '@/types/budget';
import type { EventRow } from '@/types/event';

function num(s: string): number {
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EventBudgetPage() {
  const { eventId = '' } = useParams();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const [catName, setCatName] = useState('');
  const [catPlanned, setCatPlanned] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expNote, setExpNote] = useState('');
  const [expCategoryId, setExpCategoryId] = useState('');

  const [editCatId, setEditCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatPlanned, setEditCatPlanned] = useState('');

  const [editExpId, setEditExpId] = useState<string | null>(null);
  const [editExpAmount, setEditExpAmount] = useState('');
  const [editExpNote, setEditExpNote] = useState('');
  const [editExpCategoryId, setEditExpCategoryId] = useState('');
  const [editExpWhen, setEditExpWhen] = useState('');

  const { data: ev } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => apiJson<EventRow>(`/events/${eventId}`),
    enabled: Boolean(eventId),
  });

  const summaryQuery = useQuery({
    queryKey: ['event-budget-summary', eventId],
    queryFn: () => apiJson<BudgetSummary>(`/events/${eventId}/budget/summary`),
    enabled: Boolean(eventId),
  });

  const categoriesQuery = useQuery({
    queryKey: ['event-budget-categories', eventId],
    queryFn: () => apiJson<BudgetCategoryRow[]>(`/events/${eventId}/budget/categories`),
    enabled: Boolean(eventId),
  });

  const expensesQuery = useQuery({
    queryKey: ['event-budget-expenses', eventId],
    queryFn: () => apiJson<ExpenseRow[]>(`/events/${eventId}/budget/expenses`),
    enabled: Boolean(eventId),
  });

  const categories = categoriesQuery.data ?? [];

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['event-budget-summary', eventId] });
    void queryClient.invalidateQueries({ queryKey: ['event-budget-categories', eventId] });
    void queryClient.invalidateQueries({ queryKey: ['event-budget-expenses', eventId] });
  };

  const createCategory = useMutation({
    mutationFn: () =>
      apiJson<BudgetCategoryRow>(`/events/${eventId}/budget/categories`, {
        method: 'POST',
        body: JSON.stringify({
          name: catName.trim(),
          plannedAmount: Number(catPlanned),
        }),
      }),
    onSuccess: () => {
      setError(null);
      setCatName('');
      setCatPlanned('');
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.budget.createCatFail);
    },
  });

  const patchCategory = useMutation({
    mutationFn: (p: { id: string; name: string; plannedAmount: number }) =>
      apiJson<BudgetCategoryRow>(`/events/${eventId}/budget/categories/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: p.name, plannedAmount: p.plannedAmount }),
      }),
    onSuccess: () => {
      setError(null);
      setEditCatId(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.budget.updateCatFail);
    },
  });

  const deleteCategory = useMutation({
    mutationFn: (id: string) =>
      apiVoid(`/events/${eventId}/budget/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.budget.deleteCatFail);
    },
  });

  const createExpense = useMutation({
    mutationFn: () =>
      apiJson<ExpenseRow>(`/events/${eventId}/budget/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(expAmount),
          note: expNote.trim() || undefined,
          ...(expCategoryId ? { categoryId: expCategoryId } : {}),
        }),
      }),
    onSuccess: () => {
      setError(null);
      setExpAmount('');
      setExpNote('');
      setExpCategoryId('');
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.budget.createExpFail);
    },
  });

  const patchExpense = useMutation({
    mutationFn: (p: {
      id: string;
      amount: number;
      note: string | null;
      categoryId: string | null;
      occurredAt: string;
    }) =>
      apiJson<ExpenseRow>(`/events/${eventId}/budget/expenses/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          amount: p.amount,
          note: p.note,
          categoryId: p.categoryId,
          occurredAt: p.occurredAt,
        }),
      }),
    onSuccess: () => {
      setError(null);
      setEditExpId(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.budget.updateExpFail);
    },
  });

  const deleteExpense = useMutation({
    mutationFn: (id: string) =>
      apiVoid(`/events/${eventId}/budget/expenses/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.budget.deleteExpFail);
    },
  });

  const markPaid = useMutation({
    mutationFn: (id: string) =>
      apiJson<ExpenseRow>(`/events/${eventId}/budget/expenses/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPaid: true }),
      }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.budget.markPaidFail);
    },
  });

  const summary = summaryQuery.data;
  const variance = useMemo(() => {
    if (!summary) return 0;
    return num(summary.totals.spent) - num(summary.totals.planned);
  }, [summary]);

  const startEditCat = (c: BudgetCategoryRow) => {
    setEditCatId(c.id);
    setEditCatName(c.name);
    setEditCatPlanned(c.plannedAmount);
  };

  const startEditExp = (e: ExpenseRow) => {
    setEditExpId(e.id);
    setEditExpAmount(e.amount);
    setEditExpNote(e.note ?? '');
    setEditExpCategoryId(e.categoryId ?? '');
    setEditExpWhen(toDatetimeLocalValue(e.occurredAt));
  };

  if (!eventId) return <p className="error">{UK.budget.missingEvent}</p>;

  return (
    <section className="page event-budget">
      <p className="breadcrumb">
        <Link to={`/events/${eventId}`}>← {ev?.title ?? UK.budget.eventFallback}</Link>
      </p>
      <h1>{UK.budget.title}</h1>
      <p className="page-lead">{UK.budget.lead}</p>
      {error && <p className="callout-error">{error}</p>}

      {summaryQuery.isLoading && <p className="muted">{UK.budget.loadingSummary}</p>}
      {summary && (
        <div className="detail-card budget-totals">
          <h2>{UK.budget.overview}</h2>
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-card__label">{UK.budget.planned}</div>
              <div className="stat-card__value">{num(summary.totals.planned).toFixed(2)} ₴</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">{UK.budget.spent}</div>
              <div className="stat-card__value">{num(summary.totals.spent).toFixed(2)} ₴</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">{UK.budget.paid}</div>
              <div className="stat-card__value">{num(summary.totals.paid).toFixed(2)} ₴</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">{UK.budget.variance}</div>
              <div
                className="stat-card__value"
                style={{
                  color:
                    variance > 0 ? 'var(--danger)' : variance < 0 ? 'var(--success)' : undefined,
                }}
              >
                {variance >= 0 ? '+' : ''}
                {variance.toFixed(2)} ₴
              </div>
            </div>
          </div>
          {num(summary.uncategorized.spentAmount) > 0 && (
            <p className="muted small" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
              {UK.budget.uncategorized}: {num(summary.uncategorized.spentAmount).toFixed(2)} ₴
            </p>
          )}
        </div>
      )}

      {summary && summary.categories.length > 0 && (
        <div className="detail-card">
          <h2>{UK.budget.planVsActual}</h2>
          <ul className="budget-bars">
            {(() => {
              const scale = Math.max(
                ...summary.categories.flatMap((c) => [num(c.plannedAmount), num(c.spentAmount)]),
                1,
              );
              return summary.categories.map((c) => {
                const planned = num(c.plannedAmount);
                const spent = num(c.spentAmount);
                const planPct = (planned / scale) * 100;
                const spentPct = (spent / scale) * 100;
                return (
                  <li key={c.id}>
                    <div className="budget-bar-head">
                      <strong>{c.name}</strong>
                      <span className="muted small">{UK.budget.barLegend(spent, planned)}</span>
                    </div>
                    <div className="budget-bar-rows">
                      <div className="budget-bar-label muted small">{UK.budget.plannedBar}</div>
                      <div className="budget-bar-track">
                        <div
                          className="budget-bar-fill budget-bar-fill-planned"
                          style={{ width: `${planPct}%` }}
                        />
                      </div>
                      <div className="budget-bar-label muted small">{UK.budget.spentBar}</div>
                      <div className="budget-bar-track">
                        <div
                          className="budget-bar-fill budget-bar-fill-spent"
                          style={{ width: `${spentPct}%` }}
                        />
                      </div>
                    </div>
                  </li>
                );
              });
            })()}
          </ul>
        </div>
      )}

      <div className="budget-grid-2">
        <div className="detail-card">
          <h2>{UK.budget.newCategory}</h2>
          <div className="form budget-inline-form">
            <label className="field">
              <span>{UK.budget.categoryName}</span>
              <input value={catName} onChange={(e) => setCatName(e.target.value)} />
            </label>
            <label className="field">
              <span>{UK.budget.plannedAmount}</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={catPlanned}
                onChange={(e) => setCatPlanned(e.target.value)}
              />
            </label>
            <button
              type="button"
              disabled={createCategory.isPending}
              onClick={() => {
                if (!catName.trim() || catPlanned === '' || Number(catPlanned) < 0) {
                  setError(UK.budget.catRequired);
                  return;
                }
                createCategory.mutate();
              }}
            >
              {UK.budget.addCategory}
            </button>
          </div>
        </div>

        <div className="detail-card">
          <h2>{UK.budget.newExpense}</h2>
          <div className="form budget-inline-form">
            <label className="field">
              <span>{UK.budget.amount}</span>
              <input
                type="number"
                min={0.01}
                step="0.01"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
              />
            </label>
            <label className="field">
              <span>{UK.budget.categoryOptional}</span>
              <select value={expCategoryId} onChange={(e) => setExpCategoryId(e.target.value)}>
                <option value="">{UK.budget.none}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{UK.budget.note}</span>
              <input value={expNote} onChange={(e) => setExpNote(e.target.value)} />
            </label>
            <button
              type="button"
              disabled={createExpense.isPending}
              onClick={() => {
                const a = Number(expAmount);
                if (!Number.isFinite(a) || a <= 0) {
                  setError(UK.budget.expPositive);
                  return;
                }
                createExpense.mutate();
              }}
            >
              {UK.budget.addExpense}
            </button>
          </div>
        </div>
      </div>

      <div className="detail-card">
        <h2>{UK.budget.categories}</h2>
        {!categories.length && <p className="muted">{UK.budget.noCategories}</p>}
        {!!categories.length && (
          <div className="table-shell">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{UK.budget.categoryName}</th>
                  <th>{UK.budget.planned}</th>
                  <th style={{ width: '11rem' }}></th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    {editCatId === c.id ? (
                      <>
                        <td>
                          <input
                            className="input-inline"
                            style={{ maxWidth: '14rem' }}
                            value={editCatName}
                            onChange={(e) => setEditCatName(e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            className="input-inline"
                            type="number"
                            min={0}
                            step="0.01"
                            value={editCatPlanned}
                            onChange={(e) => setEditCatPlanned(e.target.value)}
                          />
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              disabled={patchCategory.isPending}
                              onClick={() => {
                                const pl = Number(editCatPlanned);
                                if (!editCatName.trim() || !Number.isFinite(pl) || pl < 0) {
                                  setError(UK.budget.catInvalid);
                                  return;
                                }
                                patchCategory.mutate({
                                  id: c.id,
                                  name: editCatName.trim(),
                                  plannedAmount: pl,
                                });
                              }}
                            >
                              {UK.common.save}
                            </button>
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => setEditCatId(null)}
                            >
                              {UK.common.cancel}
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{c.name}</td>
                        <td>{num(c.plannedAmount).toFixed(2)}</td>
                        <td>
                          <div className="row-actions">
                            <button type="button" className="btn-secondary" onClick={() => startEditCat(c)}>
                              {UK.common.edit}
                            </button>
                            <button
                              type="button"
                              className="link-button"
                              onClick={() => {
                                if (window.confirm(UK.budget.deleteCatConfirm)) {
                                  deleteCategory.mutate(c.id);
                                }
                              }}
                            >
                              {UK.common.remove}
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="detail-card">
        <h2>{UK.budget.expenses}</h2>
        {expensesQuery.isLoading && <p className="muted">{UK.common.loading}</p>}
        {!expensesQuery.isLoading && !expensesQuery.data?.length && (
          <p className="muted">{UK.budget.noExpenses}</p>
        )}
        {!expensesQuery.isLoading && !!expensesQuery.data?.length && (
          <div className="guest-table-wrap table-shell">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{UK.budget.when}</th>
                  <th>{UK.budget.colCategory}</th>
                  <th>{UK.budget.amount}</th>
                  <th>{UK.budget.note}</th>
                  <th>{UK.budget.paymentStatus}</th>
                  <th style={{ minWidth: '10rem' }}></th>
                </tr>
              </thead>
              <tbody>
                {expensesQuery.data.map((e) => (
                  <tr key={e.id}>
                    {editExpId === e.id ? (
                      <>
                        <td>
                          <input
                            className="input-inline"
                            style={{ maxWidth: '11rem' }}
                            type="datetime-local"
                            value={editExpWhen}
                            onChange={(ev) => setEditExpWhen(ev.target.value)}
                          />
                        </td>
                        <td>
                          <select
                            className="input-inline"
                            style={{ maxWidth: '12rem' }}
                            value={editExpCategoryId}
                            onChange={(ev) => setEditExpCategoryId(ev.target.value)}
                          >
                            <option value="">{UK.budget.none}</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            className="input-inline"
                            type="number"
                            min={0.01}
                            step="0.01"
                            value={editExpAmount}
                            onChange={(ev) => setEditExpAmount(ev.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            className="input-inline"
                            style={{ maxWidth: '10rem' }}
                            value={editExpNote}
                            onChange={(ev) => setEditExpNote(ev.target.value)}
                          />
                        </td>
                        <td>—</td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              disabled={patchExpense.isPending}
                              onClick={() => {
                                const a = Number(editExpAmount);
                                if (!Number.isFinite(a) || a <= 0 || !editExpWhen) {
                                  setError(UK.budget.expInvalid);
                                  return;
                                }
                                patchExpense.mutate({
                                  id: e.id,
                                  amount: a,
                                  note: editExpNote.trim() || null,
                                  categoryId: editExpCategoryId || null,
                                  occurredAt: new Date(editExpWhen).toISOString(),
                                });
                              }}
                            >
                              {UK.common.save}
                            </button>
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => setEditExpId(null)}
                            >
                              {UK.common.cancel}
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{new Date(e.occurredAt).toLocaleString()}</td>
                        <td>{e.categoryName ?? '—'}</td>
                        <td>{num(e.amount).toFixed(2)}</td>
                        <td>
                          {e.note ?? '—'}
                          {e.bookingId && (
                            <span className="pill pill-paid" style={{ marginLeft: '0.5rem' }}>
                              {UK.budget.fromBooking}
                            </span>
                          )}
                        </td>
                        <td>
                          {e.isPaid ? (
                            <span className="pill pill-published">{UK.budget.paidStatus}</span>
                          ) : (
                            <span className="muted">{UK.budget.unpaidStatus}</span>
                          )}
                        </td>
                        <td>
                          <div className="row-actions">
                            {!e.isPaid && (
                              <button
                                type="button"
                                disabled={markPaid.isPending}
                                onClick={() => markPaid.mutate(e.id)}
                              >
                                {UK.budget.markPaid}
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => startEditExp(e)}
                            >
                              {UK.common.edit}
                            </button>
                            {!e.isPaid && (
                              <button
                                type="button"
                                className="link-button"
                                onClick={() => {
                                  if (window.confirm(UK.budget.deleteExpConfirm)) deleteExpense.mutate(e.id);
                                }}
                              >
                                {UK.common.remove}
                              </button>
                            )}
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
