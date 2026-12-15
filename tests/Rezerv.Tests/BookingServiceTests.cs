using FluentAssertions;
using Moq;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Tests;

public sealed class BookingServiceTests
{
    [Fact]
    public async Task CancelBookingAsync_CancelsOwnersSubmittedBooking()
    {
        var (service, repository) = CreateService();
        var booking = CreateBooking(BookingStatus.Submitted);
        repository.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);
        repository.Setup(x => x.UpdateAsync(
                booking,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        await service.CancelBookingAsync(booking.Id, booking.UserId);

        booking.Status.Should().Be(BookingStatus.Cancelled);
        repository.Verify(x => x.UpdateAsync(
            booking,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CancelBookingAsync_SendsCancelledStatusNotification()
    {
        var repository = new Mock<IBookingRepository>();
        var notifications = new Mock<IBookingNotificationService>();
        var booking = CreateBooking(BookingStatus.Submitted);
        booking.Hotel = new Hotel
        {
            Id = booking.HotelId,
            Name = "Harbor Hotel",
            Address = "1 Bay Road",
            City = "Port",
            Country = "Example"
        };
        repository.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);
        repository.Setup(x => x.UpdateAsync(
                booking,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var service = new BookingService(
            repository.Object,
            new Mock<IRoomRepository>().Object,
            new Mock<IHotelManagerRepository>().Object,
            notifications.Object);

        await service.CancelBookingAsync(booking.Id, booking.UserId);

        notifications.Verify(x => x.SendStatusChangedAsync(
            booking.UserId,
            booking.Id,
            "Harbor Hotel",
            BookingStatus.Cancelled,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CancelBookingAsync_RefundsPaidApprovedReservation()
    {
        var repository = new Mock<IBookingRepository>();
        var payments = new Mock<IPaymentService>();
        var booking = CreateBooking(BookingStatus.Approved);
        booking.PaymentStatus = PaymentStatus.Paid;
        booking.Hotel = new Hotel
        {
            Id = booking.HotelId,
            Name = "Harbor Hotel",
            Address = "1 Bay Road",
            City = "Port",
            Country = "Example"
        };
        repository.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);
        repository.Setup(x => x.UpdateAsync(
                booking,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var service = new BookingService(
            repository.Object,
            new Mock<IRoomRepository>().Object,
            new Mock<IHotelManagerRepository>().Object,
            null,
            payments.Object);

        await service.CancelBookingAsync(booking.Id, booking.UserId);

        payments.Verify(x => x.RefundAsync(
            booking.Id,
            booking.UserId,
            It.IsAny<CancellationToken>()), Times.Once);
        booking.Status.Should().Be(BookingStatus.Cancelled);
    }

    [Fact]
    public async Task CompleteExpiredApprovedBookingsAsync_DelegatesToRepository()
    {
        var (service, repository) = CreateService();
        var now = new DateTime(2035, 5, 20, 0, 0, 0, DateTimeKind.Utc);
        repository.Setup(x => x.CompleteExpiredApprovedBookingsAsync(
                now,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(3);

        var completedCount = await service.CompleteExpiredApprovedBookingsAsync(now);

        completedCount.Should().Be(3);
        repository.Verify(x => x.CompleteExpiredApprovedBookingsAsync(
            now,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ExpireUnpaidBookingsAsync_UsesThirtyMinuteUtcCutoff()
    {
        var repository = new Mock<IBookingRepository>();
        repository.Setup(x => x.ExpireUnpaidSubmittedBookingsAsync(
                It.IsAny<DateTime>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(2);
        var service = new BookingService(
            repository.Object,
            new Mock<IRoomRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);
        var now = new DateTime(2035, 5, 20, 12, 0, 0, DateTimeKind.Utc);

        var expiredCount = await service.ExpireUnpaidBookingsAsync(now);

        Assert.Equal(2, expiredCount);
        repository.Verify(x => x.ExpireUnpaidSubmittedBookingsAsync(
            now.AddMinutes(-30),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CancelBookingAsync_RejectsAnotherUsersBooking()
    {
        var (service, repository) = CreateService();
        var booking = CreateBooking(BookingStatus.Submitted);
        repository.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);

        var action = () => service.CancelBookingAsync(
            booking.Id,
            Guid.NewGuid());

        await action.Should().ThrowAsync<UnauthorizedAccessException>()
            .WithMessage("You cannot cancel this booking.");
        repository.Verify(x => x.UpdateAsync(
            It.IsAny<Booking>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(BookingStatus.Draft)]
    [InlineData(BookingStatus.Rejected)]
    [InlineData(BookingStatus.Cancelled)]
    [InlineData(BookingStatus.Completed)]
    public async Task CancelBookingAsync_RejectsUnsupportedBookingStatus(
        BookingStatus status)
    {
        var (service, repository) = CreateService();
        var booking = CreateBooking(status);
        repository.Setup(x => x.GetByIdAsync(
                booking.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(booking);

        var action = () => service.CancelBookingAsync(booking.Id, booking.UserId);

        await action.Should().ThrowAsync<InvalidOperationException>();
        repository.Verify(x => x.UpdateAsync(
            It.IsAny<Booking>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CancelBookingAsync_ThrowsWhenBookingDoesNotExist()
    {
        var (service, repository) = CreateService();
        var bookingId = Guid.NewGuid();
        repository.Setup(x => x.GetByIdAsync(
                bookingId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Booking?)null);

        var action = () => service.CancelBookingAsync(bookingId, Guid.NewGuid());

        await action.Should().ThrowAsync<KeyNotFoundException>();
        repository.Verify(x => x.UpdateAsync(
            It.IsAny<Booking>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    private static (BookingService Service, Mock<IBookingRepository> Repository)
        CreateService()
    {
        var repository = new Mock<IBookingRepository>();
        var service = new BookingService(
            repository.Object,
            new Mock<IRoomRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);
        return (service, repository);
    }

    private static Booking CreateBooking(BookingStatus status) => new()
    {
        Id = Guid.NewGuid(),
        UserId = Guid.NewGuid(),
        HotelId = Guid.NewGuid(),
        RoomId = Guid.NewGuid(),
        Status = status
        ,CheckIn = DateTime.UtcNow.AddDays(30),
        CheckOut = DateTime.UtcNow.AddDays(32)
    };
}
