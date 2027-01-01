import type { Booking } from "../../bookings";
import type { LucideIcon } from "lucide-react";

export interface Dashboard {
    totalBookings: number;
    pendingBookings: number;
    approvedBookings: number;
    totalHotels: number;
    activeHotels: number;
    totalUsers: number;
    recentBookings: Booking[];
    managerAnalytics?: ManagerDashboardAnalytics | null;
}

export interface DashboardStatistic {
    label: string;
    value: number;
    icon: LucideIcon;
    tone?: "orange" | "green" | "neutral" | "red";
    hint?: string;
}

export interface ManagerDashboardAnalytics {
    totalRooms: number;
    activeBookings: number;
    checkInsToday: number;
    monthlyRevenue: number;
    averageBookingValue: number;
    activeRooms: number;
    occupiedRooms: number;
    averageReviewRating: number;
    totalReviewCount: number;
    propertyMetrics: ManagerDashboardPropertyMetric[];
    monthlyMetrics: ManagerDashboardMonth[];
    bookingStatuses: ManagerDashboardStatus[];
    mostBookedRoomTypes: ManagerDashboardRoomType[];
    recentReviews: ManagerDashboardReview[];
    recentReservations: ManagerDashboardReservation[];
}

export interface ManagerDashboardPropertyMetric {
    hotelId: string;
    totalBookings: number;
    totalRoomTypes: number;
    totalRooms: number;
    activeRooms: number;
    occupiedRooms: number;
    monthlyRevenue: number;
}

export interface ManagerDashboardMonth {
    month: string;
    bookingCount: number;
    revenue: number;
}

export interface ManagerDashboardStatus {
    status: string;
    count: number;
}

export interface ManagerDashboardRoomType {
    roomTypeId: string;
    hotelId: string;
    name: string;
    hotelName: string;
    pricePerNight: number;
    bookingCount: number;
}

export interface ManagerDashboardReview {
    id: string;
    guestName: string;
    hotelName: string;
    rating: number;
    comment: string;
    createdAt: string;
}

export interface ManagerDashboardReservation {
    id: string;
    hotelId: string;
    guestName: string;
    hotelName: string;
    roomTypeName: string;
    checkIn: string;
    checkOut: string;
    createdAt: string;
    status: string;
    paymentStatus: string;
    totalPrice: number;
}