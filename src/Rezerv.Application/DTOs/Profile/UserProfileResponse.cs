namespace Rezerv.Application.DTOs.Profile;

public sealed record UserProfileResponse(
    string FirstName,
    string LastName,
    string Email,
    string? PhoneNumber,
    DateOnly? DateOfBirth,
    string? CountryOrRegion,
    string? PreferredBedType,
    string? FloorPreference,
    string? SpecialRequests);
