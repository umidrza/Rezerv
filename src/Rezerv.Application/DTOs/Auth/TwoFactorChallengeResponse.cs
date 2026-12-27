namespace Rezerv.Application.DTOs.Auth;

public sealed record TwoFactorChallengeResponse(
    Guid ChallengeId,
    IReadOnlyList<string> AvailableChannels);
