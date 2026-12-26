
import {
    buildQueryString,
    getJson,
    postJson,
    putJson,
} from "../../../services/api";

import type {
    Booking,
    CreateBookingRequest,
} from "../types/booking";

import type {
    CheckRoomAvailabilityRequest,
    CheckRoomAvailabilityResponse,
} from "../../../types/room";

export function checkRoomAvailability(
    request: CheckRoomAvailabilityRequest
): Promise<CheckRoomAvailabilityResponse> {
    return getJson<CheckRoomAvailabilityResponse>(
        `/bookings/check-availability${buildQueryString({
            roomId: request.roomId,
            checkIn: request.checkIn,
            checkOut: request.checkOut,
        })}`
    );
}

export function createBooking(
    request: CreateBookingRequest
): Promise<Booking> {
    return postJson<Booking>("/bookings", request);
}

export function getMyBookings(): Promise<Booking[]> {
    return getJson<Booking[]>("/bookings/my-bookings");
}

export function getBookingById(
    bookingId: string
): Promise<Booking> {
    return getJson<Booking>(
        `/bookings/${encodeURIComponent(bookingId)}`
    );
}

export function getHotelBookings(
    hotelId: string
): Promise<Booking[]> {
    return getJson<Booking[]>(
        `/bookings/hotel/${encodeURIComponent(hotelId)}`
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
    return postJson<PaymentCheckout>(
        `/payments/bookings/${encodeURIComponent(bookingId)}/checkout`,
        { successUrl, cancelUrl },
    );
}
