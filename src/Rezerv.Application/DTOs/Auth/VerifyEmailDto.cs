using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.Auth;

public sealed class VerifyEmailDto
{
    [Required, EmailAddress, StringLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Token { get; set; } = string.Empty;
}
