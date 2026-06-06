export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED';

export const EVENT_STATUSES: EventStatus[] = ['DRAFT', 'PUBLISHED', 'CANCELLED'];

export type EventTypeRow = {
  id: string;
  name: string;
  slug: string;
};

export type LocationRow = {
  id: string;
  addressLine: string;
  city: string;
  country: string | null;
  notes: string | null;
  lat: string | null;
  lng: string | null;
};

export type EventRow = {
  id: string;
  title: string;
  description: string | null;
  status: EventStatus;
  startAt: string;
  endAt: string;
  organizerId: string;
  eventTypeId: string | null;
  locationId: string | null;
  createdAt: string;
  updatedAt: string;
  location: LocationRow | null;
  eventType: EventTypeRow | null;
};
