using FluentAssertions;
using Moq;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Tests;

public sealed class BookingServiceTests
{
    [Theory]
    [InlineData(BookingStatus.Submitted)]
    [InlineData(BookingStatus.Approved)]
    public async Task CancelBookingAsync_CancelsOwnersEligibleBooking(
        BookingStatus status)
    {
        var (service, repository) = CreateService();
        var booking = CreateBooking(status);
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
    };
}
