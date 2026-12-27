using Rezerv.Application.DTOs.Notifications;
using Rezerv.Domain.Enums;

namespace Rezerv.Application.Interfaces;

public interface IInAppNotificationService
{
    Task<NotificationCenterResponse> GetNotificationsAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<int> GetUnreadCountAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<bool> MarkReadAsync(
        Guid userId,
        Guid notificationId,
        CancellationToken cancellationToken = default);

    Task MarkAllReadAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<NotificationPreferencesResponse> GetPreferencesAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<NotificationPreferencesResponse> UpdatePreferencesAsync(
        Guid userId,
        UpdateNotificationPreferencesRequest request,
        CancellationToken cancellationToken = default);

    Task NotifyBookingSubmittedAsync(
        Guid userId,
        Guid bookingId,
        string hotelName,
        DateTime checkIn,
        CancellationToken cancellationToken = default);

    Task NotifyBookingStatusChangedAsync(
        Guid userId,
        Guid bookingId,
        string hotelName,
        BookingStatus status,
        CancellationToken cancellationToken = default);

    Task NotifySecuritySignInAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task NotifyLowerHotelRateAsync(
        Guid hotelId,
        string hotelName,
        Guid roomTypeId,
        decimal pricePerNight,
        CancellationToken cancellationToken = default);

    Task ProcessScheduledNotificationsAsync(
        DateTimeOffset now,
        CancellationToken cancellationToken = default);
}
