import type { Booking } from "../../bookings";

export interface Dashboard {
    totalBookings: number;
    pendingBookings: number;
    approvedBookings: number;
    totalHotels: number;
    activeHotels: number;
    totalUsers: number;
    recentBookings: Booking[];
}