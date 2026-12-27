using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.Notifications;

public sealed record UpdateNotificationPreferencesRequest
{
    [Required]
    public required bool BookingNotificationsEnabled { get; init; }

    [Required]
    public required bool PriceAlertsEnabled { get; init; }

    public bool SeasonalOffersEnabled { get; init; }

    [Required]
    public required bool SecurityNotificationsEnabled { get; init; }
}
