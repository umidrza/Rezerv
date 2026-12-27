namespace Rezerv.Domain.Entities;

public class RoomTypeBed
{
    public Guid Id { get; set; }

    public Guid RoomTypeId { get; set; }

    public required string BedType { get; set; }

    public int Quantity { get; set; }

    public RoomType RoomType { get; set; } = null!;
}
