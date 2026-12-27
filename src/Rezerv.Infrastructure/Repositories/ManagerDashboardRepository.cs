using Microsoft.EntityFrameworkCore;
using Rezerv.Application.DTOs.Dashboard;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;

namespace Rezerv.Infrastructure.Repositories;

public sealed class ManagerDashboardRepository : IManagerDashboardRepository
{
    private static readonly PaymentStatus[] RevenuePaymentStatuses =
    [
        PaymentStatus.Paid,
        PaymentStatus.PartiallyRefunded
    ];

    private static readonly BookingStatus[] PopularBookingStatuses =
    [
        BookingStatus.Submitted,
        BookingStatus.Approved,
        BookingStatus.Completed
    ];

    private readonly ApplicationDbContext _context;

    public ManagerDashboardRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<ManagerDashboardAnalyticsDto> GetAnalyticsAsync(
        Guid managerId,
        DateTimeOffset utcNow,
        CancellationToken cancellationToken = default)
    {
        var managedHotels = await _context.Hotels
            .AsNoTracking()
            .Where(hotel => hotel.HotelManagers
                .Any(manager => manager.UserId == managerId))
            .Select(hotel => new
            {
                hotel.Id,
                hotel.IsActive
            })
            .ToListAsync(cancellationToken);

        if (managedHotels.Count == 0)
        {
            return EmptyAnalytics();
        }

        var hotelIds = managedHotels.Select(hotel => hotel.Id).ToList();
        var now = utcNow.UtcDateTime;
        var todayStart = now.Date;
        var tomorrowStart = todayStart.AddDays(1);
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var nextMonthStart = monthStart.AddMonths(1);
        var firstTrendMonth = monthStart.AddMonths(-5);

        var managerBookings = _context.Bookings
            .AsNoTracking()
            .Where(booking => hotelIds.Contains(booking.HotelId));

        var bookingSummary = await managerBookings
            .GroupBy(_ => 1)
            .Select(group => new
            {
                ActiveBookings = group.Count(booking =>
                    booking.Status == BookingStatus.Submitted ||
                    booking.Status == BookingStatus.Approved),
                CheckInsToday = group.Count(booking =>
                    booking.Status == BookingStatus.Approved &&
                    booking.CheckIn >= todayStart &&
                    booking.CheckIn < tomorrowStart),
                MonthlyRevenue = group.Sum(booking =>
                    booking.CreatedAt >= monthStart &&
                    booking.CreatedAt < nextMonthStart &&
                    RevenuePaymentStatuses.Contains(booking.PaymentStatus)
                        ? booking.RefundedAmount >= booking.TotalPrice
                            ? 0m
                            : booking.TotalPrice - booking.RefundedAmount
                        : 0m),
                PaidRevenue = group.Sum(booking =>
                    RevenuePaymentStatuses.Contains(booking.PaymentStatus)
                        ? booking.RefundedAmount >= booking.TotalPrice
                            ? 0m
                            : booking.TotalPrice - booking.RefundedAmount
                        : 0m),
                PaidBookingCount = group.Count(booking =>
                    RevenuePaymentStatuses.Contains(booking.PaymentStatus))
            })
            .SingleOrDefaultAsync(cancellationToken);

        var propertyRoomRows = await _context.Rooms
            .AsNoTracking()
            .Where(room => hotelIds.Contains(room.RoomType.HotelId))
            .GroupBy(room => room.RoomType.HotelId)
            .Select(group => new
            {
                HotelId = group.Key,
                TotalRooms = group.Count(),
                ActiveRooms = group.Count(room =>
                    room.IsActive && room.RoomType.Hotel.IsActive),
                OccupiedRooms = group.Count(room =>
                    room.IsActive &&
                    room.RoomType.Hotel.IsActive &&
                    room.Bookings.Any(booking =>
                        booking.Status == BookingStatus.Approved &&
                        booking.CheckIn <= now &&
                        booking.CheckOut > now))
            })
            .ToListAsync(cancellationToken);

        var propertyRoomTypeCounts = await _context.RoomTypes
            .AsNoTracking()
            .Where(roomType => hotelIds.Contains(roomType.HotelId))
            .GroupBy(roomType => roomType.HotelId)
            .Select(group => new
            {
                HotelId = group.Key,
                TotalRoomTypes = group.Count()
            })
            .ToDictionaryAsync(
                row => row.HotelId,
                row => row.TotalRoomTypes,
                cancellationToken);

        var propertyBookingRows = await managerBookings
            .GroupBy(booking => booking.HotelId)
            .Select(group => new
            {
                HotelId = group.Key,
                TotalBookings = group.Count(),
                MonthlyRevenue = group.Sum(booking =>
                    booking.CreatedAt >= monthStart &&
                    booking.CreatedAt < nextMonthStart &&
                    RevenuePaymentStatuses.Contains(booking.PaymentStatus)
                        ? booking.RefundedAmount >= booking.TotalPrice
                            ? 0m
                            : booking.TotalPrice - booking.RefundedAmount
                        : 0m)
            })
            .ToDictionaryAsync(
                row => row.HotelId,
                cancellationToken);

        var monthlyRows = await managerBookings
            .Where(booking =>
                booking.CreatedAt >= firstTrendMonth &&
                booking.CreatedAt < nextMonthStart)
            .GroupBy(booking => new
            {
                booking.CreatedAt.Year,
                booking.CreatedAt.Month
            })
            .Select(group => new
            {
                group.Key.Year,
                group.Key.Month,
                BookingCount = group.Count(),
                Revenue = group.Sum(booking =>
                    RevenuePaymentStatuses.Contains(booking.PaymentStatus)
                        ? booking.RefundedAmount >= booking.TotalPrice
                            ? 0m
                            : booking.TotalPrice - booking.RefundedAmount
                        : 0m)
            })
            .ToListAsync(cancellationToken);

        var statusRows = await managerBookings
            .GroupBy(booking => booking.Status)
            .Select(group => new
            {
                Status = group.Key,
                Count = group.Count()
            })
            .ToListAsync(cancellationToken);

        var popularRoomTypes = await _context.Bookings
            .AsNoTracking()
            .Where(booking =>
                hotelIds.Contains(booking.HotelId) &&
                PopularBookingStatuses.Contains(booking.Status))
            .GroupBy(booking => new
            {
                booking.Room.RoomTypeId,
                booking.HotelId,
                RoomTypeName = booking.Room.RoomType.Name,
                HotelName = booking.Hotel.Name,
                booking.Room.RoomType.PricePerNight
            })
            .Select(group => new
            {
                group.Key.RoomTypeId,
                group.Key.HotelId,
                group.Key.RoomTypeName,
                group.Key.HotelName,
                group.Key.PricePerNight,
                BookingCount = group.Count()
            })
            .OrderByDescending(roomType => roomType.BookingCount)
            .ThenBy(roomType => roomType.RoomTypeName)
            .Take(3)
            .ToListAsync(cancellationToken);

        var reviewSummary = await _context.HotelReviews
            .AsNoTracking()
            .Where(review => hotelIds.Contains(review.HotelId))
            .GroupBy(_ => 1)
            .Select(group => new
            {
                AverageRating = group.Average(review => (double)review.Rating),
                ReviewCount = group.Count()
            })
            .SingleOrDefaultAsync(cancellationToken);

        var recentReviews = await (
                from review in _context.HotelReviews.AsNoTracking()
                join hotel in _context.Hotels.AsNoTracking()
                    on review.HotelId equals hotel.Id
                join guest in _context.Users.AsNoTracking()
                    on review.UserId equals guest.Id
                where hotelIds.Contains(review.HotelId)
                orderby review.CreatedAt descending
                select new
                {
                    review.Id,
                    GuestName = guest.FullName,
                    hotel.Name,
                    review.Rating,
                    review.Comment,
                    review.CreatedAt
                })
            .Take(3)
            .ToListAsync(cancellationToken);

        var recentReservations = await (
                from booking in managerBookings
                join guest in _context.Users.AsNoTracking()
                    on booking.UserId equals guest.Id
                orderby booking.CreatedAt descending
                select new
                {
                    booking.Id,
                    booking.HotelId,
                    GuestName = guest.FullName,
                    HotelName = booking.Hotel.Name,
                    RoomTypeName = booking.Room.RoomType.Name,
                    booking.CheckIn,
                    booking.CheckOut,
                    booking.CreatedAt,
                    booking.Status,
                    booking.PaymentStatus,
                    booking.TotalPrice
                })
            .Take(5)
            .ToListAsync(cancellationToken);

        var roomRowsByHotelId = propertyRoomRows.ToDictionary(row => row.HotelId);
        var propertyMetrics = managedHotels
            .Select(hotel =>
            {
                propertyBookingRows.TryGetValue(hotel.Id, out var bookingMetrics);
                roomRowsByHotelId.TryGetValue(hotel.Id, out var roomMetrics);
                propertyRoomTypeCounts.TryGetValue(
                    hotel.Id,
                    out var totalRoomTypes);
                var activeRooms = hotel.IsActive
                    ? roomMetrics?.ActiveRooms ?? 0
                    : 0;

                return new ManagerDashboardPropertyMetricDto(
                    hotel.Id,
                    bookingMetrics?.TotalBookings ?? 0,
                    totalRoomTypes,
                    roomMetrics?.TotalRooms ?? 0,
                    activeRooms,
                    hotel.IsActive ? roomMetrics?.OccupiedRooms ?? 0 : 0,
                    bookingMetrics?.MonthlyRevenue ?? 0m);
            })
            .ToList();

        return new ManagerDashboardAnalyticsDto(
            propertyMetrics.Sum(property => property.TotalRooms),
            bookingSummary?.ActiveBookings ?? 0,
            bookingSummary?.CheckInsToday ?? 0,
            bookingSummary?.MonthlyRevenue ?? 0m,
            bookingSummary is null || bookingSummary.PaidBookingCount == 0
                ? 0m
                : bookingSummary.PaidRevenue / bookingSummary.PaidBookingCount,
            propertyMetrics.Sum(property => property.ActiveRooms),
            propertyMetrics.Sum(property => property.OccupiedRooms),
            reviewSummary?.AverageRating ?? 0,
            reviewSummary?.ReviewCount ?? 0,
            propertyMetrics,
            Enumerable.Range(0, 6)
                .Select(offset => firstTrendMonth.AddMonths(offset))
                .Select(month => monthlyRows
                    .Where(row => row.Year == month.Year && row.Month == month.Month)
                    .Select(row => new ManagerDashboardMonthDto(
                        new DateTimeOffset(month),
                        row.BookingCount,
                        row.Revenue))
                    .FirstOrDefault() ??
                    new ManagerDashboardMonthDto(
                        new DateTimeOffset(month),
                        0,
                        0m))
                .ToList(),
            statusRows
                .OrderBy(row => row.Status)
                .Select(row => new ManagerDashboardStatusDto(
                    row.Status.ToString(),
                    row.Count))
                .ToList(),
            popularRoomTypes
                .Select(roomType => new ManagerDashboardRoomTypeDto(
                    roomType.RoomTypeId,
                    roomType.HotelId,
                    roomType.RoomTypeName,
                    roomType.HotelName,
                    roomType.PricePerNight,
                    roomType.BookingCount))
                .ToList(),
            recentReviews
                .Select(review => new ManagerDashboardReviewDto(
                    review.Id,
                    GetGuestName(review.GuestName),
                    review.Name,
                    review.Rating,
                    review.Comment,
                    AsUtcOffset(review.CreatedAt)))
                .ToList(),
            recentReservations
                .Select(booking => new ManagerDashboardReservationDto(
                    booking.Id,
                    booking.HotelId,
                    GetGuestName(booking.GuestName),
                    booking.HotelName,
                    booking.RoomTypeName,
                    AsUtcOffset(booking.CheckIn),
                    AsUtcOffset(booking.CheckOut),
                    AsUtcOffset(booking.CreatedAt),
                    booking.Status.ToString(),
                    booking.PaymentStatus.ToString(),
                    booking.TotalPrice))
                .ToList());
    }

    private static string GetGuestName(string? fullName) =>
        string.IsNullOrWhiteSpace(fullName) ? "Guest" : fullName;

    private static DateTimeOffset AsUtcOffset(DateTime value) =>
        new(DateTime.SpecifyKind(value, DateTimeKind.Utc));

    private static ManagerDashboardAnalyticsDto EmptyAnalytics() =>
        new(
            0,
            0,
            0,
            0m,
            0m,
            0,
            0,
            0,
            0,
            [],
            [],
            [],
            [],
            [],
            []);
}
