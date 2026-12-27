using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;

namespace Rezerv.Infrastructure.Identity;

public class ApplicationUser : IdentityUser<Guid>
{
    public string FullName { get; set; } = string.Empty;

    public DateOnly? DateOfBirth { get; set; }

    [MaxLength(100)]
    public string? CountryOrRegion { get; set; }

    [MaxLength(80)]
    public string? PreferredBedType { get; set; }

    [MaxLength(120)]
    public string? FloorPreference { get; set; }

    [MaxLength(500)]
    public string? SpecialRequests { get; set; }

    public bool IsActive { get; set; } = true;

    [MaxLength(5)]
    public string Language { get; set; } = "en";

    [MaxLength(3)]
    public string Currency { get; set; } = "USD";
}