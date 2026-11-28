using NSubstitute;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Tests;

public sealed class BookingServiceTests
{
    [Fact]
    public async Task CancelBookingAsync_RejectsAnotherUsersBooking()
    {
        var bookingId = Guid.NewGuid();
        var ownerId = Guid.NewGuid();
        var repository = Substitute.For<IBookingRepository>();
        repository.GetByIdAsync(bookingId, Arg.Any<CancellationToken>())
            .Returns(Task.FromResult<Booking?>(new Booking
            {
                Id = bookingId,
                UserId = ownerId,
                Status = BookingStatus.Submitted
            }));
        var service = CreateService(repository);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(
            () => service.CancelBookingAsync(bookingId, Guid.NewGuid()));

        await repository.DidNotReceive().UpdateAsync(
            Arg.Any<Booking>(),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task CancelBookingAsync_RejectsTerminalBookingState()
    {
        var bookingId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var repository = Substitute.For<IBookingRepository>();
        repository.GetByIdAsync(bookingId, Arg.Any<CancellationToken>())
            .Returns(Task.FromResult<Booking?>(new Booking
            {
                Id = bookingId,
                UserId = userId,
                Status = BookingStatus.Rejected
            }));
        var service = CreateService(repository);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.CancelBookingAsync(bookingId, userId));

        await repository.DidNotReceive().UpdateAsync(
            Arg.Any<Booking>(),
            Arg.Any<CancellationToken>());
    }

    private static BookingService CreateService(IBookingRepository repository)
    {
        return new BookingService(
            repository,
            Substitute.For<IRoomRepository>(),
            Substitute.For<IHotelManagerRepository>());
    }
}
