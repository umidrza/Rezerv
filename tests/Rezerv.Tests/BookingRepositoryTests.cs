using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Rezerv.Application.DTOs.Hotel;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Repositories;

namespace Rezerv.Tests;

public sealed class BookingRepositoryTests
{
    [Fact]
    public async Task HasCompletedApprovedBookingAsync_MatchesDirectExistenceRules()
    {
        await using var database = await TestDatabase.CreateAsync();
        var (hotel, room) = await SeedRoomAsync(database.Context);
        var userId = Guid.NewGuid();
        var otherUserId = Guid.NewGuid();
        var now = new DateTime(2035, 5, 20, 0, 0, 0, DateTimeKind.Utc);

        database.Context.Bookings.AddRange(
            CreateBooking(
                hotel,
                room,
                BookingStatus.Completed,
                now.AddDays(-5),
                now.AddDays(-1),
                userId),
            CreateBooking(
                hotel,
                room,
                BookingStatus.Submitted,
                now.AddDays(-5),
                now.AddDays(-1),
                otherUserId));
        await database.Context.SaveChangesAsync();

        var repository = new BookingRepository(database.Context);

        Assert.True(await repository.HasCompletedApprovedBookingAsync(
            userId,
            hotel.Id,
            now));
        Assert.False(await repository.HasCompletedApprovedBookingAsync(
            otherUserId,
            hotel.Id,
            now));
        Assert.False(await repository.HasCompletedApprovedBookingAsync(
            Guid.NewGuid(),
            hotel.Id,
            now));
    }

    [Fact]
    public async Task CompleteExpiredApprovedBookingsAsync_OnlyCompletesApprovedPastCheckout()
    {
        await using var database = await TestDatabase.CreateAsync();
        var (hotel, room) = await SeedRoomAsync(database.Context);
        var now = new DateTime(2035, 5, 20, 0, 0, 0, DateTimeKind.Utc);

        database.Context.Bookings.AddRange(
            CreateBooking(
                hotel,
                room,
                BookingStatus.Approved,
                now.AddDays(-5),
                now.AddDays(-1)),
            CreateBooking(
                hotel,
                room,
                BookingStatus.Approved,
                now.AddDays(1),
                now.AddDays(3)),
            CreateBooking(
                hotel,
                room,
                BookingStatus.Submitted,
                now.AddDays(-5),
                now.AddDays(-1)));
        await database.Context.SaveChangesAsync();

        var repository = new BookingRepository(database.Context);
        var completedCount =
            await repository.CompleteExpiredApprovedBookingsAsync(now);

        Assert.Equal(1, completedCount);
        database.Context.ChangeTracker.Clear();
        Assert.Equal(
            BookingStatus.Completed,
            (await database.Context.Bookings
                .SingleAsync(booking =>
                    booking.Status == BookingStatus.Completed &&
                    booking.CheckOut == now.AddDays(-1)))
                .Status);
    }

    [Theory]
    [InlineData(BookingStatus.Submitted)]
    [InlineData(BookingStatus.Approved)]
    public async Task AddIfAvailableAsync_RejectsOverlappingBlockingBookings(
        BookingStatus existingStatus)
    {
        await using var database = await TestDatabase.CreateAsync();
        var (hotel, room) = await SeedRoomAsync(database.Context);
        var start = new DateTime(2035, 5, 10, 0, 0, 0, DateTimeKind.Utc);

        database.Context.Bookings.Add(CreateBooking(
            hotel,
            room,
            existingStatus,
            start,
            start.AddDays(2)));
        await database.Context.SaveChangesAsync();

        var candidate = CreateBooking(
            hotel,
            room,
            BookingStatus.Submitted,
            start.AddDays(1),
            start.AddDays(3));
        var repository = new BookingRepository(database.Context);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => repository.AddIfAvailableAsync(candidate));
    }

    [Fact]
    public async Task AddIfAvailableAsync_AllowsAdjacentDateRanges()
    {
        await using var database = await TestDatabase.CreateAsync();
        var (hotel, room) = await SeedRoomAsync(database.Context);
        var start = new DateTime(2035, 5, 10, 0, 0, 0, DateTimeKind.Utc);

        database.Context.Bookings.Add(CreateBooking(
            hotel,
            room,
            BookingStatus.Submitted,
            start,
            start.AddDays(2)));
        await database.Context.SaveChangesAsync();

        var candidate = CreateBooking(
            hotel,
            room,
            BookingStatus.Submitted,
            start.AddDays(2),
            start.AddDays(4));
        var repository = new BookingRepository(database.Context);

        await repository.AddIfAvailableAsync(candidate);

        Assert.Equal(2, await database.Context.Bookings.CountAsync());
    }

    [Theory]
    [InlineData(BookingStatus.Submitted)]
    [InlineData(BookingStatus.Approved)]
    public async Task AvailabilityQueries_RejectOverlappingBlockingBookings(
        BookingStatus existingStatus)
    {
        await using var database = await TestDatabase.CreateAsync();
        var (hotel, room) = await SeedRoomAsync(database.Context);
        var start = new DateTime(2035, 5, 10, 0, 0, 0, DateTimeKind.Utc);

        database.Context.Bookings.Add(CreateBooking(
            hotel,
            room,
            existingStatus,
            start,
            start.AddDays(2)));
        await database.Context.SaveChangesAsync();

        var roomRepository = new RoomRepository(database.Context);
        var hotelRepository = new HotelRepository(database.Context);

        var isRoomAvailable = await roomRepository.IsRoomAvailableAsync(
            room.Id,
            start.AddDays(1),
            start.AddDays(3));
        var matchingHotels = await hotelRepository.SearchAsync(new SearchHotelsDto
        {
            CheckIn = start.AddDays(1),
            CheckOut = start.AddDays(3),
            NumberOfGuests = 1
        });

        Assert.False(isRoomAvailable);
        Assert.Empty(matchingHotels);
    }

    [Theory]
    [InlineData(BookingStatus.Draft)]
    [InlineData(BookingStatus.Rejected)]
    [InlineData(BookingStatus.Cancelled)]
    public async Task AvailabilityQueries_IgnoreOverlappingNonBlockingBookings(
        BookingStatus existingStatus)
    {
        await using var database = await TestDatabase.CreateAsync();
        var (hotel, room) = await SeedRoomAsync(database.Context);
        var start = new DateTime(2035, 5, 10, 0, 0, 0, DateTimeKind.Utc);

        database.Context.Bookings.Add(CreateBooking(
            hotel,
            room,
            existingStatus,
            start,
            start.AddDays(2)));
        await database.Context.SaveChangesAsync();

        var roomRepository = new RoomRepository(database.Context);
        var hotelRepository = new HotelRepository(database.Context);

        var isRoomAvailable = await roomRepository.IsRoomAvailableAsync(
            room.Id,
            start.AddDays(1),
            start.AddDays(3));
        var matchingHotels = await hotelRepository.SearchAsync(new SearchHotelsDto
        {
            CheckIn = start.AddDays(1),
            CheckOut = start.AddDays(3),
            NumberOfGuests = 1
        });

        Assert.True(isRoomAvailable);
        Assert.Single(matchingHotels);
    }

    private static async Task<(Hotel Hotel, Room Room)> SeedRoomAsync(
        ApplicationDbContext context)
    {
        var hotel = new Hotel
        {
            Id = Guid.NewGuid(),
            Name = "Test Hotel",
            Address = "1 Test Street",
            City = "Test City",
            Country = "Test Country"
        };
        var roomType = new RoomType
        {
            Id = Guid.NewGuid(),
            HotelId = hotel.Id,
            Hotel = hotel,
            Name = "Standard",
            Capacity = 2,
            PricePerNight = 100
        };
        var room = new Room
        {
            Id = Guid.NewGuid(),
            RoomTypeId = roomType.Id,
            RoomType = roomType,
            RoomNumber = "101"
        };
        hotel.RoomTypes.Add(roomType);
        roomType.Rooms.Add(room);

        await context.Hotels.AddAsync(hotel);
        await context.SaveChangesAsync();

        return (hotel, room);
    }

    private static Booking CreateBooking(
        Hotel hotel,
        Room room,
        BookingStatus status,
        DateTime checkIn,
        DateTime checkOut,
        Guid? userId = null)
    {
        return new Booking
        {
            Id = Guid.NewGuid(),
            UserId = userId ?? Guid.NewGuid(),
            HotelId = hotel.Id,
            Hotel = hotel,
            RoomId = room.Id,
            Room = room,
            CheckIn = checkIn,
            CheckOut = checkOut,
            NumberOfGuests = 1,
            PricePerNight = 100,
            TotalPrice = 100,
            Status = status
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
