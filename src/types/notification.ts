export type InviteNotificationPayload = {
  eventId: string;
  guestId: string;
};

export type NotificationRow = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  payload: unknown;
  readAt: string | null;
  createdAt: string;
};

export function parseInvitePayload(payload: unknown): InviteNotificationPayload | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as Record<string, unknown>;
  if (typeof p.eventId === 'string' && typeof p.guestId === 'string') {
    return { eventId: p.eventId, guestId: p.guestId };
  }
  return null;
}

export type NotificationListResponse = {
  items: NotificationRow[];
  total: number;
  unreadCount: number;
  limit: number;
  offset: number;
};
