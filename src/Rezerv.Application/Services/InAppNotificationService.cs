using System.Globalization;
using Rezerv.Application.DTOs.Notifications;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Application.Services;

public sealed class InAppNotificationService(
    INotificationRepository notificationRepository) : IInAppNotificationService
{
    private const int LatestNotificationCount = 100;

    public async Task<NotificationCenterResponse> GetNotificationsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var notifications = await notificationRepository.GetLatestByUserIdAsync(
            userId,
            LatestNotificationCount,
            cancellationToken);
        var counts = await notificationRepository.GetCountsByUserIdAsync(
            userId,
            cancellationToken);

        return new NotificationCenterResponse(
            notifications.Select(Map).ToList(),
            counts.TotalCount,
            counts.UnreadCount,
            counts.BookingCount,
            counts.PriceAlertCount,
            counts.SecurityCount);
    }

    public Task<int> GetUnreadCountAsync(
        Guid userId,
        CancellationToken cancellationToken = default) =>
        notificationRepository.GetUnreadCountByUserIdAsync(
            userId,
            cancellationToken);

    public Task<bool> MarkReadAsync(
        Guid userId,
        Guid notificationId,
        CancellationToken cancellationToken = default) =>
        notificationRepository.MarkReadAsync(
            userId,
            notificationId,
            cancellationToken);

    public Task MarkAllReadAsync(
        Guid userId,
        CancellationToken cancellationToken = default) =>
        notificationRepository.MarkAllReadAsync(userId, cancellationToken);

    public async Task<NotificationPreferencesResponse> GetPreferencesAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var preferences = await notificationRepository.GetPreferencesAsync(
            userId,
            cancellationToken);

        return Map(preferences ?? new UserNotificationPreferences { UserId = userId });
    }

    public async Task<NotificationPreferencesResponse> UpdatePreferencesAsync(
        Guid userId,
        UpdateNotificationPreferencesRequest request,
        CancellationToken cancellationToken = default)
    {
        var preferences = new UserNotificationPreferences
        {
            UserId = userId,
            BookingNotificationsEnabled = request.BookingNotificationsEnabled,
            PriceAlertsEnabled = request.PriceAlertsEnabled,
            SeasonalOffersEnabled = request.SeasonalOffersEnabled,
            SecurityNotificationsEnabled = request.SecurityNotificationsEnabled,
            UpdatedAt = DateTimeOffset.UtcNow
        };

        await notificationRepository.SavePreferencesAsync(
            preferences,
            cancellationToken);

        return Map(preferences);
    }

    public Task NotifyBookingSubmittedAsync(
        Guid userId,
        Guid bookingId,
        string hotelName,
        DateTime checkIn,
        CancellationToken cancellationToken = default) =>
        CreateAsync(
            userId,
            NotificationCategory.Bookings,
            "Reservation awaiting hotel confirmation",
            $"{hotelName} received your request for {FormatDate(checkIn)}.",
            "Pending",
            $"/bookings/{bookingId}",
            $"booking-submitted:{bookingId}",
            cancellationToken);

    public Task NotifyBookingStatusChangedAsync(
        Guid userId,
        Guid bookingId,
        string hotelName,
        BookingStatus status,
        CancellationToken cancellationToken = default)
    {
        var (title, badge) = status switch
        {
            BookingStatus.Approved => ("Reservation confirmed", "Confirmed"),
            BookingStatus.Rejected => ("Reservation was declined", "Rejected"),
            BookingStatus.Cancelled => ("Reservation was cancelled", "Cancelled"),
            _ => ($"Reservation status changed to {status}", status.ToString())
        };

        return CreateAsync(
            userId,
            NotificationCategory.Bookings,
            title,
            $"Your reservation at {hotelName} is now {status}.",
            badge,
            $"/bookings/{bookingId}",
            $"booking-status:{bookingId}:{status}",
            cancellationToken);
    }

    public Task NotifySecuritySignInAsync(
        Guid userId,
        CancellationToken cancellationToken = default) =>
        CreateAsync(
            userId,
            NotificationCategory.Security,
            "New sign-in detected",
            "A new sign-in to your Rezerv account was detected. If this wasn't you, secure your account.",
            null,
            null,
            null,
            cancellationToken);

    public async Task NotifyLowerHotelRateAsync(
        Guid hotelId,
        string hotelName,
        Guid roomTypeId,
        decimal pricePerNight,
        CancellationToken cancellationToken = default)
    {
        var userIds = await notificationRepository.GetFavoriteUserIdsByHotelIdAsync(
            hotelId,
            cancellationToken);

        foreach (var userId in userIds)
        {
            await CreateAsync(
                userId,
                NotificationCategory.PriceAlerts,
                $"A lower rate is available at {hotelName}",
                "A new room type is available at a lower nightly price for one of your saved hotels.",
                "Saved Hotel",
                $"/hotels/{hotelId}",
                $"price-drop:{hotelId}:{roomTypeId}",
                cancellationToken,
                pricePerNight);
        }
    }

    public async Task ProcessScheduledNotificationsAsync(
        DateTimeOffset now,
        CancellationToken cancellationToken = default)
    {
        var nowUtc = now.UtcDateTime;
        var upcomingBookings =
            await notificationRepository.GetUpcomingCheckInBookingsAsync(
                nowUtc,
                now.AddHours(48).UtcDateTime,
                cancellationToken);

        foreach (var booking in upcomingBookings)
        {
            await CreateAsync(
                booking.UserId,
                NotificationCategory.Bookings,
                "Check-in is within 48 hours",
                $"Your stay at {booking.Hotel.Name} begins on {FormatDate(booking.CheckIn)}. Review your booking details before arrival.",
                "Upcoming Stay",
                $"/bookings/{booking.Id}",
                $"check-in-reminder:{booking.Id}",
                cancellationToken);
        }

        var reviewPromptBookings =
            await notificationRepository.GetReviewPromptBookingsAsync(
                now.AddDays(-7).UtcDateTime,
                nowUtc,
                cancellationToken);

        foreach (var booking in reviewPromptBookings)
        {
            await CreateAsync(
                booking.UserId,
                NotificationCategory.Bookings,
                $"How was your stay at {booking.Hotel.Name}?",
                $"Share your experience to help other travelers choose confidently.",
                "Completed",
                $"/hotels/{booking.HotelId}#reviews",
                $"review-prompt:{booking.Id}",
                cancellationToken);
        }
    }

    private async Task CreateAsync(
        Guid userId,
        NotificationCategory category,
        string title,
        string message,
        string? badgeText,
        string? targetUrl,
        string? deduplicationKey,
        CancellationToken cancellationToken,
        decimal? pricePerNight = null)
    {
        var preferences = await notificationRepository.GetPreferencesAsync(
            userId,
            cancellationToken);

        if (preferences is not null && !IsEnabled(preferences, category))
            return;

        await notificationRepository.AddIfNotExistsAsync(
            new UserNotification
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Category = category,
                Title = title,
                Message = message,
                BadgeText = badgeText,
                TargetUrl = targetUrl,
                PricePerNight = pricePerNight,
                IsRead = false,
                CreatedAt = DateTimeOffset.UtcNow,
                DeduplicationKey = deduplicationKey
            },
            cancellationToken);
    }

    private static bool IsEnabled(
        UserNotificationPreferences preferences,
        NotificationCategory category) =>
        category switch
        {
            NotificationCategory.Bookings => preferences.BookingNotificationsEnabled,
            NotificationCategory.PriceAlerts => preferences.PriceAlertsEnabled,
            NotificationCategory.Security => preferences.SecurityNotificationsEnabled,
            _ => false
        };

    private static NotificationResponse Map(UserNotification notification) =>
        new(
            notification.Id,
            notification.Category.ToString(),
            notification.Title,
            notification.Message,
            notification.BadgeText,
            notification.TargetUrl,
            notification.PricePerNight,
            notification.IsRead,
            notification.CreatedAt);

    private static NotificationPreferencesResponse Map(
        UserNotificationPreferences preferences) =>
        new(
            preferences.BookingNotificationsEnabled,
            preferences.PriceAlertsEnabled,
            preferences.SeasonalOffersEnabled,
            preferences.SecurityNotificationsEnabled);

    private static string FormatDate(DateTime date) =>
        date.ToString("d MMM yyyy", CultureInfo.InvariantCulture);
}
