namespace Rezerv.Application.DTOs.AccountSettings;

public sealed record AccountSettingsResponse(
    string Language,
    string Currency,
    bool TwoFactorEnabled,
    string Email,
    bool EmailConfirmed,
    string? PhoneNumber,
    bool PhoneNumberConfirmed);
