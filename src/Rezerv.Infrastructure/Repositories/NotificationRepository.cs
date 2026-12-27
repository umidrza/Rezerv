using Microsoft.EntityFrameworkCore;
using Rezerv.Application.DTOs.Notifications;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;

namespace Rezerv.Infrastructure.Repositories;

public sealed class NotificationRepository(
    ApplicationDbContext context) : INotificationRepository
{
    public Task<List<UserNotification>> GetLatestByUserIdAsync(
        Guid userId,
        int count,
        CancellationToken cancellationToken = default) =>
        context.UserNotifications
            .AsNoTracking()
            .Where(notification => notification.UserId == userId)
            .OrderByDescending(notification => notification.CreatedAt)
            .ThenByDescending(notification => notification.Id)
            .Take(count)
            .ToListAsync(cancellationToken);

    public async Task<NotificationCounts> GetCountsByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var counts = await context.UserNotifications
            .AsNoTracking()
            .Where(notification => notification.UserId == userId)
            .GroupBy(notification => notification.Category)
            .Select(group => new
            {
                Category = group.Key,
                Total = group.Count(),
                Unread = group.Count(notification => !notification.IsRead)
            })
            .ToListAsync(cancellationToken);

        return new NotificationCounts(
            counts.Sum(item => item.Total),
            counts.Sum(item => item.Unread),
            CountFor(NotificationCategory.Bookings),
            CountFor(NotificationCategory.PriceAlerts),
            CountFor(NotificationCategory.Security));

        int CountFor(NotificationCategory category) =>
            counts.FirstOrDefault(item => item.Category == category)?.Total ?? 0;
    }

    public Task<int> GetUnreadCountByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default) =>
        context.UserNotifications
            .CountAsync(
                notification =>
                    notification.UserId == userId &&
                    !notification.IsRead,
                cancellationToken);

    public async Task<bool> MarkReadAsync(
        Guid userId,
        Guid notificationId,
        CancellationToken cancellationToken = default)
    {
        var updated = await context.UserNotifications
            .Where(notification =>
                notification.Id == notificationId &&
                notification.UserId == userId)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(
                    notification => notification.IsRead,
                    true),
                cancellationToken);

        return updated > 0;
    }

    public async Task MarkAllReadAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await context.UserNotifications
            .Where(notification =>
                notification.UserId == userId &&
                !notification.IsRead)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(
                    notification => notification.IsRead,
                    true),
                cancellationToken);
    }

    public Task<UserNotificationPreferences?> GetPreferencesAsync(
        Guid userId,
        CancellationToken cancellationToken = default) =>
        context.UserNotificationPreferences
            .AsNoTracking()
            .FirstOrDefaultAsync(
                preferences => preferences.UserId == userId,
                cancellationToken);

    public async Task SavePreferencesAsync(
        UserNotificationPreferences preferences,
        CancellationToken cancellationToken = default)
    {
        var existing = await context.UserNotificationPreferences
            .FirstOrDefaultAsync(
                current => current.UserId == preferences.UserId,
                cancellationToken);

        if (existing is null)
        {
            await context.UserNotificationPreferences.AddAsync(
                preferences,
                cancellationToken);
        }
        else
        {
            existing.BookingNotificationsEnabled =
                preferences.BookingNotificationsEnabled;
            existing.PriceAlertsEnabled = preferences.PriceAlertsEnabled;
            existing.SeasonalOffersEnabled = preferences.SeasonalOffersEnabled;
            existing.SecurityNotificationsEnabled =
                preferences.SecurityNotificationsEnabled;
            existing.UpdatedAt = preferences.UpdatedAt;
        }

        await context.SaveChangesAsync(cancellationToken);
    }

    public async Task AddIfNotExistsAsync(
        UserNotification notification,
        CancellationToken cancellationToken = default)
    {
        if (notification.DeduplicationKey is not null &&
            await context.UserNotifications.AnyAsync(
                existing =>
                    existing.UserId == notification.UserId &&
                    existing.DeduplicationKey == notification.DeduplicationKey,
                cancellationToken))
        {
            return;
        }

        await context.UserNotifications.AddAsync(
            notification,
            cancellationToken);
        await context.SaveChangesAsync(cancellationToken);
    }

    public Task<List<Guid>> GetFavoriteUserIdsByHotelIdAsync(
        Guid hotelId,
        CancellationToken cancellationToken = default) =>
        context.HotelFavorites
            .AsNoTracking()
            .Where(favorite => favorite.HotelId == hotelId)
            .Select(favorite => favorite.UserId)
            .Distinct()
            .ToListAsync(cancellationToken);

    public Task<List<Booking>> GetUpcomingCheckInBookingsAsync(
        DateTime fromUtc,
        DateTime untilUtc,
        CancellationToken cancellationToken = default) =>
        context.Bookings
            .AsNoTracking()
            .Where(booking =>
                booking.Status == BookingStatus.Approved &&
                booking.CheckIn >= fromUtc &&
                booking.CheckIn <= untilUtc &&
                !context.UserNotificationPreferences.Any(preferences =>
                    preferences.UserId == booking.UserId &&
                    !preferences.BookingNotificationsEnabled))
            .Include(booking => booking.Hotel)
            .OrderBy(booking => booking.CheckIn)
            .ToListAsync(cancellationToken);

    public Task<List<Booking>> GetReviewPromptBookingsAsync(
        DateTime fromUtc,
        DateTime untilUtc,
        CancellationToken cancellationToken = default) =>
        context.Bookings
            .AsNoTracking()
            .Where(booking =>
                booking.Status == BookingStatus.Completed &&
                booking.CheckOut >= fromUtc &&
                booking.CheckOut <= untilUtc &&
                !context.UserNotificationPreferences.Any(preferences =>
                    preferences.UserId == booking.UserId &&
                    !preferences.BookingNotificationsEnabled) &&
                !context.HotelReviews.Any(review =>
                    review.HotelId == booking.HotelId &&
                    review.UserId == booking.UserId))
            .Include(booking => booking.Hotel)
            .OrderBy(booking => booking.CheckOut)
            .ToListAsync(cancellationToken);
}
