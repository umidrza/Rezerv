
export interface CreateBookingRequest {
    hotelId: string;
    roomId: string;
    checkIn: string;
    checkOut: string;
    numberOfGuests: number;
}

export interface Booking extends CreateBookingRequest {
    id: string;
    userId: string;
    hotelName: string;
    roomNumber: string;
    roomTypeName: string;
    pricePerNight: number;
    totalPrice: number;
    status: BookingStatus;
    createdAt: string;
    paymentStatus: "Pending" | "Processing" | "Paid" | "Failed" | "Refunded" | "PartiallyRefunded";
    refundedAmount: number;
}

export type BookingStatusName =
    | "Draft"
    | "Submitted"
    | "Approved"
    | "Rejected"
    | "Cancelled"
    | "Completed";

export type BookingStatus = BookingStatusName | number;

export type BookingDraft = CreateBookingRequest;
