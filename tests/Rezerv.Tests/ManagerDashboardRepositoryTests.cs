using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Repositories;

namespace Rezerv.Tests;

public sealed class ManagerDashboardRepositoryTests
{
    [Fact]
    public async Task GetAnalyticsAsync_UsesManagerScopeAndNetRevenueWithUtcOccupancy()
    {
        await using var database = await TestDatabase.CreateAsync();
        var managerId = Guid.NewGuid();
        var guest = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = "guest",
            FullName = "Test Guest"
        };
        var managedHotel = CreateHotel("Managed Hotel");
        var otherHotel = CreateHotel("Other Hotel");
        var roomType = CreateRoomType(managedHotel);
        var otherRoomType = CreateRoomType(otherHotel);
        var occupiedRoom = CreateRoom(roomType, isActive: true);
        var inactiveRoom = CreateRoom(roomType, isActive: false);
        var otherRoom = CreateRoom(otherRoomType, isActive: true);
        var utcNow = new DateTimeOffset(2035, 5, 20, 14, 0, 0, TimeSpan.Zero);
        var paidBooking = CreateBooking(
            managedHotel,
            occupiedRoom,
            guest.Id,
            BookingStatus.Approved,
            PaymentStatus.Paid,
            utcNow.UtcDateTime.Date.AddHours(10),
            200m,
            25m);
        var partiallyRefundedBooking = CreateBooking(
            managedHotel,
            occupiedRoom,
            guest.Id,
            BookingStatus.Completed,
            PaymentStatus.PartiallyRefunded,
            utcNow.UtcDateTime.Date.AddDays(-4),
            100m,
            100m);
        var refundedBooking = CreateBooking(
            managedHotel,
            occupiedRoom,
            guest.Id,
            BookingStatus.Cancelled,
            PaymentStatus.Refunded,
            utcNow.UtcDateTime.Date.AddDays(-3),
            500m,
            500m);
        var otherManagerBooking = CreateBooking(
            otherHotel,
            otherRoom,
            guest.Id,
            BookingStatus.Approved,
            PaymentStatus.Paid,
            utcNow.UtcDateTime.Date.AddHours(9),
            1000m,
            0m);

        database.Context.Users.Add(guest);
        database.Context.Hotels.AddRange(managedHotel, otherHotel);
        database.Context.HotelManagers.AddRange(
            new HotelManager { UserId = managerId, Hotel = managedHotel },
            new HotelManager { UserId = Guid.NewGuid(), Hotel = otherHotel });
        database.Context.RoomTypes.AddRange(roomType, otherRoomType);
        database.Context.Rooms.AddRange(occupiedRoom, inactiveRoom, otherRoom);
        database.Context.Bookings.AddRange(
            paidBooking,
            partiallyRefundedBooking,
            refundedBooking,
            otherManagerBooking);
        database.Context.HotelReviews.Add(new HotelReview
        {
            Hotel = managedHotel,
            UserId = guest.Id,
            Rating = 5,
            Comment = "Great stay.",
            CreatedAt = utcNow.UtcDateTime.AddDays(-1)
        });
        await database.Context.SaveChangesAsync();

        var result = await new ManagerDashboardRepository(database.Context)
            .GetAnalyticsAsync(managerId, utcNow);

        result.TotalRooms.Should().Be(2);
        result.ActiveRooms.Should().Be(1);
        result.OccupiedRooms.Should().Be(1);
        result.ActiveBookings.Should().Be(1);
        result.CheckInsToday.Should().Be(1);
        result.MonthlyRevenue.Should().Be(175m);
        result.AverageBookingValue.Should().Be(87.5m);
        result.MonthlyMetrics.Should().HaveCount(6);
        result.MonthlyMetrics[^1].BookingCount.Should().Be(3);
        result.MonthlyMetrics[^1].Revenue.Should().Be(175m);
        result.BookingStatuses.Should().Contain(
            status => status.Status == nameof(BookingStatus.Approved) &&
                      status.Count == 1);
        result.MostBookedRoomTypes.Should().ContainSingle()
            .Which.BookingCount.Should().Be(2);
        result.RecentReviews.Should().ContainSingle()
            .Which.GuestName.Should().Be("Test Guest");
        result.RecentReservations.Should().HaveCount(3)
            .And.OnlyContain(reservation =>
                reservation.GuestName == "Test Guest" &&
                reservation.HotelName == "Managed Hotel");
        result.AverageReviewRating.Should().Be(5);
        result.TotalReviewCount.Should().Be(1);
        result.PropertyMetrics.Should().ContainSingle()
            .Which.Should().BeEquivalentTo(new
            {
                HotelId = managedHotel.Id,
                TotalBookings = 3,
                TotalRoomTypes = 1,
                TotalRooms = 2,
                ActiveRooms = 1,
                OccupiedRooms = 1,
                MonthlyRevenue = 175m
            });
    }

    [Fact]
    public async Task GetAnalyticsAsync_ReturnsEmptyMetricsForUnassignedManager()
    {
        await using var database = await TestDatabase.CreateAsync();

        var result = await new ManagerDashboardRepository(database.Context)
            .GetAnalyticsAsync(Guid.NewGuid(), DateTimeOffset.UtcNow);

        result.TotalRooms.Should().Be(0);
        result.PropertyMetrics.Should().BeEmpty();
        result.MonthlyMetrics.Should().BeEmpty();
        result.RecentReservations.Should().BeEmpty();
        result.RecentReviews.Should().BeEmpty();
    }

    private static Hotel CreateHotel(string name) => new()
    {
        Id = Guid.NewGuid(),
        Name = name,
        Address = "1 Hotel Road",
        City = "Baku",
        Country = "Azerbaijan"
    };

    private static RoomType CreateRoomType(Hotel hotel) => new()
    {
        Id = Guid.NewGuid(),
        Hotel = hotel,
        Name = "Standard Room",
        Capacity = 2,
        PricePerNight = 100m
    };

    private static Room CreateRoom(RoomType roomType, bool isActive) => new()
    {
        Id = Guid.NewGuid(),
        RoomType = roomType,
        RoomNumber = Guid.NewGuid().ToString("N")[..6],
        IsActive = isActive
    };

    private static Booking CreateBooking(
        Hotel hotel,
        Room room,
        Guid guestId,
        BookingStatus status,
        PaymentStatus paymentStatus,
        DateTime checkIn,
        decimal totalPrice,
        decimal refundedAmount)
    {
        var createdAt = new DateTime(2035, 5, 10, 12, 0, 0, DateTimeKind.Utc);
        return new Booking
        {
            Id = Guid.NewGuid(),
            Hotel = hotel,
            Room = room,
            UserId = guestId,
            CheckIn = checkIn,
            CheckOut = checkIn.AddDays(2),
            NumberOfGuests = 1,
            PricePerNight = totalPrice / 2,
            TotalPrice = totalPrice,
            RefundedAmount = refundedAmount,
            Status = status,
            PaymentStatus = paymentStatus,
            CreatedAt = createdAt
        };
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly SqliteConnection _connection;

        private TestDatabase(
            SqliteConnection connection,
            ApplicationDbContext context)
        {
            _connection = connection;
            Context = context;
        }

        public ApplicationDbContext Context { get; }

        public static async Task<TestDatabase> CreateAsync()
        {
            var connection = new SqliteConnection("Data Source=:memory:");
            await connection.OpenAsync();
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseSqlite(connection)
                .Options;
            var context = new ApplicationDbContext(options);
            await context.Database.EnsureCreatedAsync();

            return new TestDatabase(connection, context);
        }

        public async ValueTask DisposeAsync()
        {
            await Context.DisposeAsync();
            await _connection.DisposeAsync();
        }
    }
}
