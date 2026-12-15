import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createTestBooking } from "../../../test/factories";
import BookingConfirmationModal from "./BookingConfirmationModal";

describe("BookingConfirmationModal", () => {
    it("shows server-provided booking prices and the complete stay summary", () => {
        render(
            <BookingConfirmationModal
                isOpen
                hotelName="Riverside Hotel"
                booking={createTestBooking({
                    roomNumber: "508",
                    roomTypeName: "River Suite",
                    checkIn: "2035-05-10T00:00:00.000Z",
                    checkOut: "2035-05-12T00:00:00.000Z",
                    numberOfGuests: 3,
                    pricePerNight: 125.5,
                    totalPrice: 251,
                })}
                currency="USD"
                loading={false}
                error=""
                onClose={vi.fn()}
                onConfirm={vi.fn()}
            />
        );

        expect(screen.getByText("Riverside Hotel")).toBeInTheDocument();
        expect(screen.getByText("River Suite · Room 508")).toBeInTheDocument();
        expect(screen.getByText("Price per night").parentElement)
            .toHaveTextContent("$125.50");
        expect(screen.getByText("Total price").parentElement)
            .toHaveTextContent("$251.00");
        expect(screen.getByText("Nights").parentElement).toHaveTextContent("2");
        expect(screen.getByText("Guests").parentElement).toHaveTextContent("3");
        expect(screen.getByText("Currency").parentElement).toHaveTextContent("USD");
        expect(screen.getByRole("button", { name: "Continue to payment" }))
            .toBeEnabled();
    });

    it("shows loading and unavailable-price states without permitting checkout", () => {
        const { rerender } = render(
            <BookingConfirmationModal
                isOpen
                hotelName="Riverside Hotel"
                booking={null}
                currency="USD"
                loading
                error=""
                onClose={vi.fn()}
                onConfirm={vi.fn()}
            />
        );

        expect(screen.getByRole("status"))
            .toHaveTextContent("Loading price information...");
        expect(screen.getAllByRole("button", { name: "Please wait..." }))
            .toHaveLength(2);
        expect(screen.getAllByRole("button", { name: "Please wait..." })[1])
            .toBeDisabled();

        rerender(
            <BookingConfirmationModal
                isOpen
                hotelName="Riverside Hotel"
                booking={null}
                currency="USD"
                loading={false}
                error="Price information could not be loaded."
                onClose={vi.fn()}
                onConfirm={vi.fn()}
            />
        );

        expect(screen.getByRole("status"))
            .toHaveTextContent("Price information is unavailable.");
        expect(screen.getByRole("alert"))
            .toHaveTextContent("Price information could not be loaded.");
        expect(screen.getByRole("button", { name: "Continue to payment" }))
            .toBeDisabled();
    });
});
