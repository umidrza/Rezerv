using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.HotelRegistration;

public sealed record RejectHotelRegistrationDto
{
    [Required]
    [StringLength(2000, MinimumLength = 1)]
    public required string Reason { get; init; }
}
