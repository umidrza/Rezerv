import { describe, expect, it } from "vitest";
import {
    calculateNights,
    canCancelBooking,
    formatBookingDate,
} from "./bookingUtils";

describe("booking utilities", () => {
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
});
