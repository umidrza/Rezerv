namespace Rezerv.Application.DTOs.Notifications;

public sealed record NotificationCenterResponse(
    IReadOnlyList<NotificationResponse> Items,
    int TotalCount,
    int UnreadCount,
    int BookingCount,
    int PriceAlertCount,
    int SecurityCount);
