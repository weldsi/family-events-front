export type SavedServiceRow = {
  id: string;
  savedAt: string;
  service: {
    id: string;
    title: string;
    description: string | null;
    city: string | null;
    basePrice: string | null;
    minPackagePrice: string | null;
    category: { id: string; name: string; slug: string };
    vendor: { id: string; firstName: string; lastName: string };
  };
};

export type EventsHistoryResponse = {
  role: string;
  items: Array<
    | { kind: 'organized'; event: import('@/types/event').EventRow }
    | {
        kind: 'invited';
        rsvpStatus: string;
        event: import('@/types/event').EventRow;
      }
  >;
};

export type PaymentRow = {
  id: string;
  bookingId: string;
  amount: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED';
  method: 'MOCK';
  paidAt: string | null;
  createdAt: string;
};
