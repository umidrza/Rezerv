
import {
    buildQueryString,
    getJson,
    parseApiResponse,
    postJson,
    putJson,
} from "../../../shared/api/client";

import type {
    Booking,
    CheckRoomAvailabilityRequest,
    CheckRoomAvailabilityResponse,
    CreateBookingRequest,
} from "../types/booking";

const paymentStatuses = [
  "Pending",
  "Processing",
  "Paid",
  "Failed",
  "Refunded",
  "PartiallyRefunded",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBooking(value: unknown): value is Booking {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.hotelId === "string" &&
    typeof value.roomId === "string" &&
    typeof value.checkIn === "string" &&
    typeof value.checkOut === "string" &&
    typeof value.numberOfGuests === "number" &&
    typeof value.userId === "string" &&
    typeof value.hotelName === "string" &&
    typeof value.roomNumber === "string" &&
    typeof value.roomTypeName === "string" &&
    typeof value.pricePerNight === "number" &&
    typeof value.totalPrice === "number" &&
    (typeof value.status === "string" || typeof value.status === "number") &&
    typeof value.createdAt === "string" &&
    paymentStatuses.some((status) => status === value.paymentStatus) &&
    typeof value.refundedAmount === "number"
  );
}

function isBookingList(value: unknown): value is Booking[] {
  return Array.isArray(value) && value.every(isBooking);
}

function isAvailabilityResponse(
  value: unknown,
): value is CheckRoomAvailabilityResponse {
  return isRecord(value) && typeof value.isAvailable === "boolean";
}

function isPaymentCheckout(value: unknown): value is PaymentCheckout {
  return (
    isRecord(value) &&
    typeof value.checkoutUrl === "string" &&
    typeof value.paymentIntentId === "string"
  );
}

export function checkRoomAvailability(
    request: CheckRoomAvailabilityRequest
): Promise<CheckRoomAvailabilityResponse> {
    const endpoint = `/bookings/check-availability${buildQueryString({
            roomId: request.roomId,
            checkIn: request.checkIn,
            checkOut: request.checkOut,
        })}`;
    return getJson<unknown>(endpoint).then((response) =>
        parseApiResponse(endpoint, response, isAvailabilityResponse),
    );
}

export function createBooking(
    request: CreateBookingRequest
): Promise<Booking> {
    return postJson<unknown>("/bookings", request).then((response) =>
        parseApiResponse("/bookings", response, isBooking),
    );
}

export function getMyBookings(signal?: AbortSignal): Promise<Booking[]> {
    return getJson<unknown>("/bookings/my-bookings", { signal }).then((response) =>
        parseApiResponse("/bookings/my-bookings", response, isBookingList),
    );
}

export function getBookingById(
    bookingId: string
): Promise<Booking> {
    const endpoint = `/bookings/${encodeURIComponent(bookingId)}`;
    return getJson<unknown>(endpoint).then((response) =>
        parseApiResponse(endpoint, response, isBooking),
    );
}

export function getHotelBookings(
    hotelId: string
): Promise<Booking[]> {
    const endpoint = `/bookings/hotel/${encodeURIComponent(hotelId)}`;
    return getJson<unknown>(endpoint).then((response) =>
        parseApiResponse(endpoint, response, isBookingList),
    );
}

export function approveBooking(
    bookingId: string
): Promise<void> {
    return putJson<void>(
        `/bookings/${encodeURIComponent(bookingId)}/approve`
    );
}

export function rejectBooking(
    bookingId: string
): Promise<void> {
    return putJson<void>(
        `/bookings/${encodeURIComponent(bookingId)}/reject`
    );
}

export function cancelBooking(
    bookingId: string
): Promise<void> {
    return putJson<void>(
        `/bookings/${encodeURIComponent(bookingId)}/cancel`
    );
}

export interface PaymentCheckout {
    checkoutUrl: string;
    paymentIntentId: string;
}

export function createPaymentCheckout(
    bookingId: string,
    successUrl: string,
    cancelUrl: string,
): Promise<PaymentCheckout> {
    const endpoint = `/payments/bookings/${encodeURIComponent(bookingId)}/checkout`;
    return postJson<unknown>(
        endpoint,
        { successUrl, cancelUrl },
    ).then((response) => parseApiResponse(endpoint, response, isPaymentCheckout));
}
