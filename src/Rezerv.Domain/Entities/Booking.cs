using Rezerv.Domain.Enums;

namespace Rezerv.Domain.Entities;

public class Booking
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public Guid HotelId { get; set; }
    public Hotel Hotel { get; set; } = null!;

    public Guid RoomId { get; set; }
    public Room Room { get; set; } = null!;

    public DateTime CheckIn { get; set; }
    public DateTime CheckOut { get; set; }

    public int NumberOfGuests { get; set; }

    public decimal PricePerNight { get; set; }
    public decimal TotalPrice { get; set; }

    public BookingStatus Status { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Enums.PaymentStatus PaymentStatus { get; set; }
    public string? PaymentIntentId { get; set; }
    public string? PaymentProviderReference { get; set; }
    public string? RefundId { get; set; }
    public decimal RefundedAmount { get; set; }
    public Guid? LastRefundActorUserId { get; set; }
    public bool LastRefundWasAdmin { get; set; }
}
