using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.AccountSettings;

public sealed record UpdateAccountPreferencesRequest
{
    [Required]
    [RegularExpression("^(en|az|tr|ru)$")]
    public required string Language { get; init; }

    [Required]
    [RegularExpression("^USD$")]
    public required string Currency { get; init; }
}
