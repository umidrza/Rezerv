export const routes = {
  home: "/",
  about: "/about",
  contact: "/contact",
  support: "/support",
  faq: "/faq",
  legal: "/legal",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  verifyEmail: "/verify-email",
  hotels: "/hotels",
  dashboard: "/dashboard",
  notifications: "/notifications",
  myBookings: "/my-bookings",
  myFavorites: "/my-favorites",
  myHotels: "/my-hotels",
  newHotel: "/my-hotels/new",
  hotelRegistrations: "/hotel-registrations",
  profile: "/profile",
  accountSettings: "/account-settings",
  checkout: "/checkout",
} as const;

export const routePatterns = {
  hotelDetails: "/hotels/:id",
  roomDetails: "/hotels/:hotelId/rooms/:roomTypeId",
  bookingDetails: "/bookings/:id",
  hotelBookings: "/hotels/:hotelId/bookings",
  roomManagement: "/room-types/:roomTypeId/rooms",
  notFound: "*",
} as const;

export function hotelDetailsPath(hotelId: string): string {
  return `/hotels/${encodeURIComponent(hotelId)}`;
}

export function roomDetailsPath(hotelId: string, roomTypeId: string): string {
  return `/hotels/${encodeURIComponent(hotelId)}/rooms/${encodeURIComponent(roomTypeId)}`;
}

export function bookingDetailsPath(bookingId: string): string {
  return `/bookings/${encodeURIComponent(bookingId)}`;
}

export function bookingCheckoutPath(bookingId: string): string {
  return `/checkout/${encodeURIComponent(bookingId)}`;
}

export function hotelBookingsPath(hotelId: string): string {
  return `/hotels/${encodeURIComponent(hotelId)}/bookings`;
}

export function roomManagementPath(roomTypeId: string): string {
  return `/room-types/${encodeURIComponent(roomTypeId)}/rooms`;
}

export function verifyEmailPath(email: string): string {
  return `${routes.verifyEmail}?email=${encodeURIComponent(email)}&sent=1`;
}
