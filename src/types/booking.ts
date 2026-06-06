import type { EventStatus } from '@/types/event';

export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'PAID';

export type BookingRow = {
  id: string;
  eventId: string;
  serviceId: string;
  packageId: string;
  organizerId: string;
  vendorId: string;
  status: BookingStatus;
  scheduledAt: string;
  note: string | null;
  declineReason: string | null;
  totalAmount: string;
  createdAt: string;
  updatedAt: string;
  event: {
    id: string;
    title: string;
    startAt: string;
    endAt: string;
    status: EventStatus;
  };
  service: { id: string; title: string; isActive: boolean };
  package: {
    id: string;
    serviceId: string;
    name: string;
    price: string;
    durationMinutes: number;
    maxGuests: number | null;
  };
  organizer: { id: string; firstName: string; lastName: string; email: string };
  vendor: { id: string; firstName: string; lastName: string; email: string };
  payment?: {
    id: string;
    status: string;
    paidAt: string | null;
    amount: string;
    method: string;
  } | null;
};
