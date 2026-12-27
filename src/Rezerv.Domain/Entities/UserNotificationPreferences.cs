namespace Rezerv.Domain.Entities;

public class UserNotificationPreferences
{
    public Guid UserId { get; set; }

    public bool BookingNotificationsEnabled { get; set; } = true;

    public bool PriceAlertsEnabled { get; set; } = true;

    public bool SecurityNotificationsEnabled { get; set; } = true;

    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}
