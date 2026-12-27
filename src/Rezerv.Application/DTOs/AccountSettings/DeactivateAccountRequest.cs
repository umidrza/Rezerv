using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.AccountSettings;

public sealed record DeactivateAccountRequest
{
    [Required]
    public required string Password { get; init; }
}
