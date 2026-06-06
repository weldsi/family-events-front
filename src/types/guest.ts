export type RsvpStatus = 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'MAYBE';

export type GuestRow = {
  id: string;
  eventId: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  userId: string | null;
  rsvpStatus: RsvpStatus;
  dietaryNotes: string | null;
  seatLabel: string | null;
  tableName: string | null;
  createdAt: string;
  updatedAt: string;
  invitation: { expiresAt: string; sentAt: string | null } | null;
};
