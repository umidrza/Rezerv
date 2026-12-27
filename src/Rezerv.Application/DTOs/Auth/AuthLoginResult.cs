namespace Rezerv.Application.DTOs.Auth;

public sealed record AuthLoginResult(
    AuthResponseDto? Authentication,
    Guid? ChallengeId,
    IReadOnlyList<string> AvailableChannels);
