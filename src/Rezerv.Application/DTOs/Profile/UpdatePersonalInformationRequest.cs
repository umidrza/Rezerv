using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.Profile;

public sealed record UpdatePersonalInformationRequest
{
    [Required, StringLength(100)]
    public required string FirstName { get; init; }

    [Required, StringLength(100)]
    public required string LastName { get; init; }

    [Phone, StringLength(32)]
    public string? PhoneNumber { get; init; }

    public DateOnly? DateOfBirth { get; init; }

    [StringLength(100)]
    public string? CountryOrRegion { get; init; }
}
