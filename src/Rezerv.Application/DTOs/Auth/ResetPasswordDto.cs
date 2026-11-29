using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.Auth;

public sealed class ResetPasswordDto
{
    [Required, EmailAddress, StringLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Token { get; set; } = string.Empty;

    [Required, StringLength(128, MinimumLength = 8)]
    public string NewPassword { get; set; } = string.Empty;
}
