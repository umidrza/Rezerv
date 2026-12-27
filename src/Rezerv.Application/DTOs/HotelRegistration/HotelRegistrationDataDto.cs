using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.HotelRegistration;

public sealed record HotelRegistrationDataDto
{
    [StringLength(200)]
    public string? Name { get; init; }

    [StringLength(2000)]
    public string? Description { get; init; }

    [StringLength(80)]
    public string? HotelType { get; init; }

    [Range(1, 5)]
    public int? StarRating { get; init; }

    [StringLength(254)]
    public string? ContactEmail { get; init; }

    [StringLength(40)]
    public string? ContactPhone { get; init; }

    [StringLength(300)]
    public string? Address { get; init; }

    [StringLength(100)]
    public string? City { get; init; }

    [StringLength(100)]
    public string? Country { get; init; }

    [MaxLength(30)]
    public IReadOnlyList<string>? Facilities { get; init; }

    [StringLength(10)]
    public string? CheckInTime { get; init; }

    [StringLength(10)]
    public string? CheckOutTime { get; init; }

    [StringLength(40)]
    public string? CancellationPolicy { get; init; }

    [StringLength(2000)]
    public string? HouseRules { get; init; }

    [MaxLength(10)]
    public IReadOnlyList<string>? ImageUrls { get; init; }
}
