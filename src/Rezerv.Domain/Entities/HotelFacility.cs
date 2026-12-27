namespace Rezerv.Domain.Entities;

public class HotelFacility
{
    public Guid Id { get; set; }

    public Guid HotelId { get; set; }

    public required string Name { get; set; }

    public Hotel Hotel { get; set; } = null!;
}
