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

    [Fact]
    public async Task ExpireUnpaidSubmittedBookingsAsync_ExpiresOnlyUnpaidBookingsAtCutoffAndIsRetrySafe()
    {
        await using var database = await TestDatabase.CreateAsync();
        var (hotel, room) = await SeedRoomAsync(database.Context);
        var now = new DateTime(2035, 5, 20, 12, 0, 0, DateTimeKind.Utc);
        var expired = CreateBooking(
            hotel,
            room,
            BookingStatus.Submitted,
            now.AddDays(10),
            now.AddDays(12));
        expired.CreatedAt = now.AddMinutes(-31);
        var onCutoff = CreateBooking(
            hotel,
            room,
            BookingStatus.Submitted,
            now.AddDays(13),
            now.AddDays(15));
        onCutoff.CreatedAt = now.AddMinutes(-30);
        var paid = CreateBooking(
            hotel,
            room,
            BookingStatus.Submitted,
            now.AddDays(16),
            now.AddDays(18));
        paid.CreatedAt = now.AddHours(-1);
        paid.PaymentStatus = PaymentStatus.Paid;
        var recent = CreateBooking(
            hotel,
            room,
            BookingStatus.Submitted,
            now.AddDays(19),
            now.AddDays(21));
        recent.CreatedAt = now.AddMinutes(-29);
        var approved = CreateBooking(
            hotel,
            room,
            BookingStatus.Approved,
            now.AddDays(22),
            now.AddDays(24));
        approved.CreatedAt = now.AddHours(-1);
        var succeededAttemptBooking = CreateBooking(
            hotel,
            room,
            BookingStatus.Submitted,
            now.AddDays(25),
            now.AddDays(27));
        succeededAttemptBooking.CreatedAt = now.AddHours(-1);
        succeededAttemptBooking.PaymentStatus = PaymentStatus.Processing;
        database.Context.Bookings.AddRange(
            expired, onCutoff, paid, recent, approved, succeededAttemptBooking);
        database.Context.PaymentAttempts.AddRange(
            CreatePaymentAttempt(expired.Id, PaymentAttemptStatus.Pending),
            CreatePaymentAttempt(onCutoff.Id, PaymentAttemptStatus.Ready),
            CreatePaymentAttempt(paid.Id, PaymentAttemptStatus.Succeeded),
            CreatePaymentAttempt(succeededAttemptBooking.Id, PaymentAttemptStatus.Succeeded));
        await database.Context.SaveChangesAsync();

        var repository = new BookingRepository(database.Context);

        Assert.Equal(2, await repository.ExpireUnpaidSubmittedBookingsAsync(
            now.AddMinutes(-30)));
        Assert.Equal(0, await repository.ExpireUnpaidSubmittedBookingsAsync(
            now.AddMinutes(-30)));

        database.Context.ChangeTracker.Clear();
        var bookings = await database.Context.Bookings
            .ToDictionaryAsync(booking => booking.Id);
        Assert.Equal(BookingStatus.Cancelled, bookings[expired.Id].Status);
        Assert.Equal(PaymentStatus.Failed, bookings[expired.Id].PaymentStatus);
        Assert.Equal(BookingStatus.Cancelled, bookings[onCutoff.Id].Status);
        Assert.Equal(PaymentStatus.Failed, bookings[onCutoff.Id].PaymentStatus);
        Assert.Equal(BookingStatus.Submitted, bookings[paid.Id].Status);
        Assert.Equal(PaymentStatus.Paid, bookings[paid.Id].PaymentStatus);
        Assert.Equal(BookingStatus.Submitted, bookings[succeededAttemptBooking.Id].Status);
        Assert.Equal(PaymentStatus.Processing, bookings[succeededAttemptBooking.Id].PaymentStatus);
        Assert.Equal(BookingStatus.Submitted, bookings[recent.Id].Status);
        Assert.Equal(BookingStatus.Approved, bookings[approved.Id].Status);
        var attempts = await database.Context.PaymentAttempts
            .ToDictionaryAsync(attempt => attempt.BookingId);
        Assert.Equal(PaymentAttemptStatus.Expired, attempts[expired.Id].Status);
        Assert.Equal(PaymentAttemptStatus.Expired, attempts[onCutoff.Id].Status);
        Assert.Equal(PaymentAttemptStatus.Succeeded, attempts[paid.Id].Status);
        Assert.Equal(PaymentAttemptStatus.Succeeded, attempts[succeededAttemptBooking.Id].Status);
        Assert.True(await new RoomRepository(database.Context).IsRoomAvailableAsync(
            room.Id,
            expired.CheckIn,
            expired.CheckOut));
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

    [Fact]
    public async Task AddIfAvailableAsync_RejectsBookingsOverTheRoomTypeInventoryLimit()
    {
        await using var database = await TestDatabase.CreateAsync();
        var (hotel, firstRoom) = await SeedRoomAsync(database.Context);
        var secondRoom = new Room
        {
            Id = Guid.NewGuid(),
            RoomTypeId = firstRoom.RoomTypeId,
            RoomNumber = "102"
        };
        database.Context.Rooms.Add(secondRoom);
        await database.Context.SaveChangesAsync();

        var date = new DateOnly(2035, 5, 10);
        var availabilityRepository = new RoomTypeAvailabilityRepository(database.Context);
        Assert.True(await availabilityRepository.SetAvailableInventoryAsync(
            firstRoom.RoomTypeId,
            date,
            availableInventory: 1));

        var checkIn = new DateTime(2035, 5, 10, 0, 0, 0, DateTimeKind.Utc);
        var checkOut = checkIn.AddDays(1);
        var firstBooking = CreateBooking(
            hotel,
            firstRoom,
            BookingStatus.Submitted,
            checkIn,
            checkOut);
        var bookingRepository = new BookingRepository(database.Context);

        await bookingRepository.AddIfAvailableAsync(firstBooking);

        var secondBooking = CreateBooking(
            hotel,
            secondRoom,
            BookingStatus.Submitted,
            checkIn,
            checkOut);
        await Assert.ThrowsAsync<InvalidOperationException>(
            () => bookingRepository.AddIfAvailableAsync(secondBooking));

        Assert.Equal(1, await database.Context.Bookings.CountAsync());
    }

    [Fact]
    public async Task BlockRemainingUnitsAsync_PreservesExistingReservationsAndRejectsNewOnes()
    {
        await using var database = await TestDatabase.CreateAsync();
        var (hotel, firstRoom) = await SeedRoomAsync(database.Context);
        var secondRoom = new Room
        {
            Id = Guid.NewGuid(),
            RoomTypeId = firstRoom.RoomTypeId,
            RoomNumber = "102"
        };
        database.Context.Rooms.Add(secondRoom);
        await database.Context.SaveChangesAsync();

        var checkIn = new DateTime(2035, 5, 10, 0, 0, 0, DateTimeKind.Utc);
        var existingBooking = CreateBooking(
            hotel,
            firstRoom,
            BookingStatus.Approved,
            checkIn,
            checkIn.AddDays(1));
        var bookingRepository = new BookingRepository(database.Context);
        await bookingRepository.AddIfAvailableAsync(existingBooking);

        var availabilityRepository = new RoomTypeAvailabilityRepository(database.Context);
        Assert.True(await availabilityRepository.BlockRemainingUnitsAsync(
            firstRoom.RoomTypeId,
            new DateOnly(2035, 5, 10)));

        var newBooking = CreateBooking(
            hotel,
            secondRoom,
            BookingStatus.Submitted,
            checkIn,
            checkIn.AddDays(1));
        await Assert.ThrowsAsync<InvalidOperationException>(
            () => bookingRepository.AddIfAvailableAsync(newBooking));

        database.Context.ChangeTracker.Clear();
        var savedBooking = await database.Context.Bookings.SingleAsync();
        Assert.Equal(existingBooking.Id, savedBooking.Id);
        Assert.Equal(BookingStatus.Approved, savedBooking.Status);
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

    private static PaymentAttempt CreatePaymentAttempt(
        Guid bookingId,
        PaymentAttemptStatus status) => new()
    {
        Id = Guid.NewGuid(),
        BookingId = bookingId,
        IdempotencyKey = Guid.NewGuid().ToString("N"),
        Status = status,
        CreatedAt = DateTime.UtcNow,
        UpdatedAt = DateTime.UtcNow
    };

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
