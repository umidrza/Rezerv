import { lazy, Suspense } from "react";
import { BrowserRouter, Outlet, Route, Routes } from "react-router";

import MainLayout from "./layouts/MainLayout";
import ErrorBoundary from "./components/ErrorBoundary";
import ProtectedRoute from "./features/auth/ProtectedRoute";

const HotelsPage = lazy(() => import("./features/hotels/pages/HotelsPage"));
const ExploreHotelsPage = lazy(() => import("./features/hotels/pages/ExploreHotelsPage"));
const HotelDetailsPage = lazy(() => import("./features/hotels/pages/HotelDetailsPage"));
const RoomDetailsPage = lazy(() => import("./features/hotels/pages/RoomDetailsPage"));
const MyHotelsPage = lazy(() => import("./features/hotels/pages/MyHotelsPage"));
const LoginPage = lazy(() => import("./features/auth/pages/LoginPage"));
const RegisterPage = lazy(() => import("./features/auth/pages/RegisterPage"));
const MyBookingsPage = lazy(() => import("./features/bookings/pages/MyBookingsPage"));
const BookingDetailsPage = lazy(() => import("./features/bookings/pages/BookingDetailsPage"));
const HotelBookingsPage = lazy(() => import("./features/bookings/pages/HotelBookingsPage"));
const RoomManagementPage = lazy(() => import("./features/hotels/pages/RoomManagementPage"));
const MyFavoritesPage = lazy(() => import("./features/hotels/pages/MyFavoritesPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const ForgotPasswordPage = lazy(() => import("./features/auth/pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./features/auth/pages/ResetPasswordPage"));
const VerifyEmailPage = lazy(() => import("./features/auth/pages/VerifyEmailPage"));

function RouteLoadingFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16" role="status">
      <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
      <p className="mt-4 text-sm text-slate-500">Loading page...</p>
    </div>
  );
}

function LazyRoute({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      {children}
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Routes>
          <Route
            path="/login"
            element={<LazyRoute><LoginPage /></LazyRoute>}
          />
          <Route
            path="/register"
            element={<LazyRoute><RegisterPage /></LazyRoute>}
          />
          <Route element={<MainLayout />}>
            <Route element={<ErrorBoundary><Outlet /></ErrorBoundary>}>
              {/* Public routes */}
              <Route path="/" element={<LazyRoute><HotelsPage /></LazyRoute>} />
              <Route path="/hotels" element={<LazyRoute><ExploreHotelsPage /></LazyRoute>} />
              <Route path="/forgot-password" element={<LazyRoute><ForgotPasswordPage /></LazyRoute>} />
              <Route path="/reset-password" element={<LazyRoute><ResetPasswordPage /></LazyRoute>} />
              <Route path="/verify-email" element={<LazyRoute><VerifyEmailPage /></LazyRoute>} />
              <Route path="/hotels/:id" element={<LazyRoute><HotelDetailsPage /></LazyRoute>} />
              <Route path="/hotels/:hotelId/rooms/:roomTypeId" element={<LazyRoute><RoomDetailsPage /></LazyRoute>} />

              {/* Authenticated users */}
              <Route element={<ProtectedRoute />}>
                <Route path="/bookings/:id" element={<LazyRoute><BookingDetailsPage /></LazyRoute>} />
                <Route path="/dashboard" element={<LazyRoute><DashboardPage /></LazyRoute>} />
              </Route>

              {/* Customer only */}
              <Route element={<ProtectedRoute allowedRoles={["Customer"]} />}>
                <Route path="/my-bookings" element={<LazyRoute><MyBookingsPage /></LazyRoute>} />
                <Route path="/my-favorites" element={<LazyRoute><MyFavoritesPage /></LazyRoute>} />
              </Route>

              {/* Admin and HotelManager */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={["Admin", "HotelManager"]} />
                }
              >
                <Route path="/my-hotels" element={<LazyRoute><MyHotelsPage /></LazyRoute>} />
                <Route
                  path="/hotels/:hotelId/bookings"
                  element={<LazyRoute><HotelBookingsPage /></LazyRoute>}
                />
                <Route
                  path="/room-types/:roomTypeId/rooms"
                  element={<LazyRoute><RoomManagementPage /></LazyRoute>}
                />
              </Route>

              {/* Not found */}
              <Route path="*" element={<LazyRoute><NotFoundPage /></LazyRoute>} />
            </Route>
          </Route>
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
