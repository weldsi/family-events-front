import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiJson } from '@/api/http';
import { UK, rsvpStatusUk } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { GuestRsvpResponse, GuestRsvpStatus } from '@/types/guest-invitation';

type GuestRsvpActionsProps = {
  guestId: string;
  rsvpStatus: string;
  inviteExpiresAt?: string;
  dietaryNotesDefault?: string;
  showStatus?: boolean;
  onSuccess?: () => void;
};

export function GuestRsvpActions({
  guestId,
  rsvpStatus,
  inviteExpiresAt,
  dietaryNotesDefault = '',
  showStatus = true,
  onSuccess,
}: GuestRsvpActionsProps) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [dietaryNotes, setDietaryNotes] = useState(dietaryNotesDefault);

  const expired = inviteExpiresAt ? new Date(inviteExpiresAt).getTime() < Date.now() : false;
  const canRespond = !expired && (rsvpStatus === 'INVITED' || rsvpStatus === 'MAYBE');

  const submit = useMutation({
    mutationFn: (status: GuestRsvpStatus) =>
      apiJson<GuestRsvpResponse>(`/guests/me/invitations/${guestId}/rsvp`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          dietaryNotes: dietaryNotes.trim() || undefined,
        }),
      }),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['guest-invitations'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-preview'] });
      onSuccess?.();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.rsvp.submitError);
    },
  });

  return (
    <div className="guest-rsvp-block">
      {showStatus && (
        <p style={{ margin: '0 0 0.75rem' }}>
          {UK.rsvp.current}:{' '}
          <span className="pill" style={{ textTransform: 'none' }}>
            {rsvpStatusUk(rsvpStatus)}
          </span>
        </p>
      )}

      {inviteExpiresAt && (
        <p className="muted small" style={{ margin: '0 0 0.75rem' }}>
          {UK.rsvp.validUntil} {new Date(inviteExpiresAt).toLocaleDateString()}.
        </p>
      )}

      {expired && <p className="callout-error">{UK.myEvents.inviteExpired}</p>}

      {error && <p className="callout-error">{error}</p>}

      {canRespond && (
        <>
          <label className="field">
            <span>{UK.rsvp.dietary}</span>
            <textarea rows={2} value={dietaryNotes} onChange={(e) => setDietaryNotes(e.target.value)} />
          </label>
          <div className="rsvp-actions">
            <button type="button" disabled={submit.isPending} onClick={() => submit.mutate('ACCEPTED')}>
              {UK.rsvp.accept}
            </button>
            <button type="button" disabled={submit.isPending} onClick={() => submit.mutate('MAYBE')}>
              {UK.rsvp.maybe}
            </button>
            <button type="button" disabled={submit.isPending} onClick={() => submit.mutate('DECLINED')}>
              {UK.rsvp.decline}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
