using Rezerv.Domain.Enums;

namespace Rezerv.Domain.Entities;

public class HotelRegistration
{
    public Guid Id { get; set; }
    public Guid ManagerId { get; set; }
    public Guid? HotelId { get; set; }
    public HotelRegistrationStatus Status { get; set; }
    public string DraftDataJson { get; set; } = "{}";
    public string? AdminNotes { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
