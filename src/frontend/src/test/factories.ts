import type { AuthUser } from "../features/auth";
import type { Booking } from "../features/bookings";
import type { Dashboard } from "../features/dashboard";
import type {
    Hotel,
    HotelImage,
    HotelReview,
    Room,
    RoomType,
} from "../features/hotels";

export function createTestUser(
    overrides: Partial<AuthUser> = {}
): AuthUser {
    return {
        id: "user-1",
        email: "guest@example.com",
        name: "Guest User",
        roles: ["Customer"],
        ...overrides,
    };
}

export function createTestHotel(overrides: Partial<Hotel> = {}): Hotel {
    return {
        id: "hotel-1",
        name: "Test Hotel",
        description: "A hotel for tests.",
        address: "1 Test Road",
        city: "Test City",
        country: "Test Country",
        starRating: 4,
        hotelType: "Hotel",
        contactEmail: "contact@example.test",
        contactPhone: "+1 555 123 4567",
        seoTitle: "Test Hotel",
        seoDescription: "A hotel for tests.",
        checkInTime: "15:00",
        checkOutTime: "11:00",
        cancellationPolicy: "Flexible",
        houseRules: "",
        facilities: [],
        updatedAt: "2026-12-01T12:00:00Z",
        primaryImageId: null,
        primaryImageUrl: null,
        isActive: true,
        averageRating: 0,
        reviewCount: 0,
        ...overrides,
    };
}

export function createTestHotelImage(
    overrides: Partial<HotelImage> = {}
): HotelImage {
    return {
        id: "image-1",
        hotelId: "hotel-1",
        imageUrl: "https://example.test/hotel.jpg",
        ...overrides,
    };
}

export function createTestRoomType(
    overrides: Partial<RoomType> = {}
): RoomType {
    return {
        id: "room-type-1",
        hotelId: "hotel-1",
        name: "Standard",
        description: "Standard room.",
        capacity: 2,
        pricePerNight: 120,
        ...overrides,
    };
}

export function createTestRoom(overrides: Partial<Room> = {}): Room {
    return {
        id: "room-1",
        roomTypeId: "room-type-1",
        roomNumber: "101",
        floor: 1,
        isActive: true,
        ...overrides,
    };
}

export function createTestBooking(
    overrides: Partial<Booking> = {}
): Booking {
    return {
        id: "booking-1",
        userId: "user-1",
        hotelId: "hotel-1",
        hotelName: "Test Hotel",
        roomId: "room-1",
        roomNumber: "101",
        roomTypeName: "Standard",
        checkIn: "2030-05-10T00:00:00.000Z",
        checkOut: "2030-05-12T00:00:00.000Z",
        numberOfGuests: 2,
        pricePerNight: 120,
        totalPrice: 240,
        status: "Submitted",
        createdAt: "2030-04-01T00:00:00.000Z",
        paymentStatus: "Pending",
        refundedAmount: 0,
        ...overrides,
    };
}

export function createTestHotelReview(
    overrides: Partial<HotelReview> = {}
): HotelReview {
    return {
        id: "review-1",
        hotelId: "hotel-1",
        userId: "user-1",
        userName: "Guest User",
        rating: 5,
        comment: "A lovely stay.",
        createdAt: "2030-05-13T00:00:00.000Z",
        ...overrides,
    };
}

export function createTestDashboard(
    overrides: Partial<Dashboard> = {}
): Dashboard {
    return {
        totalBookings: 0,
        pendingBookings: 0,
        approvedBookings: 0,
        totalHotels: 0,
        activeHotels: 0,
        totalUsers: 0,
        recentBookings: [],
        managerAnalytics: {
            totalRooms: 0,
            activeBookings: 0,
            checkInsToday: 0,
            monthlyRevenue: 0,
            averageBookingValue: 0,
            activeRooms: 0,
            occupiedRooms: 0,
            averageReviewRating: 0,
            totalReviewCount: 0,
            propertyMetrics: [],
            monthlyMetrics: [],
            bookingStatuses: [],
            mostBookedRoomTypes: [],
            recentReviews: [],
            recentReservations: [],
        },
        ...overrides,
    };
}
