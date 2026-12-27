namespace Rezerv.Domain.Entities;

public class RoomType
{
    public Guid Id { get; set; }

    public Guid HotelId { get; set; }

    public required string Name { get; set; }

    public string Description { get; set; } = string.Empty;

    public int Capacity { get; set; }

    public decimal RoomSizeSquareMeters { get; set; }

    public int MaximumAdults { get; set; }

    public int MaximumChildren { get; set; }

    public decimal PricePerNight { get; set; }

    public Hotel Hotel { get; set; } = null!;

    public ICollection<Room> Rooms { get; set; } = new List<Room>();

    public ICollection<RoomTypeBed> Beds { get; set; } = new List<RoomTypeBed>();

    public ICollection<RoomTypeAmenity> Amenities { get; set; } = new List<RoomTypeAmenity>();

    public ICollection<RoomTypeImage> Images { get; set; } = new List<RoomTypeImage>();

    public ICollection<RoomTypeAvailabilityOverride> AvailabilityOverrides { get; set; } =
        new List<RoomTypeAvailabilityOverride>();
}