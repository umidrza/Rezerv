namespace Rezerv.Domain.Entities;

public class RoomTypeImage
{
    public Guid Id { get; set; }

    public Guid RoomTypeId { get; set; }

    public required string ImageUrl { get; set; }

    public string AltText { get; set; } = string.Empty;

    public int DisplayOrder { get; set; }

    public bool IsPrimary { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public RoomType RoomType { get; set; } = null!;
}
