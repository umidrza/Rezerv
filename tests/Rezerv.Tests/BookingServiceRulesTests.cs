using FluentAssertions;
using Moq;
using Rezerv.Application.DTOs.Booking;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Tests;

public sealed class BookingServiceRulesTests
{
    [Fact]
    public async Task CreateBookingAsync_CalculatesTotalFromNightsAndRoomPrice()
    {
        var (service, repository, roomRepository) = CreateService();
        var room = CreateRoom();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        Booking? savedBooking = null;
        repository.Setup(x => x.AddIfAvailableAsync(
                It.IsAny<Booking>(),
                It.IsAny<CancellationToken>()))
            .Callback<Booking, CancellationToken>((booking, _) =>
            {
                booking.Hotel = new Hotel
                {
                    Id = booking.HotelId,
                    Name = "Harbor Hotel",
                    Address = "1 Bay Road",
                    City = "Port",
                    Country = "Example"
                };
                booking.Room = room;
                savedBooking = booking;
            })
            .Returns(Task.CompletedTask);
        repository.Setup(x => x.GetByIdAsync(
                It.IsAny<Guid>(),
                It.IsAny<CancellationToken>()))
            .Returns(() => Task.FromResult(savedBooking));

        var checkIn = DateTime.UtcNow.Date.AddDays(10);
        var result = await service.CreateBookingAsync(
            new CreateBookingDto
            {
                HotelId = room.RoomType.HotelId,
                RoomId = room.Id,
                CheckIn = checkIn,
                CheckOut = checkIn.AddDays(3),
                NumberOfGuests = 2
            },
            Guid.NewGuid());

        result.PricePerNight.Should().Be(125m);
        result.TotalPrice.Should().Be(375m);
        result.Status.Should().Be(BookingStatus.Submitted);
        savedBooking.Should().NotBeNull();
    }

    [Fact]
    public async Task CreateBookingAsync_RejectsPastCheckIn()
    {
        var (service, _, roomRepository) = CreateService();
        var yesterday = DateTime.UtcNow.Date.AddDays(-1);

        var action = () => service.CreateBookingAsync(
            CreateBookingDtoFor(roomRepository, yesterday, yesterday.AddDays(1)),
            Guid.NewGuid());

        await action.Should().ThrowAsync<ArgumentException>();
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public async Task CreateBookingAsync_RejectsNonPositiveGuestCount(int guests)
    {
        var (service, _, roomRepository) = CreateService();
        var checkIn = DateTime.UtcNow.Date.AddDays(10);
        var room = CreateRoom();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);

        var action = () => service.CreateBookingAsync(
            new CreateBookingDto
            {
                HotelId = room.RoomType.HotelId,
                RoomId = room.Id,
                CheckIn = checkIn,
                CheckOut = checkIn.AddDays(1),
                NumberOfGuests = guests
            },
            Guid.NewGuid());

        await action.Should().ThrowAsync<ArgumentException>();
    }

    [Fact]
    public async Task CreateBookingAsync_RejectsCheckoutAtOrBeforeCheckIn()
    {
        var (service, repository, _) = CreateService();
        var checkIn = DateTime.UtcNow.Date.AddDays(10);

        var action = () => service.CreateBookingAsync(
            new CreateBookingDto
            {
                HotelId = Guid.NewGuid(),
                RoomId = Guid.NewGuid(),
                CheckIn = checkIn,
                CheckOut = checkIn,
                NumberOfGuests = 1
            },
            Guid.NewGuid());

        await action.Should().ThrowAsync<ArgumentException>();
        repository.Verify(
            x => x.AddIfAvailableAsync(
                It.IsAny<Booking>(),
                It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public async Task CreateBookingAsync_RejectsCheckoutNotAfterCheckIn(
        int checkoutOffset)
    {
        var (service, repository, _) = CreateService();
        var checkIn = DateTime.UtcNow.Date.AddDays(10);

        var action = () => service.CreateBookingAsync(
            new CreateBookingDto
            {
                HotelId = Guid.NewGuid(),
                RoomId = Guid.NewGuid(),
                CheckIn = checkIn,
                CheckOut = checkIn.AddDays(checkoutOffset),
                NumberOfGuests = 1
            },
            Guid.NewGuid());

        await action.Should().ThrowAsync<ArgumentException>();
        repository.Verify(x => x.AddIfAvailableAsync(
            It.IsAny<Booking>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateBookingAsync_RejectsInactiveRoom()
    {
        var (service, repository, roomRepository) = CreateService();
        var room = CreateRoom();
        room.IsActive = false;
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);

        var action = () => service.CreateBookingAsync(
            CreateBookingDtoFor(room, DateTime.UtcNow.Date.AddDays(10)),
            Guid.NewGuid());

        await action.Should().ThrowAsync<ArgumentException>();
        repository.Verify(
            x => x.AddIfAvailableAsync(
                It.IsAny<Booking>(),
                It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task CreateBookingAsync_RejectsRoomFromAnotherHotel()
    {
        var (service, repository, roomRepository) = CreateService();
        var room = CreateRoom();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);

        var action = () => service.CreateBookingAsync(
            CreateBookingDtoFor(
                room,
                DateTime.UtcNow.Date.AddDays(10),
                hotelId: Guid.NewGuid()),
            Guid.NewGuid());

        await action.Should().ThrowAsync<ArgumentException>();
        repository.Verify(
            x => x.AddIfAvailableAsync(
                It.IsAny<Booking>(),
                It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task CreateBookingAsync_RejectsGuestCountAboveRoomCapacity()
    {
        var (service, repository, roomRepository) = CreateService();
        var room = CreateRoom();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        var dto = CreateBookingDtoFor(room, DateTime.UtcNow.Date.AddDays(10));
        dto.NumberOfGuests = room.RoomType.Capacity + 1;

        var action = () => service.CreateBookingAsync(dto, Guid.NewGuid());

        await action.Should().ThrowAsync<ArgumentException>();
        repository.Verify(
            x => x.AddIfAvailableAsync(
                It.IsAny<Booking>(),
                It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task CreateBookingAsync_PropagatesUnavailableRoomFailure()
    {
        var (service, repository, roomRepository) = CreateService();
        var room = CreateRoom();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        repository.Setup(x => x.AddIfAvailableAsync(
                It.IsAny<Booking>(),
                It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("Room is unavailable."));

        var action = () => service.CreateBookingAsync(
            CreateBookingDtoFor(room, DateTime.UtcNow.Date.AddDays(10)),
            Guid.NewGuid());

        await action.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Room is unavailable.");
        repository.Verify(x => x.GetByIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateBookingAsync_StoresUtcKindsForUnspecifiedInputDates()
    {
        var (service, repository, roomRepository) = CreateService();
        var room = CreateRoom();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        Booking? savedBooking = null;
        repository.Setup(x => x.AddIfAvailableAsync(
                It.IsAny<Booking>(),
                It.IsAny<CancellationToken>()))
            .Callback<Booking, CancellationToken>((booking, _) =>
            {
                booking.Hotel = new Hotel
                {
                    Id = booking.HotelId,
                    Name = "Harbor Hotel",
                    Address = "1 Bay Road",
                    City = "Port",
                    Country = "Example"
                };
                booking.Room = room;
                savedBooking = booking;
            })
            .Returns(Task.CompletedTask);
        repository.Setup(x => x.GetByIdAsync(
                It.IsAny<Guid>(),
                It.IsAny<CancellationToken>()))
            .Returns(() => Task.FromResult(savedBooking));
        var checkIn = DateTime.SpecifyKind(
            DateTime.UtcNow.Date.AddDays(10),
            DateTimeKind.Unspecified);
        var checkOut = checkIn.AddDays(2);

        await service.CreateBookingAsync(
            new CreateBookingDto
            {
                HotelId = room.RoomType.HotelId,
                RoomId = room.Id,
                CheckIn = checkIn,
                CheckOut = checkOut,
                NumberOfGuests = 2
            },
            Guid.NewGuid());

        savedBooking.Should().NotBeNull();
        savedBooking!.CheckIn.Kind.Should().Be(DateTimeKind.Utc);
        savedBooking.CheckOut.Kind.Should().Be(DateTimeKind.Utc);
        savedBooking.CheckIn.Ticks.Should().Be(checkIn.Ticks);
        savedBooking.CheckOut.Ticks.Should().Be(checkOut.Ticks);
    }

    [Fact]
    public async Task ApproveBookingAsync_ApprovesSubmittedBookingAsAdmin()
    {
        var (service, repository, _) = CreateService();
        var booking = CreateBooking();
        booking.PaymentStatus = PaymentStatus.Paid;
        repository.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);
        repository.Setup(x => x.ApproveAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        var result = await service.ApproveBookingAsync(
            booking.Id,
            Guid.NewGuid(),
            isAdmin: true);

        result.Should().BeTrue();
        repository.Verify(x => x.ApproveAsync(
            booking.Id,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task RejectBookingAsync_RejectsUnauthorizedManager()
    {
        var (service, repository, _, managerRepository) = CreateServiceWithManagers();
        var booking = CreateBooking();
        repository.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);
        managerRepository.Setup(x => x.IsManagerAssignedAsync(
                It.IsAny<Guid>(),
                booking.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var action = () => service.RejectBookingAsync(
            booking.Id,
            Guid.NewGuid(),
            isAdmin: false);

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
        repository.Verify(x => x.UpdateAsync(
            It.IsAny<Booking>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task RejectBookingAsync_UpdatesSubmittedBooking()
    {
        var (service, repository, _) = CreateService();
        var booking = CreateBooking();
        repository.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);

        var result = await service.RejectBookingAsync(
            booking.Id,
            Guid.NewGuid(),
            isAdmin: true);

        result.Should().BeTrue();
        booking.Status.Should().Be(BookingStatus.Rejected);
        repository.Verify(x => x.UpdateAsync(
            booking,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    private static (
        BookingService Service,
        Mock<IBookingRepository> BookingRepository,
        Mock<IRoomRepository> RoomRepository) CreateService()
    {
        var (service, bookingRepository, roomRepository, _) =
            CreateServiceWithManagers();
        return (service, bookingRepository, roomRepository);
    }

    private static (
        BookingService Service,
        Mock<IBookingRepository> BookingRepository,
        Mock<IRoomRepository> RoomRepository,
        Mock<IHotelManagerRepository> ManagerRepository) CreateServiceWithManagers()
    {
        var bookingRepository = new Mock<IBookingRepository>();
        var roomRepository = new Mock<IRoomRepository>();
        var managerRepository = new Mock<IHotelManagerRepository>();
        return (
            new BookingService(
                bookingRepository.Object,
                roomRepository.Object,
                managerRepository.Object),
            bookingRepository,
            roomRepository,
            managerRepository);
    }

    private static CreateBookingDto CreateBookingDtoFor(
        Mock<IRoomRepository> roomRepository,
        DateTime checkIn,
        DateTime checkOut)
    {
        var room = CreateRoom();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        return CreateBookingDtoFor(room, checkIn, checkOut);
    }

    private static CreateBookingDto CreateBookingDtoFor(
        Room room,
        DateTime checkIn,
        DateTime? checkOut = null,
        Guid? hotelId = null)
    {
        return new CreateBookingDto
        {
            HotelId = hotelId ?? room.RoomType.HotelId,
            RoomId = room.Id,
            CheckIn = checkIn,
            CheckOut = checkOut ?? checkIn.AddDays(1),
            NumberOfGuests = 1
        };
    }

    private static Room CreateRoom()
    {
        return new Room
        {
            Id = Guid.NewGuid(),
            RoomNumber = "203",
            RoomType = new RoomType
            {
                Id = Guid.NewGuid(),
                HotelId = Guid.NewGuid(),
                Name = "Standard",
                Capacity = 2,
                PricePerNight = 125
            }
        };
    }

    private static Booking CreateBooking()
    {
        return new Booking
        {
            Id = Guid.NewGuid(),
            UserId = Guid.NewGuid(),
            HotelId = Guid.NewGuid(),
            Hotel = new Hotel
            {
                Id = Guid.NewGuid(),
                Name = "Harbor Hotel",
                Address = "1 Bay Road",
                City = "Port",
                Country = "Example"
            },
            RoomId = Guid.NewGuid(),
            Room = new Room
            {
                Id = Guid.NewGuid(),
                RoomNumber = "203",
                RoomType = new RoomType
                {
                    Id = Guid.NewGuid(),
                    Name = "Standard",
                    Capacity = 2,
                    PricePerNight = 125
                }
            },
            CheckIn = DateTime.UtcNow.Date.AddDays(10),
            CheckOut = DateTime.UtcNow.Date.AddDays(12),
            NumberOfGuests = 1,
            PricePerNight = 125,
            TotalPrice = 250,
            Status = BookingStatus.Submitted
        };
    }
}
