import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiJson } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { GuestRsvpResponse, GuestRsvpStatus } from '@/types/guest-invitation';
import { parseInvitePayload, type NotificationRow } from '@/types/notification';

type NotificationInviteBlockProps = {
  notification: NotificationRow;
  compact?: boolean;
};

export function NotificationInviteBlock({ notification, compact = false }: NotificationInviteBlockProps) {
  const queryClient = useQueryClient();
  const payload = parseInvitePayload(notification.payload);

  const respond = useMutation({
    mutationFn: (status: GuestRsvpStatus) => {
      if (!payload) throw new Error('missing payload');
      return apiJson<GuestRsvpResponse>(`/guests/me/invitations/${payload.guestId}/rsvp`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-preview'] });
      void queryClient.invalidateQueries({ queryKey: ['guest-invitations'] });
    },
  });

  if (!payload) return null;

  const errorMsg =
    respond.error instanceof ApiError ? respond.error.body.message : UK.rsvp.submitError;

  return (
    <div className={compact ? 'notification-invite notification-invite--compact' : 'notification-invite'}>
      <p className="muted small" style={{ margin: '0.5rem 0' }}>
        {UK.notifications.inviteRespond}
      </p>
      <div className={`rsvp-actions${compact ? ' rsvp-actions--compact' : ''}`}>
        <button
          type="button"
          disabled={respond.isPending}
          onClick={() => respond.mutate('ACCEPTED')}
        >
          {UK.rsvp.accept}
        </button>
        <button type="button" disabled={respond.isPending} onClick={() => respond.mutate('MAYBE')}>
          {UK.rsvp.maybe}
        </button>
        <button
          type="button"
          disabled={respond.isPending}
          onClick={() => respond.mutate('DECLINED')}
        >
          {UK.rsvp.decline}
        </button>
      </div>
      {respond.isError && <p className="callout-error small">{errorMsg}</p>}
      <p className="small" style={{ margin: '0.5rem 0 0' }}>
        <Link to={`/events/${payload.eventId}`}>{UK.notifications.viewEvent}</Link>
        {' · '}
        <Link to="/my-events">{UK.nav.myEvents}</Link>
      </p>
    </div>
  );
}
