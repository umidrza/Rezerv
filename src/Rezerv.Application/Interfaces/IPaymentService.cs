using Rezerv.Application.DTOs.Booking;

namespace Rezerv.Application.Interfaces;

public interface IPaymentService
{
    Task<PaymentCheckoutDto> CreateCheckoutAsync(
        Guid bookingId,
        Guid userId,
        string successUrl,
        string cancelUrl,
        CancellationToken cancellationToken = default);

    Task HandleWebhookAsync(
        string payload,
        string? signature,
        CancellationToken cancellationToken = default);

    Task RefundAsync(
        Guid bookingId,
        Guid userId,
        CancellationToken cancellationToken = default);
}
