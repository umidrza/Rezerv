using Rezerv.Domain.Enums;

namespace Rezerv.Application.DTOs.Booking;

public sealed class PaymentDetailsDto
{
    public Guid BookingId { get; set; }
    public Guid CustomerId { get; set; }
    public PaymentStatus Status { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal RefundedAmount { get; set; }
    public string? PaymentIntentId { get; set; }
    public string? RefundId { get; set; }
    public Guid? LastRefundActorUserId { get; set; }
    public bool LastRefundWasAdmin { get; set; }
    public List<PaymentAttemptDetailsDto> Attempts { get; set; } = [];
}

public sealed class PaymentAttemptDetailsDto
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public PaymentAttemptStatus Status { get; set; }
    public string? CheckoutSessionId { get; set; }
    public string? PaymentIntentId { get; set; }
    public DateTime CreatedAt { get; set; }
}
