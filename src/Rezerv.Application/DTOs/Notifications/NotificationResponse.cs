namespace Rezerv.Application.DTOs.Notifications;

public sealed record NotificationResponse(
    Guid Id,
    string Category,
    string Title,
    string Message,
    string? BadgeText,
    string? TargetUrl,
    decimal? PricePerNight,
    bool IsRead,
    DateTimeOffset CreatedAt);
