using Rezerv.Application.DTOs.Notifications;
using Rezerv.Domain.Entities;

namespace Rezerv.Application.Interfaces;

public interface INotificationRepository
{
    Task<List<UserNotification>> GetLatestByUserIdAsync(
        Guid userId,
        int count,
        CancellationToken cancellationToken = default);

    Task<NotificationCounts> GetCountsByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<int> GetUnreadCountByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<bool> MarkReadAsync(
        Guid userId,
        Guid notificationId,
        CancellationToken cancellationToken = default);

    Task MarkAllReadAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<UserNotificationPreferences?> GetPreferencesAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task SavePreferencesAsync(
        UserNotificationPreferences preferences,
        CancellationToken cancellationToken = default);

    Task AddIfNotExistsAsync(
        UserNotification notification,
        CancellationToken cancellationToken = default);

    Task<List<Guid>> GetFavoriteUserIdsByHotelIdAsync(
        Guid hotelId,
        CancellationToken cancellationToken = default);

    Task<List<Booking>> GetUpcomingCheckInBookingsAsync(
        DateTime fromUtc,
        DateTime untilUtc,
        CancellationToken cancellationToken = default);

    Task<List<Booking>> GetReviewPromptBookingsAsync(
        DateTime fromUtc,
        DateTime untilUtc,
        CancellationToken cancellationToken = default);
}
