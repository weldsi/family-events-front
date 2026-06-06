import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { NotificationInviteBlock } from '@/components/NotificationInviteBlock';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { NotificationListResponse } from '@/types/notification';
import { useAuthStore } from '@/stores/auth-store';

const PAGE = 25;

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const [error, setError] = useState<string | null>(null);

  const listQuery = useInfiniteQuery({
    queryKey: ['notifications'],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) =>
      apiJson<NotificationListResponse>(`/notifications?limit=${PAGE}&offset=${pageParam}`),
    getNextPageParam: (last) => {
      const next = last.offset + last.limit;
      return next < last.total ? next : undefined;
    },
  });

  const items = listQuery.data?.pages.flatMap((p) => p.items) ?? [];
  const unreadTotal = listQuery.data?.pages[0]?.unreadCount ?? 0;

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    void queryClient.invalidateQueries({ queryKey: ['notifications-preview'] });
  };

  const markRead = useMutation({
    mutationFn: (id: string) =>
      apiJson<{ id: string; readAt: string }>(`/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.notifications.actionFail);
    },
  });

  const markAll = useMutation({
    mutationFn: () => apiJson<{ ok: boolean }>('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.notifications.actionFail);
    },
  });

  return (
    <section className="page">
      <p className="breadcrumb">
        <Link to="/dashboard">← {UK.dashboard.title}</Link>
      </p>
      <div className="page-toolbar">
        <h1>{UK.notifications.title}</h1>
        {unreadTotal > 0 && (
          <button
            type="button"
            className="btn-secondary"
            disabled={markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            {UK.notifications.markAll}
          </button>
        )}
      </div>

      {error && <p className="callout-error">{error}</p>}

      {listQuery.isLoading && <p className="muted">{UK.common.loading}</p>}
      {listQuery.isError && <p className="error">{UK.notifications.loadError}</p>}

      {!listQuery.isLoading && !listQuery.isError && items.length === 0 && (
        <p className="muted">{UK.notifications.empty}</p>
      )}

      {items.length > 0 && (
        <ul className="notification-list">
          {items.map((n) => (
            <li
              key={n.id}
              className={`notification-item ${n.readAt ? 'notification-item--read' : ''}`}
            >
              <div className="notification-item__head">
                <strong>{n.title}</strong>
                {!n.readAt && (
                  <button
                    type="button"
                    className="link-button"
                    disabled={markRead.isPending}
                    onClick={() => markRead.mutate(n.id)}
                  >
                    {UK.notifications.markRead}
                  </button>
                )}
              </div>
              {n.body && <p className="muted small">{n.body}</p>}
              {role === 'GUEST' && n.type === 'INVITE' && (
                <NotificationInviteBlock notification={n} />
              )}
              <p className="muted small">
                {UK.notifications.type}: {n.type} · {new Date(n.createdAt).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      )}

      {listQuery.hasNextPage && (
        <div className="pagination">
          <button
            type="button"
            className="btn-secondary"
            disabled={listQuery.isFetchingNextPage}
            onClick={() => void listQuery.fetchNextPage()}
          >
            {listQuery.isFetchingNextPage ? UK.common.loading : UK.notifications.loadMore}
          </button>
        </div>
      )}
    </section>
  );
}
