import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { RequireAuth } from '@/components/RequireAuth';
import { RequireCapability } from '@/components/RequireCapability';
import { DashboardPage } from '@/pages/DashboardPage';
import { EventDetailPage } from '@/pages/EventDetailPage';
import { EventGuestsPage } from '@/pages/EventGuestsPage';
import { EventBudgetPage } from '@/pages/EventBudgetPage';
import { EventPlanningPage } from '@/pages/EventPlanningPage';
import { EventNewPage } from '@/pages/EventNewPage';
import { EventsListPage } from '@/pages/EventsListPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { BookingDetailPage } from '@/pages/BookingDetailPage';
import { BookingNewPage } from '@/pages/BookingNewPage';
import { CatalogPage } from '@/pages/CatalogPage';
import { ChatRoomPage } from '@/pages/ChatRoomPage';
import { OrganizerBookingsPage } from '@/pages/OrganizerBookingsPage';
import { ServiceCatalogDetailPage } from '@/pages/ServiceCatalogDetailPage';
import { VendorServiceEditPage } from '@/pages/VendorServiceEditPage';
import { VendorServiceNewPage } from '@/pages/VendorServiceNewPage';
import { VendorBookingsPage } from '@/pages/VendorBookingsPage';
import { VendorServicesPage } from '@/pages/VendorServicesPage';
import { VerifyEmailPage } from '@/pages/VerifyEmailPage';
import { RsvpPage } from '@/pages/RsvpPage';
import { MyEventsPage } from '@/pages/MyEventsPage';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route
          path="events/new"
          element={
            <RequireAuth>
              <RequireCapability roles={['ORGANIZER']} context="personal">
                <EventNewPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route
          path="events/:eventId/planning"
          element={
            <RequireAuth>
              <RequireCapability roles={['ORGANIZER']} context="personal">
                <EventPlanningPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route
          path="events/:eventId/guests"
          element={
            <RequireAuth>
              <RequireCapability roles={['ORGANIZER']} context="personal">
                <EventGuestsPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route
          path="events/:eventId/budget"
          element={
            <RequireAuth>
              <RequireCapability roles={['ORGANIZER']} context="personal">
                <EventBudgetPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route path="rsvp/:token" element={<RsvpPage />} />
        <Route path="my-events" element={<Navigate to="/invitations" replace />} />
        <Route
          path="invitations"
          element={
            <RequireAuth>
              <RequireCapability roles={['GUEST']} context="personal">
                <MyEventsPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route
          path="events/:eventId/chat"
          element={
            <RequireAuth>
              <ChatRoomPage />
            </RequireAuth>
          }
        />
        <Route
          path="events/:id"
          element={
            <RequireAuth>
              <EventDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="events"
          element={
            <RequireAuth>
              <RequireCapability roles={['ORGANIZER']} context="personal">
                <EventsListPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route
          path="bookings/new"
          element={
            <RequireAuth>
              <RequireCapability roles={['ORGANIZER']} context="personal">
                <BookingNewPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route
          path="bookings/:bookingId/chat"
          element={
            <RequireAuth>
              <ChatRoomPage />
            </RequireAuth>
          }
        />
        <Route
          path="bookings/:id"
          element={
            <RequireAuth>
              <BookingDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="bookings"
          element={
            <RequireAuth>
              <RequireCapability roles={['ORGANIZER']} context="personal">
                <OrganizerBookingsPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route
          path="vendor/bookings"
          element={
            <RequireAuth>
              <RequireCapability roles={['VENDOR']} context="business">
                <VendorBookingsPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route path="catalog/:id" element={<ServiceCatalogDetailPage />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route
          path="vendor/services/new"
          element={
            <RequireAuth>
              <RequireCapability roles={['VENDOR']} context="business">
                <VendorServiceNewPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route
          path="vendor/services/:id"
          element={
            <RequireAuth>
              <RequireCapability roles={['VENDOR']} context="business">
                <VendorServiceEditPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route
          path="vendor/services"
          element={
            <RequireAuth>
              <RequireCapability roles={['VENDOR']} context="business">
                <VendorServicesPage />
              </RequireCapability>
            </RequireAuth>
          }
        />
        <Route
          path="settings"
          element={
            <RequireAuth>
              <SettingsPage />
            </RequireAuth>
          }
        />
        <Route
          path="notifications"
          element={
            <RequireAuth>
              <NotificationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="dashboard"
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
