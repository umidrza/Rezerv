namespace Rezerv.Domain.Entities;

public class Room
{
    public Guid Id { get; set; }

    public Guid RoomTypeId { get; set; }
    public RoomType RoomType { get; set; } = null!;

    public string RoomNumber { get; set; } = string.Empty;

    public int Floor { get; set; }

    public bool IsActive { get; set; } = true;

    public Guid? PrimaryImageId { get; set; }
    public RoomImage? PrimaryImage { get; set; }
    public ICollection<RoomImage> Images { get; set; } = new List<RoomImage>();
    public ICollection<Booking> Bookings { get; set; } = new List<Booking>();
}