using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.HotelRegistration;

public sealed record SaveHotelRegistrationDraftDto
{
    [Required]
    public required HotelRegistrationDataDto Data { get; init; }
}
