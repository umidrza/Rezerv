using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Http;

namespace Rezerv.Application.DTOs.RoomType;

/// <summary>Creates a room type, its physical rooms, and its profile details.</summary>
public sealed record CreateRoomTypeWizardDto
{
    [Required]
    public Guid HotelId { get; init; }

    [Required]
    [StringLength(100, MinimumLength = 1)]
    public string Name { get; init; } = string.Empty;

    [Range(typeof(decimal), "1", "5000")]
    public decimal RoomSizeSquareMeters { get; init; }

    [Range(1, 1000)]
    public int NumberOfPhysicalRooms { get; init; }

    [Range(1, 100)]
    public int MaximumAdults { get; init; }

    [Range(0, 100)]
    public int MaximumChildren { get; init; }

    [StringLength(1000)]
    public string Description { get; init; } = string.Empty;

    [Required]
    [StringLength(20, MinimumLength = 1)]
    [RegularExpression("^[A-Za-z0-9-]+$")]
    public string RoomNumberPrefix { get; init; } = string.Empty;

    [Range(0, 200)]
    public int Floor { get; init; }

    [MinLength(1)]
    public List<RoomTypeBedInputDto> Beds { get; init; } = [];

    public List<string> Amenities { get; init; } = [];

    [Range(typeof(decimal), "0.01", "99999999.99")]
    public decimal PricePerNight { get; init; }

    [JsonIgnore]
    public List<IFormFile> Images { get; init; } = [];
}

/// <summary>Specifies the type and quantity of a bed in a room type.</summary>
public sealed record RoomTypeBedInputDto
{
    [Required]
    [StringLength(40, MinimumLength = 1)]
    public string BedType { get; init; } = string.Empty;

    [Range(1, 10)]
    public int Quantity { get; init; }
}
