
const bookingStatuses = [
    "Draft",
    "Submitted",
    "Approved",
    "Rejected",
    "Cancelled",
    "Completed",
];

export function getStatusLabel(status: string | number): string {
    if (typeof status === "number") {
        return bookingStatuses[status] ?? "Unknown";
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
                return "bg-emerald-50 text-emerald-700";

            case "submitted":
                return "bg-amber-50 text-amber-700";

            case "rejected":
                return "bg-red-50 text-red-700";

            default:
                return "bg-slate-100 text-slate-700";
        }
    }

    switch (status.toLowerCase()) {
        case "approved":
            return "bg-green-100 text-green-700";

        case "submitted":
            return "bg-orange-100 text-orange-700";

        case "rejected":
        case "cancelled":
            return "bg-red-100 text-red-700";

        case "completed":
            return "bg-blue-100 text-blue-700";

        default:
            return "bg-slate-100 text-slate-700";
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
