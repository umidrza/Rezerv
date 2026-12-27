namespace Rezerv.Application.DTOs.Dashboard;

public sealed record ManagerDashboardAnalyticsDto(
    int TotalRooms,
    int ActiveBookings,
    int CheckInsToday,
    decimal MonthlyRevenue,
    decimal AverageBookingValue,
    int ActiveRooms,
    int OccupiedRooms,
    double AverageReviewRating,
    int TotalReviewCount,
    IReadOnlyList<ManagerDashboardPropertyMetricDto> PropertyMetrics,
    IReadOnlyList<ManagerDashboardMonthDto> MonthlyMetrics,
    IReadOnlyList<ManagerDashboardStatusDto> BookingStatuses,
    IReadOnlyList<ManagerDashboardRoomTypeDto> MostBookedRoomTypes,
    IReadOnlyList<ManagerDashboardReviewDto> RecentReviews,
    IReadOnlyList<ManagerDashboardReservationDto> RecentReservations);

/// <summary>Operational metrics for one hotel in the manager's portfolio.</summary>
public sealed record ManagerDashboardPropertyMetricDto(
    Guid HotelId,
    int TotalBookings,
    int TotalRoomTypes,
    int TotalRooms,
    int ActiveRooms,
    int OccupiedRooms,
    decimal MonthlyRevenue);

/// <summary>A UTC calendar month's booking count and net revenue.</summary>
public sealed record ManagerDashboardMonthDto(
    DateTimeOffset Month,
    int BookingCount,
    decimal Revenue);

/// <summary>The count of manager bookings in one booking status.</summary>
public sealed record ManagerDashboardStatusDto(string Status, int Count);

/// <summary>A popular room type in the manager's hotel portfolio.</summary>
public sealed record ManagerDashboardRoomTypeDto(
    Guid RoomTypeId,
    Guid HotelId,
    string Name,
    string HotelName,
    decimal PricePerNight,
    int BookingCount);

/// <summary>A recent review for a hotel managed by the authenticated user.</summary>
public sealed record ManagerDashboardReviewDto(
    Guid Id,
    string GuestName,
    string HotelName,
    int Rating,
    string Comment,
    DateTimeOffset CreatedAt);

/// <summary>A recent reservation for a hotel managed by the authenticated user.</summary>
public sealed record ManagerDashboardReservationDto(
    Guid Id,
    Guid HotelId,
    string GuestName,
    string HotelName,
    string RoomTypeName,
    DateTimeOffset CheckIn,
    DateTimeOffset CheckOut,
    DateTimeOffset CreatedAt,
    string Status,
    string PaymentStatus,
    decimal TotalPrice);
