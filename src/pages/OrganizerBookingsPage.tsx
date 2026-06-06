import { BookingsList } from '@/components/BookingsList';
import { UK } from '@/locale/uk';
import type { BookingRow } from '@/types/booking';

export function OrganizerBookingsPage() {
  return (
    <BookingsList
      queryKey={['bookings-organizer']}
      endpoint="/bookings/organizer"
      title={UK.bookings.myTitle}
      emptyText={UK.bookings.emptyOrganizer}
      subtitleLink={{ to: '/catalog', label: UK.bookings.browseCatalog }}
      renderMeta={(b: BookingRow) =>
        `${b.event.title} · ${b.package.name} · ${new Date(b.scheduledAt).toLocaleString('uk-UA')}`
      }
    />
  );
}
