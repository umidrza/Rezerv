namespace Rezerv.Application.DTOs.AccountSettings;

public sealed record AccountSessionResponse(
    Guid Id,
    string UserAgent,
    DateTimeOffset CreatedAt,
    bool IsCurrent);
