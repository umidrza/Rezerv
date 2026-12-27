
using System.ComponentModel.DataAnnotations;
using Rezerv.Application.Validation;

namespace Rezerv.Application.DTOs.Hotel;

public class UpdateHotelDto : IValidatableObject
{
    [Required]
    [StringLength(200, MinimumLength = 1)]
    public string Name { get; set; } = string.Empty;

    [StringLength(2000)]
    public string Description { get; set; } = string.Empty;

    [Required]
    [StringLength(300, MinimumLength = 1)]
    public string Address { get; set; } = string.Empty;

    [Required]
    [StringLength(100, MinimumLength = 1)]
    public string City { get; set; } = string.Empty;

    [Required]
    [StringLength(100, MinimumLength = 1)]
    public string Country { get; set; } = string.Empty;

    [Range(1, 5)]
    public int StarRating { get; set; }

    [StringLength(80)]
    public string? HotelType { get; set; }

    [EmailAddress]
    [StringLength(254)]
    public string? ContactEmail { get; set; }

    [Phone]
    [StringLength(40)]
    public string? ContactPhone { get; set; }

    [StringLength(200)]
    public string? SeoTitle { get; set; }

    [StringLength(500)]
    public string? SeoDescription { get; set; }

    [StringLength(5)]
    public string? CheckInTime { get; set; }

    [StringLength(5)]
    public string? CheckOutTime { get; set; }

    [StringLength(40)]
    public string? CancellationPolicy { get; set; }

    [StringLength(2000)]
    public string? HouseRules { get; set; }

    [MaxLength(30)]
    public IReadOnlyList<string>? Facilities { get; set; }

    [Url]
    [StringLength(2048)]
    public string? PrimaryImageUrl { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (HotelValidation.GetPrimaryImageUrlError(PrimaryImageUrl) is not null)
        {
            yield return new ValidationResult(
                "Primary image URL must use HTTP or HTTPS.",
                new[] { nameof(PrimaryImageUrl) });
        }
    }
}
