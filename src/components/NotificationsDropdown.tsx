import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { NotificationInviteBlock } from '@/components/NotificationInviteBlock';
import { UK } from '@/locale/uk';
import { parseInvitePayload, type NotificationListResponse, type NotificationRow } from '@/types/notification';
import { hasCapability } from '@/lib/me-mapper';
import { useAuthStore } from '@/stores/auth-store';

const PREVIEW_LIMIT = 8;

export function NotificationsDropdown() {
  const panelId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const canGuest = hasCapability(user, 'GUEST');

  const listQuery = useQuery({
    queryKey: ['notifications-preview'],
    queryFn: () =>
      apiJson<NotificationListResponse>(
        `/notifications?limit=${PREVIEW_LIMIT}&offset=0`,
      ),
    staleTime: 30_000,
  });

  const markRead = useMutation({
    mutationFn: (id: string) =>
      apiJson<{ id: string; readAt: string }>(`/notifications/${id}/read`, {
        method: 'PATCH',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-preview'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const unreadCount = listQuery.data?.unreadCount ?? 0;
  const items = listQuery.data?.items ?? [];

  const onRow = (row: NotificationRow) => {
    if (canGuest && row.type === 'INVITE' && parseInvitePayload(row.payload)) {
      return;
    }
    const go = () => {
      setOpen(false);
      navigate('/notifications');
    };
    if (!row.readAt) {
      markRead.mutate(row.id, { onSettled: go });
    } else {
      go();
    }
  };

  return (
    <div className="nav-dropdown" ref={wrapRef}>
      <button
        type="button"
        className={`nav-dropdown__trigger nav-dropdown__trigger--icon${open ? ' is-open' : ''}`}
        aria-label={UK.nav.notifications}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="nav-dropdown__icon" aria-hidden="true">
          🔔
        </span>
        {unreadCount > 0 ? (
          <span className="nav-badge">{UK.notifications.unreadBadge(unreadCount)}</span>
        ) : null}
      </button>
      {open ? (
        <div
          className="nav-dropdown__panel"
          id={panelId}
          role="region"
          aria-label={UK.notifications.dropdownTitle}
        >
          {listQuery.isLoading ? (
            <p className="nav-dropdown__muted">{UK.common.loading}</p>
          ) : null}
          {listQuery.isError ? (
            <p className="nav-dropdown__error">{UK.notifications.loadError}</p>
          ) : null}
          {!listQuery.isLoading && !listQuery.isError && items.length === 0 ? (
            <p className="nav-dropdown__muted">{UK.notifications.empty}</p>
          ) : null}
          {items.length > 0 ? (
            <ul className="nav-dropdown__list">
              {items.map((n) => (
                <li key={n.id}>
                  {canGuest && n.type === 'INVITE' && parseInvitePayload(n.payload) ? (
                    <div
                      className={`nav-dropdown__item nav-dropdown__item--static ${n.readAt ? 'nav-dropdown__item--read' : ''}`}
                    >
                      <span className="nav-dropdown__item-title">{n.title}</span>
                      {n.body ? (
                        <span className="nav-dropdown__item-body">{n.body}</span>
                      ) : null}
                      <NotificationInviteBlock notification={n} compact />
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={`nav-dropdown__item ${n.readAt ? 'nav-dropdown__item--read' : ''}`}
                      onClick={() => onRow(n)}
                    >
                      <span className="nav-dropdown__item-title">{n.title}</span>
                      {n.body ? (
                        <span className="nav-dropdown__item-body">{n.body}</span>
                      ) : null}
                      <span className="nav-dropdown__item-meta">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="nav-dropdown__footer">
            <Link
              to="/notifications"
              className="nav-dropdown__all"
              onClick={() => setOpen(false)}
            >
              {UK.notifications.viewAll}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
