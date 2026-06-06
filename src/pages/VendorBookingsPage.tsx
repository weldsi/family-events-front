import { BookingsList } from '@/components/BookingsList';
import { UK } from '@/locale/uk';
import type { BookingRow } from '@/types/booking';

export function VendorBookingsPage() {
  return (
    <BookingsList
      queryKey={['bookings-vendor']}
      endpoint="/bookings/vendor"
      title={UK.bookings.incomingTitle}
      emptyText={UK.bookings.emptyVendor}
      subtitleLink={{ to: '/vendor/services', label: UK.bookings.myServices }}
      renderMeta={(b: BookingRow) =>
        `${b.event.title} · ${b.organizer.firstName} ${b.organizer.lastName} · ${new Date(b.scheduledAt).toLocaleString('uk-UA')}`
      }
    />
  );
}
