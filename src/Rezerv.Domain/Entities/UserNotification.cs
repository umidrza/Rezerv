using Rezerv.Domain.Enums;

namespace Rezerv.Domain.Entities;

public class UserNotification
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public NotificationCategory Category { get; set; }

    public required string Title { get; set; }

    public required string Message { get; set; }

    public string? BadgeText { get; set; }

    public string? TargetUrl { get; set; }

    public decimal? PricePerNight { get; set; }

    public bool IsRead { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public string? DeduplicationKey { get; set; }
}
