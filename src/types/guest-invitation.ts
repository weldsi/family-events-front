export type GuestInvitationRow = {
  guestId: string;
  eventId: string;
  eventTitle: string;
  eventStartsAt: string;
  eventEndsAt: string;
  eventStatus: string;
  rsvpStatus: string;
  dietaryNotes: string | null;
  inviteExpiresAt: string;
  inviteSentAt: string | null;
};

export type GuestRsvpResponse = {
  ok: boolean;
  guestId: string;
  eventId: string;
  status: string;
  guestName: string;
};

export type GuestRsvpStatus = 'ACCEPTED' | 'DECLINED' | 'MAYBE';
