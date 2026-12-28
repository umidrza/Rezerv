using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.RoomType;

/// <summary>Updates the editable details of a room type.</summary>
public sealed record UpdateRoomTypeDto
{
    [Required]
    [StringLength(100, MinimumLength = 1)]
    public string Name { get; init; } = string.Empty;

    [StringLength(1000)]
    public string Description { get; init; } = string.Empty;

    [Range(1, 100)]
    public int Capacity { get; init; }

    [Range(typeof(decimal), "0.01", "99999999.99")]
    public decimal PricePerNight { get; init; }

    [Range(typeof(decimal), "1", "5000")]
    public decimal? RoomSizeSquareMeters { get; init; }

    [Range(1, 100)]
    public int? MaximumAdults { get; init; }

    [Range(0, 100)]
    public int? MaximumChildren { get; init; }

    public List<RoomTypeBedInputDto>? Beds { get; init; }

    public List<string>? Amenities { get; init; }
}
