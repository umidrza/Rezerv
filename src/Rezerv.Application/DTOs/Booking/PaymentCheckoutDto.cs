namespace Rezerv.Application.DTOs.Booking;

public sealed class PaymentCheckoutDto
{
    public string CheckoutUrl { get; set; } = string.Empty;
    public string PaymentIntentId { get; set; } = string.Empty;
}
