using Rezerv.Domain.Enums;

namespace Rezerv.Domain.Entities;

public sealed class PaymentAttempt
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public Booking Booking { get; set; } = null!;
    public string IdempotencyKey { get; set; } = string.Empty;
    public PaymentAttemptStatus Status { get; set; }
    public string? CheckoutSessionId { get; set; }
    public string? PaymentIntentId { get; set; }
    public string? CheckoutUrl { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int Version { get; set; }
}
