using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.Auth;

public sealed class ResendEmailVerificationDto
{
    [Required, EmailAddress, StringLength(254)]
    public string Email { get; set; } = string.Empty;
}
