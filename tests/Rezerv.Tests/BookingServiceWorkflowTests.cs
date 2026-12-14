using FluentAssertions;
using Moq;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Tests;

public sealed class BookingServiceWorkflowTests
{
    [Fact]
    public async Task ApproveBookingAsync_ApprovesSubmittedBookingForAssignedManager()
    {
        var (service, bookings, managers) = CreateService();
        var booking = CreateBooking(BookingStatus.Submitted);
        booking.PaymentStatus = PaymentStatus.Paid;
        var managerId = Guid.NewGuid();
        bookings.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);
        managers.Setup(x => x.IsManagerAssignedAsync(
                managerId,
                booking.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        bookings.Setup(x => x.ApproveAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        var approved = await service.ApproveBookingAsync(
            booking.Id,
            managerId,
            isAdmin: false);

        approved.Should().BeTrue();
        bookings.Verify(x => x.ApproveAsync(
            booking.Id,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ApproveBookingAsync_ReturnsFalseForMissingBooking()
    {
        var (service, bookings, managers) = CreateService();
        var bookingId = Guid.NewGuid();
        bookings.Setup(x => x.GetByIdAsync(
                bookingId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Booking?)null);

        var approved = await service.ApproveBookingAsync(
            bookingId,
            Guid.NewGuid(),
            isAdmin: true);

        approved.Should().BeFalse();
        managers.Verify(x => x.IsManagerAssignedAsync(
            It.IsAny<Guid>(),
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
        bookings.Verify(x => x.ApproveAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ApproveBookingAsync_RejectsManagerNotAssignedToBookingHotel()
    {
        var (service, bookings, managers) = CreateService();
        var booking = CreateBooking(BookingStatus.Submitted);
        var managerId = Guid.NewGuid();
        bookings.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);
        managers.Setup(x => x.IsManagerAssignedAsync(
                managerId,
                booking.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var action = () => service.ApproveBookingAsync(
            booking.Id,
            managerId,
            isAdmin: false);

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
        bookings.Verify(x => x.ApproveAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(BookingStatus.Draft)]
    [InlineData(BookingStatus.Approved)]
    [InlineData(BookingStatus.Rejected)]
    [InlineData(BookingStatus.Cancelled)]
    public async Task ApproveBookingAsync_DoesNotApproveUnsupportedStatus(
        BookingStatus status)
    {
        var (service, bookings, _) = CreateService();
        var booking = CreateBooking(status);
        bookings.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);

        var approved = await service.ApproveBookingAsync(
            booking.Id,
            Guid.NewGuid(),
            isAdmin: true);

        approved.Should().BeFalse();
        bookings.Verify(x => x.ApproveAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task RejectBookingAsync_ReturnsFalseWhenBookingDoesNotExist()
    {
        var (service, bookings, _) = CreateService();
        var bookingId = Guid.NewGuid();
        bookings.Setup(x => x.GetByIdAsync(
                bookingId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Booking?)null);

        var rejected = await service.RejectBookingAsync(
            bookingId,
            Guid.NewGuid(),
            isAdmin: true);

        rejected.Should().BeFalse();
        bookings.Verify(x => x.UpdateAsync(
            It.IsAny<Booking>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(BookingStatus.Draft)]
    [InlineData(BookingStatus.Approved)]
    [InlineData(BookingStatus.Rejected)]
    [InlineData(BookingStatus.Cancelled)]
    public async Task RejectBookingAsync_DoesNotChangeUnsupportedStatus(
        BookingStatus status)
    {
        var (service, bookings, _) = CreateService();
        var booking = CreateBooking(status);
        bookings.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);

        var rejected = await service.RejectBookingAsync(
            booking.Id,
            Guid.NewGuid(),
            isAdmin: true);

        rejected.Should().BeFalse();
        booking.Status.Should().Be(status);
        bookings.Verify(x => x.UpdateAsync(
            It.IsAny<Booking>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetBookingAsync_ReturnsMappedBookingById()
    {
        var (service, bookings, _) = CreateService();
        var booking = CreateBooking(BookingStatus.Approved);
        bookings.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);

        var result = await service.GetBookingAsync(booking.Id);

        result.Should().NotBeNull();
        result!.Id.Should().Be(booking.Id);
        result.HotelName.Should().Be("Harbor Hotel");
        result.RoomNumber.Should().Be("203");
        result.RoomTypeName.Should().Be("Standard");
        result.Status.Should().Be(BookingStatus.Approved);
    }

    [Fact]
    public async Task GetBookingAsync_ReturnsNullWhenBookingDoesNotExist()
    {
        var (service, bookings, _) = CreateService();
        var bookingId = Guid.NewGuid();
        bookings.Setup(x => x.GetByIdAsync(
                bookingId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Booking?)null);

        var result = await service.GetBookingAsync(bookingId);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetMyBookingsAsync_QueriesAndMapsTheAuthenticatedUsersBookings()
    {
        var (service, bookings, _) = CreateService();
        var userId = Guid.NewGuid();
        var booking = CreateBooking(BookingStatus.Submitted);
        booking.UserId = userId;
        bookings.Setup(x => x.GetByUserIdAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Booking> { booking });

        var results = await service.GetMyBookingsAsync(userId);

        results.Should().ContainSingle()
            .Which.UserId.Should().Be(userId);
        results[0].HotelName.Should().Be("Harbor Hotel");
        bookings.Verify(x => x.GetByUserIdAsync(
            userId,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetHotelBookingsAsync_ReturnsBookingsForAssignedManager()
    {
        var (service, bookings, managers) = CreateService();
        var managerId = Guid.NewGuid();
        var booking = CreateBooking(BookingStatus.Submitted);
        managers.Setup(x => x.IsManagerAssignedAsync(
                managerId,
                booking.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        bookings.Setup(x => x.GetByHotelIdAsync(
                booking.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Booking> { booking });

        var results = await service.GetHotelBookingsAsync(
            booking.HotelId,
            managerId,
            isAdmin: false);

        results.Should().ContainSingle()
            .Which.HotelId.Should().Be(booking.HotelId);
        bookings.Verify(x => x.GetByHotelIdAsync(
            booking.HotelId,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetHotelBookingsAsync_DeniesManagerNotAssignedToHotel()
    {
        var (service, bookings, managers) = CreateService();
        var hotelId = Guid.NewGuid();
        var managerId = Guid.NewGuid();
        managers.Setup(x => x.IsManagerAssignedAsync(
                managerId,
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var action = () => service.GetHotelBookingsAsync(
            hotelId,
            managerId,
            isAdmin: false);

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
        bookings.Verify(x => x.GetByHotelIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetBookingForUserAsync_ReturnsNullForMissingBooking()
    {
        var (service, bookings, _) = CreateService();
        var bookingId = Guid.NewGuid();
        bookings.Setup(x => x.GetByIdAsync(
                bookingId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Booking?)null);

        var result = await service.GetBookingForUserAsync(
            bookingId,
            Guid.NewGuid(),
            isAdmin: false);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetBookingForUserAsync_AllowsBookingOwnerWithoutManagerLookup()
    {
        var (service, bookings, managers) = CreateService();
        var booking = CreateBooking(BookingStatus.Submitted);
        bookings.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);

        var result = await service.GetBookingForUserAsync(
            booking.Id,
            booking.UserId,
            isAdmin: false);

        result.Should().NotBeNull();
        result!.Id.Should().Be(booking.Id);
        managers.Verify(x => x.IsManagerAssignedAsync(
            It.IsAny<Guid>(),
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetBookingForUserAsync_DeniesNonOwnerWithoutHotelAssignment()
    {
        var (service, bookings, managers) = CreateService();
        var booking = CreateBooking(BookingStatus.Submitted);
        var userId = Guid.NewGuid();
        bookings.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);
        managers.Setup(x => x.IsManagerAssignedAsync(
                userId,
                booking.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var action = () => service.GetBookingForUserAsync(
            booking.Id,
            userId,
            isAdmin: false);

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task CheckRoomAvailabilityAsync_ReturnsRepositoryResultWithUtcDates()
    {
        var roomId = Guid.NewGuid();
        var rooms = new Mock<IRoomRepository>();
        rooms.Setup(x => x.GetByIdAsync(
                roomId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Room { Id = roomId, IsActive = true });
        rooms.Setup(x => x.IsRoomAvailableAsync(
                roomId,
                It.IsAny<DateTime>(),
                It.IsAny<DateTime>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        var service = CreateService(rooms);
        var checkIn = DateTime.SpecifyKind(
            DateTime.UtcNow.Date.AddDays(10),
            DateTimeKind.Unspecified);
        var checkOut = checkIn.AddDays(2);

        var available = await service.CheckRoomAvailabilityAsync(
            roomId,
            checkIn,
            checkOut);

        available.Should().BeTrue();
        rooms.Verify(x => x.IsRoomAvailableAsync(
            roomId,
            It.Is<DateTime>(date => date.Kind == DateTimeKind.Utc),
            It.Is<DateTime>(date => date.Kind == DateTimeKind.Utc),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CheckRoomAvailabilityAsync_ReturnsFalseForInactiveRoom()
    {
        var roomId = Guid.NewGuid();
        var rooms = new Mock<IRoomRepository>();
        rooms.Setup(x => x.GetByIdAsync(
                roomId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Room { Id = roomId, IsActive = false });
        var service = CreateService(rooms);
        var checkIn = DateTime.UtcNow.Date.AddDays(10);

        var available = await service.CheckRoomAvailabilityAsync(
            roomId,
            checkIn,
            checkIn.AddDays(1));

        available.Should().BeFalse();
        rooms.Verify(x => x.IsRoomAvailableAsync(
            It.IsAny<Guid>(),
            It.IsAny<DateTime>(),
            It.IsAny<DateTime>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CheckRoomAvailabilityAsync_RejectsInvalidDateRange()
    {
        var rooms = new Mock<IRoomRepository>();
        var service = CreateService(rooms);
        var checkIn = DateTime.UtcNow.Date.AddDays(10);

        var action = () => service.CheckRoomAvailabilityAsync(
            Guid.NewGuid(),
            checkIn,
            checkIn);

        await action.Should().ThrowAsync<ArgumentException>();
        rooms.Verify(x => x.GetByIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    private static (
        BookingService Service,
        Mock<IBookingRepository> BookingRepository,
        Mock<IHotelManagerRepository> ManagerRepository) CreateService()
    {
        var bookings = new Mock<IBookingRepository>();
        var managers = new Mock<IHotelManagerRepository>();
        return (
            new BookingService(
                bookings.Object,
                new Mock<IRoomRepository>().Object,
                managers.Object),
            bookings,
            managers);
    }

    private static BookingService CreateService(Mock<IRoomRepository> rooms)
    {
        return new BookingService(
            new Mock<IBookingRepository>().Object,
            rooms.Object,
            new Mock<IHotelManagerRepository>().Object);
    }

    private static Booking CreateBooking(BookingStatus status)
    {
        var hotelId = Guid.NewGuid();
        var roomType = new RoomType
        {
            Id = Guid.NewGuid(),
            HotelId = hotelId,
            Name = "Standard",
            Capacity = 2,
            PricePerNight = 125
        };
        var hotel = new Hotel
        {
            Id = hotelId,
            Name = "Harbor Hotel",
            Address = "1 Bay Road",
            City = "Port",
            Country = "Example"
        };
        return new Booking
        {
            Id = Guid.NewGuid(),
            UserId = Guid.NewGuid(),
            HotelId = hotelId,
            Hotel = hotel,
            RoomId = Guid.NewGuid(),
            Room = new Room
            {
                Id = Guid.NewGuid(),
                RoomNumber = "203",
                RoomType = roomType
            },
            CheckIn = DateTime.UtcNow.Date.AddDays(10),
            CheckOut = DateTime.UtcNow.Date.AddDays(12),
            NumberOfGuests = 1,
            PricePerNight = 125,
            TotalPrice = 250,
            Status = status
        };
    }
}
