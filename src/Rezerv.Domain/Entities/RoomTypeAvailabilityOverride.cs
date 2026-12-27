namespace Rezerv.Domain.Entities;

public class RoomTypeAvailabilityOverride
{
    public Guid RoomTypeId { get; set; }

    public DateOnly Date { get; set; }

    public int InventoryLimit { get; set; }

    public bool IsBlocked { get; set; }

    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public RoomType RoomType { get; set; } = null!;
}
