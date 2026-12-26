import { describe, expect, it } from "vitest";
import {
    calculateNights,
    canCancelBooking,
    formatBookingDate,
    getDateError,
    validateBookingRequest,
    BOOKING_STATUS_OPTIONS,
    isSubmittedStatus,
} from "./bookingUtils";

describe("booking utilities", () => {
    it("rejects missing, equal, or reversed stay dates", () => {
        const invalidDateMessage = "Please select valid check-in and check-out dates.";

        expect(getDateError("", "2035-05-12")).toBe(invalidDateMessage);
        expect(getDateError("2035-05-10", "")).toBe(invalidDateMessage);
        expect(getDateError("2035-05-10", "2035-05-10"))
            .toBe(invalidDateMessage);
        expect(getDateError("2035-05-12", "2035-05-10"))
            .toBe(invalidDateMessage);
        expect(getDateError("2035-05-10", "2035-05-12")).toBeNull();
    });

    it("calculates positive stay duration and clamps reversed dates to zero", () => {
        expect(calculateNights("2030-10-10", "2030-10-13")).toBe(3);
        expect(calculateNights("2030-10-13", "2030-10-10")).toBe(0);
    });

    it("formats UTC booking timestamps using their stored calendar date", () => {
        expect(formatBookingDate("2030-10-10T00:00:00.000Z"))
            .toBe(formatBookingDate("2030-10-10"));
    });

    it("allows cancellation for submitted and approved reservations", () => {
        expect(canCancelBooking("Submitted")).toBe(true);
        expect(canCancelBooking("Approved")).toBe(true);
        expect(canCancelBooking(2)).toBe(true);
        expect(canCancelBooking("Rejected")).toBe(false);
        expect(canCancelBooking(4)).toBe(false);
        expect(canCancelBooking("Completed")).toBe(false);
    });

    it("provides centralized status options and submitted-status detection", () => {
        expect(BOOKING_STATUS_OPTIONS).toEqual([
            "All",
            "Draft",
            "Submitted",
            "Approved",
            "Rejected",
            "Cancelled",
            "Completed",
        ]);
        expect(isSubmittedStatus("Submitted")).toBe(true);
        expect(isSubmittedStatus(1)).toBe(true);
        expect(isSubmittedStatus("Approved")).toBe(false);
    });

    it("validates selected rooms, stay dates, guests, and room capacity", () => {
        expect(validateBookingRequest({
            roomId: "",
            checkIn: "2035-05-10",
            checkOut: "2035-05-12",
            numberOfGuests: 2,
        })).toBe("Please select a room.");

        expect(validateBookingRequest({
            roomId: "room-1",
            checkIn: "2035-05-12",
            checkOut: "2035-05-10",
            numberOfGuests: 2,
        })).toBe("Please select valid check-in and check-out dates.");

        expect(validateBookingRequest({
            roomId: "room-1",
            checkIn: "2035-05-10",
            checkOut: "2035-05-12",
            numberOfGuests: 0,
        })).toBe("Please select at least one guest.");

        expect(validateBookingRequest({
            roomId: "room-1",
            checkIn: "2035-05-10",
            checkOut: "2035-05-12",
            numberOfGuests: 3,
            roomCapacity: 2,
        })).toBe("This room type accommodates up to 2 guests.");

        expect(validateBookingRequest({
            roomId: "room-1",
            checkIn: "2035-05-10",
            checkOut: "2035-05-12",
            numberOfGuests: 2,
            roomCapacity: 2,
        })).toBeNull();
    });
});
