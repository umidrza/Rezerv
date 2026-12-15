import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import API_BASE_URL from "../../../services/api";
import { createTestBooking, createTestHotel } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import type { BookingDraft } from "../../../types/booking";
import { getDateError, useHotelBooking } from "./useHotelBooking";

const hotel = createTestHotel({ id: "hotel-1" });

describe("useHotelBooking", () => {
    beforeEach(() => sessionStorage.clear());

    it("returns one shared date error for missing or invalid stay ranges", () => {
        expect(getDateError("", "2035-05-12"))
            .toBe("Please select valid check-in and check-out dates.");
        expect(getDateError("2035-05-10", ""))
            .toBe("Please select valid check-in and check-out dates.");
        expect(getDateError("2035-05-10", "2035-05-10"))
            .toBe("Please select valid check-in and check-out dates.");
        expect(getDateError("2035-05-12", "2035-05-10"))
            .toBe("Please select valid check-in and check-out dates.");
        expect(getDateError("2035-05-10", "2035-05-12")).toBeNull();
    });

    it("validates room selection and stay dates before checking availability", async () => {
        let availabilityRequestCount = 0;
        server.use(
            http.get(`${API_BASE_URL}/bookings/check-availability`, () => {
                availabilityRequestCount += 1;
                return HttpResponse.json({ isAvailable: true });
            })
        );
        const { result } = renderHook(() => useHotelBooking(createProps()));

        await act(async () => result.current.handleCheckAvailability());
        expect(result.current.error).toBe("Please select a room.");

        act(() => {
            result.current.setSelectedRoomId("room-1");
            result.current.setCheckIn("2035-05-10");
            result.current.setCheckOut("2035-05-10");
        });
        await act(async () => result.current.handleCheckAvailability());

        expect(result.current.error)
            .toBe("Please select valid check-in and check-out dates.");
        expect(availabilityRequestCount).toBe(0);
    });

    it("uses the shared date error before opening booking confirmation", async () => {
        const { result } = renderHook(() => useHotelBooking(createProps()));

        act(() => {
            result.current.setSelectedRoomId("room-1");
            result.current.setCheckIn("2035-05-12");
            result.current.setCheckOut("2035-05-10");
        });
        await act(async () => result.current.handleBookingClick());

        expect(result.current.error)
            .toBe(getDateError("2035-05-12", "2035-05-10"));
        expect(result.current.showConfirmation).toBe(false);
    });

    it.each([
        [true, "This room is available for your selected dates."],
        [false, "This room is not available for your selected dates."],
    ])(
        "reports whether the selected room is available: %s",
        async (isAvailable, expectedMessage) => {
            let availabilityUrl: URL | undefined;
            server.use(
                http.get(
                    `${API_BASE_URL}/bookings/check-availability`,
                    ({ request }) => {
                        availabilityUrl = new URL(request.url);
                        return HttpResponse.json({ isAvailable });
                    }
                )
            );
            const { result } = renderHook(() => useHotelBooking(createProps()));

            act(() => setStay(result.current));
            await act(async () => result.current.handleCheckAvailability());

            expect(result.current.availabilityConfirmed).toBe(isAvailable);
            expect(result.current.availabilityMessage).toBe(expectedMessage);
            expect(availabilityUrl?.searchParams.get("roomId")).toBe("room-1");
            expect(availabilityUrl?.searchParams.get("checkIn")).toBe("2035-05-10");
            expect(availabilityUrl?.searchParams.get("checkOut")).toBe("2035-05-12");
        }
    );

    it("creates a server-priced booking before showing confirmation and then starts checkout", async () => {
        let submittedRequest: Record<string, unknown> | undefined;
        server.use(
            http.get(`${API_BASE_URL}/bookings/check-availability`, () =>
                HttpResponse.json({ isAvailable: true })
            ),
            http.post(`${API_BASE_URL}/bookings`, async ({ request }) => {
                submittedRequest = await request.json() as Record<string, unknown>;
                return HttpResponse.json(createTestBooking({
                    id: "booking-created",
                    hotelId: hotel.id,
                    roomId: "room-1",
                }));
            }),
            http.post(
                `${API_BASE_URL}/payments/bookings/booking-created/checkout`,
                () => HttpResponse.json({
                    checkoutUrl: "https://checkout.example.com/session",
                    paymentIntentId: "pi_test",
                }),
            ),
        );
        const { result } = renderHook(() => useHotelBooking(createProps()));

        act(() => setStay(result.current));
        await act(async () => result.current.handleCheckAvailability());
        await act(async () => result.current.handleBookingClick());
        expect(result.current.showConfirmation).toBe(true);
        expect(result.current.confirmationBooking?.totalPrice).toBe(240);

        await act(async () => result.current.handleConfirmBooking());

        expect(submittedRequest).toEqual({
            hotelId: hotel.id,
            roomId: "room-1",
            checkIn: "2035-05-10",
            checkOut: "2035-05-12",
            numberOfGuests: 2,
        });
        expect(result.current.showConfirmation).toBe(false);
    });

    it("shows failed booking requests without opening confirmation", async () => {
        server.use(
            http.get(`${API_BASE_URL}/bookings/check-availability`, () =>
                HttpResponse.json({ isAvailable: true })
            ),
            http.post(`${API_BASE_URL}/bookings`, () =>
                HttpResponse.json(
                    { message: "The room is no longer available." },
                    { status: 409 }
                )
            )
        );
        const { result } = renderHook(() => useHotelBooking(createProps()));

        act(() => setStay(result.current));
        await act(async () => result.current.handleCheckAvailability());
        await act(async () => result.current.handleBookingClick());

        expect(result.current.error).toBe("The room is no longer available.");
        expect(result.current.showConfirmation).toBe(false);
    });

    it("passes the booking draft to login when the user is unauthenticated", async () => {
        const onLoginRequired = vi.fn();
        server.use(
            http.get(`${API_BASE_URL}/bookings/check-availability`, () =>
                HttpResponse.json({ isAvailable: true })
            )
        );
        const { result } = renderHook(() => useHotelBooking(createProps({
            isAuthenticated: false,
            onLoginRequired,
        })));

        act(() => setStay(result.current));
        await act(async () => result.current.handleCheckAvailability());
        await act(async () => result.current.handleBookingClick());

        expect(onLoginRequired).toHaveBeenCalledWith({
            hotelId: hotel.id,
            roomId: "room-1",
            checkIn: "2035-05-10",
            checkOut: "2035-05-12",
            numberOfGuests: 2,
        } satisfies BookingDraft);
    });

    it("cancels the unpaid booking request when confirmation is dismissed", async () => {
        let cancellationRequested = false;
        server.use(
            http.get(`${API_BASE_URL}/bookings/check-availability`, () =>
                HttpResponse.json({ isAvailable: true })
            ),
            http.post(`${API_BASE_URL}/bookings`, () =>
                HttpResponse.json(createTestBooking({ id: "booking-to-cancel" }))
            ),
            http.put(`${API_BASE_URL}/bookings/booking-to-cancel/cancel`, () => {
                cancellationRequested = true;
                return new HttpResponse(null, { status: 204 });
            })
        );
        const { result } = renderHook(() => useHotelBooking(createProps()));

        act(() => setStay(result.current));
        await act(async () => result.current.handleCheckAvailability());
        await act(async () => result.current.handleBookingClick());
        await act(async () => result.current.handleCloseConfirmation());

        expect(cancellationRequested).toBe(true);
        expect(result.current.confirmationBooking).toBeNull();
        expect(result.current.showConfirmation).toBe(false);
    });

    it("restores and consumes a saved booking draft after authentication", async () => {
        const draft: BookingDraft = {
            hotelId: hotel.id,
            roomId: "room-9",
            checkIn: "2035-06-01",
            checkOut: "2035-06-03",
            numberOfGuests: 3,
        };
        sessionStorage.setItem("bookingDraft", JSON.stringify(draft));

        const { result, rerender } = renderHook(
            (props: ReturnType<typeof createProps>) => useHotelBooking(props),
            { initialProps: createProps({ isAuthenticated: false }) }
        );

        rerender(createProps({ isAuthenticated: true }));

        await waitFor(() => {
            expect(result.current.selectedRoomId).toBe("room-9");
            expect(result.current.checkIn).toBe("2035-06-01");
            expect(result.current.checkOut).toBe("2035-06-03");
            expect(result.current.numberOfGuests).toBe(3);
        });
        expect(sessionStorage.getItem("bookingDraft")).toBeNull();
    });
});

function setStay(
    booking: ReturnType<typeof useHotelBooking>
) {
    booking.setSelectedRoomId("room-1");
    booking.setCheckIn("2035-05-10");
    booking.setCheckOut("2035-05-12");
    booking.setNumberOfGuests(2);
}

function createProps(overrides: {
    isAuthenticated?: boolean;
    onLoginRequired?: (draft: BookingDraft) => void;
    onBookingCreated?: (bookingId: string) => void;
} = {}) {
    return {
        hotel,
        isAuthenticated: overrides.isAuthenticated ?? true,
        onLoginRequired: overrides.onLoginRequired ?? vi.fn(),
        onBookingCreated: overrides.onBookingCreated ?? vi.fn(),
    };
}
