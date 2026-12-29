import { lazy, Suspense, type ReactNode } from "react";
import { Outlet, Route, Routes } from "react-router";

import MainLayout from "../../layouts/MainLayout";
import ErrorBoundary from "../../shared/components/ErrorBoundary";
import { ProtectedRoute } from "../../features/auth";
import { routePatterns, routes } from "../../shared/routing/routes";

const HomePage = lazy(() => import("../../features/home/pages/HomePage"));
const AboutPage = lazy(() => import("../../features/about/pages/AboutPage"));
const ContactPage = lazy(() => import("../../features/contact/pages/ContactPage"));
const HelpSupportPage = lazy(() => import("../../features/support/pages/HelpSupportPage"));
const FaqPage = lazy(() => import("../../features/faq/pages/FaqPage"));
const LegalPage = lazy(() => import("../../features/legal/pages/LegalPage"));
const ExploreHotelsPage = lazy(() => import("../../features/hotels/pages/ExploreHotelsPage"));
const HotelDetailsPage = lazy(() => import("../../features/hotels/pages/HotelDetailsPage"));
const RoomDetailsPage = lazy(() => import("../../features/hotels/pages/RoomDetailsPage"));
const MyHotelsPage = lazy(() => import("../../features/hotels/pages/MyHotelsPage"));
const NewHotelRegistrationPage = lazy(() => import("../../features/hotels/pages/NewHotelRegistrationPage"));
const HotelRegistrationReviewPage = lazy(() => import("../../features/hotels/pages/HotelRegistrationReviewPage"));
const LoginPage = lazy(() => import("../../features/auth/pages/LoginPage"));
const RegisterPage = lazy(() => import("../../features/auth/pages/RegisterPage"));
const MyBookingsPage = lazy(() => import("../../features/bookings/pages/MyBookingsPage"));
const BookingDetailsPage = lazy(() => import("../../features/bookings/pages/BookingDetailsPage"));
const HotelBookingsPage = lazy(() => import("../../features/bookings/pages/HotelBookingsPage"));
const ReservationsPage = lazy(() => import("../../features/bookings/pages/ReservationsPage"));
const RoomManagementPage = lazy(() => import("../../features/hotels/pages/RoomManagementPage"));
const AddRoomPage = lazy(() => import("../../features/hotels/pages/AddRoomPage"));
const EditRoomPage = lazy(() => import("../../features/hotels/pages/EditRoomPage"));
const RoomTypeAvailabilityPage = lazy(() => import("../../features/hotels/pages/RoomTypeAvailabilityPage"));
const RoomTypesPage = lazy(() => import("../../features/hotels/pages/RoomTypesPage"));
const RoomTypeEditorPage = lazy(() => import("../../features/hotels/pages/RoomTypeEditorPage"));
const RoomTypeWizardPage = lazy(() => import("../../features/hotels/pages/RoomTypeWizardPage"));
const MyFavoritesPage = lazy(() => import("../../features/hotels/pages/MyFavoritesPage"));
const MyProfilePage = lazy(() => import("../../features/profile/pages/MyProfilePage"));
const AccountSettingsPage = lazy(() => import("../../features/account-settings/pages/AccountSettingsPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));
const DashboardPage = lazy(() => import("../../features/dashboard/pages/DashboardPage"));
const NotificationsPage = lazy(() => import("../../features/notifications/pages/NotificationsPage"));
const ForgotPasswordPage = lazy(() => import("../../features/auth/pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("../../features/auth/pages/ResetPasswordPage"));
const VerifyEmailPage = lazy(() => import("../../features/auth/pages/VerifyEmailPage"));
const BookingCheckoutPage = lazy(() => import("../../features/bookings/pages/BookingCheckoutPage"));

function RouteLoadingFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16" role="status">
      <div className="h-6 w-48 animate-pulse rounded bg-muted" />
      <p className="mt-4 text-sm text-muted-foreground">Loading page...</p>
    </div>
  );
}

function LazyRoute({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      {children}
    </Suspense>
  );
}

export default function AppRouter() {
  return (
    <Routes>
      <Route
        path={routes.login}
        element={<LazyRoute><LoginPage /></LazyRoute>}
      />
      <Route
        path={routes.register}
        element={<LazyRoute><RegisterPage /></LazyRoute>}
      />
      <Route element={<MainLayout />}>
        <Route element={<ErrorBoundary><Outlet /></ErrorBoundary>}>
          <Route path={routes.home} element={<LazyRoute><HomePage /></LazyRoute>} />
          <Route path={routes.about} element={<LazyRoute><AboutPage /></LazyRoute>} />
          <Route path={routes.contact} element={<LazyRoute><ContactPage /></LazyRoute>} />
          <Route path={routes.support} element={<LazyRoute><HelpSupportPage /></LazyRoute>} />
          <Route path={routes.faq} element={<LazyRoute><FaqPage /></LazyRoute>} />
          <Route path={routes.legal} element={<LazyRoute><LegalPage /></LazyRoute>} />
          <Route path={routes.hotels} element={<LazyRoute><ExploreHotelsPage /></LazyRoute>} />
          <Route path={routes.forgotPassword} element={<LazyRoute><ForgotPasswordPage /></LazyRoute>} />
          <Route path={routes.resetPassword} element={<LazyRoute><ResetPasswordPage /></LazyRoute>} />
          <Route path={routes.verifyEmail} element={<LazyRoute><VerifyEmailPage /></LazyRoute>} />
          <Route path={routePatterns.hotelDetails} element={<LazyRoute><HotelDetailsPage /></LazyRoute>} />
          <Route path={routePatterns.roomDetails} element={<LazyRoute><RoomDetailsPage /></LazyRoute>} />

          <Route element={<ProtectedRoute />}>
            <Route
              path="/checkout/:id"
              element={<LazyRoute><BookingCheckoutPage /></LazyRoute>}
            />
            <Route path={routePatterns.bookingDetails} element={<LazyRoute><BookingDetailsPage /></LazyRoute>} />
            <Route path={routes.dashboard} element={<LazyRoute><DashboardPage /></LazyRoute>} />
            <Route path={routes.notifications} element={<LazyRoute><NotificationsPage /></LazyRoute>} />
            <Route path={routes.profile} element={<LazyRoute><MyProfilePage /></LazyRoute>} />
            <Route path={routes.accountSettings} element={<LazyRoute><AccountSettingsPage /></LazyRoute>} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["Customer"]} />}>
            <Route path={routes.myBookings} element={<LazyRoute><MyBookingsPage /></LazyRoute>} />
            <Route path={routes.myFavorites} element={<LazyRoute><MyFavoritesPage /></LazyRoute>} />
          </Route>

          <Route
            element={
              <ProtectedRoute allowedRoles={["Admin", "HotelManager"]} />
            }
          >
            <Route path={routes.myHotels} element={<LazyRoute><MyHotelsPage /></LazyRoute>} />
            <Route path={routes.roomTypes} element={<LazyRoute><RoomTypesPage /></LazyRoute>} />
            <Route path={routes.roomAvailability} element={<LazyRoute><RoomTypeAvailabilityPage /></LazyRoute>} />
            <Route path={routePatterns.roomTypeAvailability} element={<LazyRoute><RoomTypeAvailabilityPage /></LazyRoute>} />
            <Route path={routes.reservations} element={<LazyRoute><ReservationsPage /></LazyRoute>} />
            <Route path={routes.newRoomType} element={<LazyRoute><RoomTypeWizardPage /></LazyRoute>} />
            <Route path={routePatterns.roomTypeEdit} element={<LazyRoute><RoomTypeEditorPage /></LazyRoute>} />
            <Route
              path={routePatterns.hotelBookings}
              element={<LazyRoute><HotelBookingsPage /></LazyRoute>}
            />
            <Route
              path={routePatterns.addRoom}
              element={<LazyRoute><AddRoomPage /></LazyRoute>}
            />
            <Route
              path={routePatterns.editRoom}
              element={<LazyRoute><EditRoomPage /></LazyRoute>}
            />
            <Route
              path={routePatterns.roomManagement}
              element={<LazyRoute><RoomManagementPage /></LazyRoute>}
            />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={["HotelManager"]} />}>
            <Route
              path={routes.newHotel}
              element={<LazyRoute><NewHotelRegistrationPage /></LazyRoute>}
            />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
            <Route
              path={routes.hotelRegistrations}
              element={<LazyRoute><HotelRegistrationReviewPage /></LazyRoute>}
            />
          </Route>

          <Route path={routePatterns.notFound} element={<LazyRoute><NotFoundPage /></LazyRoute>} />
        </Route>
      </Route>
    </Routes>
  );
}
