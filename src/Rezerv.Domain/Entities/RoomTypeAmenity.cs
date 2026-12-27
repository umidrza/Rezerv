namespace Rezerv.Domain.Entities;

public class RoomTypeAmenity
{
    public Guid Id { get; set; }

    public Guid RoomTypeId { get; set; }

    public required string Name { get; set; }

    public RoomType RoomType { get; set; } = null!;
}
