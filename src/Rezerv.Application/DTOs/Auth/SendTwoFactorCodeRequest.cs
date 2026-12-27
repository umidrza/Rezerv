using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.Auth;

public sealed record SendTwoFactorCodeRequest
{
    [Required]
    public required Guid ChallengeId { get; init; }

    [Required]
    [RegularExpression("^(email|sms)$")]
    public required string Channel { get; init; }
}
