using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.AccountSettings;

public sealed record ChangePasswordRequest
{
    [Required]
    public required string CurrentPassword { get; init; }

    [Required]
    [StringLength(128, MinimumLength = 8)]
    public required string NewPassword { get; init; }
}
