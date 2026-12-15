namespace Rezerv.Application.Interfaces;

public sealed record PaymentCheckoutRequest(
    Guid BookingId,
    decimal Amount,
    string Currency,
    string SuccessUrl,
    string CancelUrl);

public sealed record PaymentCheckoutResult(
    string PaymentIntentId,
    string CheckoutUrl);

public sealed record PaymentRefundResult(
    string RefundId,
    decimal RefundedAmount);

public interface IPaymentGateway
{
    Task<PaymentCheckoutResult> CreateCheckoutAsync(
        PaymentCheckoutRequest request,
        CancellationToken cancellationToken = default);

    Task<PaymentRefundResult> RefundAsync(
        string paymentIntentId,
        decimal amount,
        string currency,
        CancellationToken cancellationToken = default,
        string? idempotencyKey = null);

    bool VerifyWebhook(
        string payload,
        string? signature);
}
