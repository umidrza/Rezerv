namespace Rezerv.Application.Interfaces;

public sealed record PaymentCheckoutRequest(
    Guid AttemptId,
    Guid BookingId,
    decimal Amount,
    string Currency,
    string SuccessUrl,
    string CancelUrl,
    string IdempotencyKey);

public sealed record PaymentCheckoutResult(
    string CheckoutSessionId,
    string? PaymentIntentId,
    string CheckoutUrl);

public sealed record PaymentRefundResult(
    string RefundId,
    decimal RefundedAmount);

public sealed record PaidCheckoutVerificationRequest(
    string CheckoutSessionId,
    string PaymentIntentId,
    long AmountTotal,
    string Currency);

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

    Task<bool> VerifyCheckoutIsPaidAsync(
        PaidCheckoutVerificationRequest request,
        CancellationToken cancellationToken = default);

    bool VerifyWebhook(
        string payload,
        string? signature);
}
