using Rezerv.Domain.Enums;

namespace Rezerv.Application.Interfaces;

public interface IBookingNotificationService
{
    Task SendStatusChangedAsync(
        Guid userId,
        Guid bookingId,
        string hotelName,
        BookingStatus status,
        CancellationToken cancellationToken = default);
}
