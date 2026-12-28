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
  reservations: "/reservations",
  notifications: "/notifications",
  myBookings: "/my-bookings",
  myFavorites: "/my-favorites",
  myHotels: "/my-hotels",
  newHotel: "/my-hotels/new",
  roomTypes: "/room-types",
  roomAvailability: "/room-availability",
  newRoomType: "/room-types/new",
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
  addRoom: "/room-types/:roomTypeId/rooms/new",
  editRoom: "/room-types/:roomTypeId/rooms/:roomId/edit",
  roomTypeAvailability: "/room-types/:roomTypeId/availability",
  roomTypeEdit: "/room-types/:roomTypeId/edit",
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

export function addRoomPath(roomTypeId: string): string {
  return `/room-types/${encodeURIComponent(roomTypeId)}/rooms/new`;
}

export function editRoomPath(roomTypeId: string, roomId: string): string {
  return `/room-types/${encodeURIComponent(roomTypeId)}/rooms/${encodeURIComponent(roomId)}/edit`;
}

export function roomTypeAvailabilityPath(
  roomTypeId: string,
  hotelId?: string,
): string {
  const path = `/room-types/${encodeURIComponent(roomTypeId)}/availability`;
  return hotelId ? `${path}?hotelId=${encodeURIComponent(hotelId)}` : path;
}

export function newRoomTypePath(hotelId?: string): string {
  return hotelId
    ? `${routes.newRoomType}?hotelId=${encodeURIComponent(hotelId)}`
    : routes.newRoomType;
}

export function editRoomTypePath(
  roomTypeId: string,
  focus?: "price",
): string {
  const path = `/room-types/${encodeURIComponent(roomTypeId)}/edit`;
  return focus ? `${path}?focus=${focus}` : path;
}

export function verifyEmailPath(email: string): string {
  return `${routes.verifyEmail}?email=${encodeURIComponent(email)}&sent=1`;
}
