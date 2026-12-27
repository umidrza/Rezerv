namespace Rezerv.Application.DTOs.Notifications;

public sealed record NotificationCounts(
    int TotalCount,
    int UnreadCount,
    int BookingCount,
    int PriceAlertCount,
    int SecurityCount);
