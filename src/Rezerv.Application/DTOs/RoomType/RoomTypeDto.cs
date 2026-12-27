namespace Rezerv.Application.DTOs.RoomType;

/// <summary>Represents a room category and its physical room inventory.</summary>
public class RoomTypeDto
{
    public Guid Id { get; set; }
    public Guid HotelId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public decimal RoomSizeSquareMeters { get; set; }
    public int MaximumAdults { get; set; }
    public int MaximumChildren { get; set; }
    public decimal PricePerNight { get; set; }
    public int PhysicalRoomCount { get; set; }
    public int ActiveRoomCount { get; set; }
    public string? ImageUrl { get; set; }
    public List<RoomTypeBedDto> Beds { get; set; } = [];
    public List<string> Amenities { get; set; } = [];
}