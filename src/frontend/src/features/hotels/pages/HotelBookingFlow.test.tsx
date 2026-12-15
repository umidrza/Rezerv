import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { addDays, format, startOfDay } from "date-fns";
import { Route, Routes } from "react-router";
import { HttpResponse, http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import API_BASE_URL from "../../../services/api";
import {
    createTestBooking,
    createTestHotel,
    createTestRoom,
    createTestRoomType,
    createTestUser,
} from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import LoginPage from "../../auth/pages/LoginPage";
import HotelDetailsPage from "./HotelDetailsPage";

const hotel = createTestHotel({
    id: "booking-hotel",
    name: "Booking Hotel",
});
const roomType = createTestRoomType({
    id: "booking-room-type",
    hotelId: hotel.id,
});
const room = createTestRoom({
    id: "booking-room",
    roomTypeId: roomType.id,
    roomNumber: "305",
    floor: 3,
});

describe("hotel booking flow", () => {
    beforeEach(() => sessionStorage.clear());

    it("explains the unpaid booking lifecycle after checkout cancellation", async () => {
        configureHotelApi();

        renderBookingFlow(
            createTestUser(),
            `/hotels/${hotel.id}?payment=cancelled&bookingId=booking-cancelled`
        );

        expect(await screen.findByText(
            "Checkout was cancelled. Your booking request remains submitted and unpaid; it expires after 30 minutes. You can cancel it from My Bookings."
        ))
            .toHaveTextContent(
                "Checkout was cancelled. Your booking request remains submitted and unpaid; it expires after 30 minutes. You can cancel it from My Bookings."
            );
    });

    it("selects a room and dates, checks availability, and submits a booking", async () => {
        configureHotelApi();
        let submittedBooking: Record<string, unknown> | undefined;
        let checkoutRequested = false;
        server.use(
            http.get(`${API_BASE_URL}/bookings/check-availability`, () =>
                HttpResponse.json({ isAvailable: true })
            ),
            http.post(`${API_BASE_URL}/bookings`, async ({ request }) => {
                submittedBooking = await request.json() as Record<string, unknown>;
                return HttpResponse.json(createTestBooking({
                    id: "new-booking",
                    hotelId: hotel.id,
                    roomId: room.id,
                }));
            }),
            http.post(`${API_BASE_URL}/payments/bookings/new-booking/checkout`, () => {
                checkoutRequested = true;
                return HttpResponse.json({
                    checkoutUrl: "https://checkout.example.com/session",
                    paymentIntentId: "pi_test",
                });
            }),
            http.put(`${API_BASE_URL}/bookings/new-booking/cancel`, () =>
                new HttpResponse(null, { status: 204 })
            )
        );
        const user = userEvent.setup();

        renderBookingFlow(createTestUser());

        await selectRoomDatesAndAvailability(user);
        expect(await screen.findByText(
            "This room is available for your selected dates."
        )).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Request booking" }));
        expect(await screen.findByRole("dialog", {
            name: "Review your booking",
        })).toBeInTheDocument();

        expect(screen.getByText("$240.00")).toBeInTheDocument();
        expect(screen.getByText("Nights").parentElement).toHaveTextContent("2");

        await user.click(screen.getByRole("button", { name: "Cancel request" }));
        await waitFor(() =>
            expect(screen.getByRole("button", { name: "Request booking" }))
                .toHaveFocus()
        );
        await user.click(screen.getByRole("button", { name: "Check availability" }));
        await user.click(screen.getByRole("button", { name: "Request booking" }));
        expect(await screen.findByRole("dialog", {
            name: "Review your booking",
        })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Continue to payment" }));

        await waitFor(() => expect(checkoutRequested).toBe(true));
        expect(submittedBooking).toMatchObject({
            hotelId: hotel.id,
            roomId: room.id,
            numberOfGuests: 2,
        });
        expect(submittedBooking?.checkIn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(submittedBooking?.checkOut).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it("redirects unauthenticated customers to login and restores their draft", async () => {
        configureHotelApi();
        server.use(
            http.get(`${API_BASE_URL}/bookings/check-availability`, () =>
                HttpResponse.json({ isAvailable: true })
            ),
            http.post(`${API_BASE_URL}/auth/login`, () =>
                HttpResponse.json(createTestUser({
                    name: "Returning Guest",
                }))
            )
        );
        const user = userEvent.setup();

        renderBookingFlow();

        const stay = await selectRoomDatesAndAvailability(user);
        expect(await screen.findByText(
            "This room is available for your selected dates."
        )).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Request booking" }));

        expect(await screen.findByRole("heading", { name: "Welcome back" }))
            .toBeInTheDocument();
        expect(JSON.parse(sessionStorage.getItem("bookingDraft") ?? "null"))
            .toEqual({
                hotelId: hotel.id,
                roomId: room.id,
                checkIn: stay.checkIn,
                checkOut: stay.checkOut,
                numberOfGuests: 2,
            });

        await user.type(screen.getByLabelText("Email address"), "guest@example.com");
        await user.type(screen.getByLabelText("Password"), "password123");
        await user.click(screen.getByRole("button", { name: "Sign in" }));

        expect(await screen.findByRole("heading", { name: "Booking Hotel" }))
            .toBeInTheDocument();
        expect(await screen.findByRole("radio", { name: /Room 305/ }))
            .toBeChecked();
        expect(screen.getByRole("button", {
            name: format(parseDate(stay.checkIn), "dd MMM yyyy"),
        })).toBeInTheDocument();
        expect(screen.getByRole("button", {
            name: format(parseDate(stay.checkOut), "dd MMM yyyy"),
        })).toBeInTheDocument();
        expect(sessionStorage.getItem("bookingDraft")).toBeNull();
    });

    it("prevents booking submission when the room is unavailable", async () => {
        configureHotelApi();
        let bookingRequestCount = 0;
        server.use(
            http.get(`${API_BASE_URL}/bookings/check-availability`, () =>
                HttpResponse.json({ isAvailable: false })
            ),
            http.post(`${API_BASE_URL}/bookings`, () => {
                bookingRequestCount += 1;
                return HttpResponse.json(createTestBooking());
            })
        );
        const user = userEvent.setup();

        renderBookingFlow(createTestUser());

        await selectRoomDatesAndAvailability(user);
        expect(await screen.findByText(
            "This room is not available for your selected dates."
        )).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Request booking" }));

        expect(screen.getByText("Please check room availability first."))
            .toHaveTextContent("Please check room availability first.");
        expect(screen.queryByRole("dialog", {
            name: "Review your booking",
        })).not.toBeInTheDocument();
        expect(bookingRequestCount).toBe(0);
    });

    it("shows a booking API error and does not navigate away", async () => {
        configureHotelApi();
        server.use(
            http.get(`${API_BASE_URL}/bookings/check-availability`, () =>
                HttpResponse.json({ isAvailable: true })
            ),
            http.post(`${API_BASE_URL}/bookings`, () =>
                HttpResponse.json(
                    { message: "The selected room was just booked." },
                    { status: 409 }
                )
            )
        );
        const user = userEvent.setup();

        renderBookingFlow(createTestUser());

        await selectRoomDatesAndAvailability(user);
        expect(await screen.findByText(
            "This room is available for your selected dates."
        )).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Request booking" }));

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("The selected room was just booked.");
        expect(screen.getByRole("heading", { name: "Booking Hotel" }))
            .toBeInTheDocument();
    });
});

async function selectRoomDatesAndAvailability(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole("radio", { name: /Room 305/ }));

    const checkIn = addDays(startOfDay(new Date()), 1);
    const checkOut = addDays(checkIn, 2);
    await user.click(screen.getAllByRole("button", {
        name: "Select check-in date",
    })[0]);
    await user.click(getCalendarDayButton(checkIn));
    await user.click(screen.getByRole("button", {
        name: "Select check-out date",
    }));
    await user.click(getCalendarDayButton(checkOut));

    const guests = screen.getByRole("spinbutton");
    await user.click(guests);
    await user.keyboard("{Control>}a{/Control}2");
    await user.click(screen.getByRole("button", {
        name: "Check availability",
    }));

    return {
        checkIn: format(checkIn, "yyyy-MM-dd"),
        checkOut: format(checkOut, "yyyy-MM-dd"),
    };
}

function getCalendarDayButton(date: Date) {
    const calendarDay = document.querySelector<HTMLButtonElement>(
        `[data-day="${date.toLocaleDateString()}"]`
    );
    if (!calendarDay) {
        throw new Error(`Could not find calendar day ${date.toLocaleDateString()}.`);
    }

    return calendarDay;
}

function configureHotelApi() {
    server.use(
        http.get(`${API_BASE_URL}/hotels/:hotelId`, () =>
            HttpResponse.json(hotel)
        ),
        http.get(`${API_BASE_URL}/roomtypes/hotel/:hotelId`, () =>
            HttpResponse.json([roomType])
        ),
        http.get(`${API_BASE_URL}/rooms/roomtype/:roomTypeId`, () =>
            HttpResponse.json([room])
        ),
        http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () =>
            HttpResponse.json([])
        ),
        http.get(`${API_BASE_URL}/hotels/:hotelId/reviews`, () =>
            HttpResponse.json([])
        ),
        http.get(`${API_BASE_URL}/hotels/:hotelId/reviews/eligibility`, () =>
            HttpResponse.json(false)
        ),
        http.get(`${API_BASE_URL}/favorites/:hotelId/status`, () =>
            HttpResponse.json(false)
        )
    );
}

function renderBookingFlow(
    user?: ReturnType<typeof createTestUser>,
    route = `/hotels/${hotel.id}`
) {
    return renderWithProviders(
        <Routes>
            <Route path="/hotels/:id" element={<HotelDetailsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/my-bookings" element={<p>My bookings page</p>} />
        </Routes>,
        {
            route,
            ...(user ? { user } : {}),
        }
    );
}

function parseDate(value: string) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}
