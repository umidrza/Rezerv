using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.AccountSettings;

public sealed record ConfirmPhoneVerificationRequest
{
    [Required]
    [StringLength(20, MinimumLength = 4)]
    public required string Code { get; init; }
}
