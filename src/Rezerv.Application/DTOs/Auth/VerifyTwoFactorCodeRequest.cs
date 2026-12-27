using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.Auth;

public sealed record VerifyTwoFactorCodeRequest
{
    [Required]
    public required Guid ChallengeId { get; init; }

    [Required]
    [StringLength(20, MinimumLength = 4)]
    public required string Code { get; init; }
}
