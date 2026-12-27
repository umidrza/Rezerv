namespace Rezerv.Application.DTOs.Notifications;

public sealed record NotificationPreferencesResponse(
    bool BookingNotificationsEnabled,
    bool PriceAlertsEnabled,
    bool SeasonalOffersEnabled,
    bool SecurityNotificationsEnabled);
