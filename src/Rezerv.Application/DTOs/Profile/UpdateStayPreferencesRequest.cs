using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.Profile;

public sealed record UpdateStayPreferencesRequest
{
    [StringLength(80)]
    public string? PreferredBedType { get; init; }

    [StringLength(120)]
    public string? FloorPreference { get; init; }

    [StringLength(500)]
    public string? SpecialRequests { get; init; }
}
