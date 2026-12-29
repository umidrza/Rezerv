
import type { BookingDraft } from "../types/booking";

export const BOOKING_STATUSES = [
    "Draft",
    "Submitted",
    "Approved",
    "Rejected",
    "Cancelled",
    "Completed",
] as const;

export type BookingStatus = typeof BOOKING_STATUSES[number];

export const BOOKING_STATUS_OPTIONS = ["All", ...BOOKING_STATUSES] as const;

export function isSubmittedStatus(status: string | number): boolean {
    return getStatusLabel(status) === "Submitted";
}

export function getStatusLabel(status: string | number): string {
    if (typeof status === "number") {
        return BOOKING_STATUSES[status] ?? "Unknown";
    }

    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

export type BookingStatusStyleVariant = "default" | "dashboard";

export function getStatusStyle(
    status: string,
    variant: BookingStatusStyleVariant = "default",
): string {
    if (variant === "dashboard") {
        switch (status.toLowerCase()) {
            case "approved":
                return "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-200";

            case "submitted":
                return "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-200";

            case "rejected":
                return "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-200";

            default:
                return "bg-muted text-foreground";
        }
    }

    switch (status.toLowerCase()) {
        case "approved":
            return "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-200";

        case "submitted":
            return "bg-brand-subtle text-brand-accent-text";

        case "rejected":
        case "cancelled":
            return "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-200";

        case "completed":
            return "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-200";

        default:
            return "bg-muted text-foreground";
    }
}

export function canCancelBooking(status: string | number): boolean {
    return ["Submitted", "Approved"].includes(getStatusLabel(status));
}

export function formatBookingDate(date: string): string {
    const [year, month, day] = date.slice(0, 10).split("-").map(Number);
    if (!year || !month || !day) return new Date(date).toLocaleDateString();

    return new Date(year, month - 1, day).toLocaleDateString();
}

export function calculateNights(checkIn: string, checkOut: string): number {
    const start = new Date(checkIn);
    const end = new Date(checkOut);

    return Math.max(
        0,
        Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    );
}

export function toInputDate(date: Date): string {
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export function getDateError(checkIn: string, checkOut: string): string | null {
    if (!checkIn || !checkOut || checkOut <= checkIn) {
        return "Please select valid check-in and check-out dates.";
    }

    if (checkIn < toInputDate(new Date())) {
        return "Check-in cannot be in the past.";
    }

    return null;
}

export interface BookingValidationInput {
    roomId: string;
    checkIn: string;
    checkOut: string;
    numberOfGuests: number;
    roomCapacity?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseBookingDraft(
    serializedDraft: string,
    expectedHotelId: string,
): BookingDraft | null {
    let value: unknown;
    try {
        value = JSON.parse(serializedDraft);
    } catch {
        return null;
    }

    if (!isRecord(value)) return null;

    const draft = value;
    const isDate = (date: unknown): date is string =>
        typeof date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) &&
        new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;

    if (
        draft.hotelId !== expectedHotelId ||
        typeof draft.roomId !== "string" ||
        !draft.roomId ||
        !isDate(draft.checkIn) ||
        !isDate(draft.checkOut) ||
        draft.checkOut <= draft.checkIn ||
        typeof draft.numberOfGuests !== "number" ||
        !Number.isInteger(draft.numberOfGuests) ||
        draft.numberOfGuests < 1
    ) {
        return null;
    }

    return {
        hotelId: expectedHotelId,
        roomId: draft.roomId,
        checkIn: draft.checkIn,
        checkOut: draft.checkOut,
        numberOfGuests: draft.numberOfGuests,
    };
}

export function validateBookingRequest({
    roomId,
    checkIn,
    checkOut,
    numberOfGuests,
    roomCapacity,
}: BookingValidationInput): string | null {
    if (!roomId) {
        return "Please select a room.";
    }

    const dateError = getDateError(checkIn, checkOut);
    if (dateError) return dateError;

    if (numberOfGuests < 1) {
        return "Please select at least one guest.";
    }

    if (roomCapacity !== undefined && numberOfGuests > roomCapacity) {
        return `This room type accommodates up to ${roomCapacity} guests.`;
    }

    return null;
}
