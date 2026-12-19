using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Rezerv.Application.Interfaces;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/payments")]
public sealed class PaymentsController : ApiControllerBase
{
    internal const int MaxStripeWebhookBodyBytes = 1024 * 1024;

    private readonly IPaymentService _paymentService;

    public PaymentsController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    [Authorize(Policy = "PaymentCustomer")]
    [HttpPost("bookings/{bookingId:guid}/checkout")]
    public async Task<IActionResult> CreateCheckout(
        Guid bookingId,
        [FromBody] CheckoutRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var checkout = await _paymentService.CreateCheckoutAsync(
            bookingId,
            userId,
            request.SuccessUrl,
            request.CancelUrl,
            cancellationToken);

        return Ok(checkout);
    }

    [Authorize(Policy = "PaymentOwnerOrAdmin")]
    [HttpGet("bookings/{bookingId:guid}")]
    public async Task<IActionResult> GetBookingPayment(
        Guid bookingId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var payment = await _paymentService.GetBookingPaymentAsync(
            bookingId,
            userId,
            User.IsInRole("Admin"),
            cancellationToken);
        return payment is null ? NotFound() : Ok(payment);
    }

    [Authorize(Policy = "PaymentAdmin")]
    [HttpGet("admin/history")]
    public async Task<IActionResult> GetPaymentHistory(
        CancellationToken cancellationToken)
    {
        var history = await _paymentService.GetPaymentHistoryAsync(cancellationToken);
        return Ok(history);
    }

    [AllowAnonymous]
    [HttpPost("webhook")]
    [RequestSizeLimit(MaxStripeWebhookBodyBytes)]
    [EnableRateLimiting("StripeWebhook")]
    public async Task<IActionResult> Webhook(
        CancellationToken cancellationToken)
    {
        if (Request.ContentLength > MaxStripeWebhookBodyBytes)
            return StatusCode(StatusCodes.Status413PayloadTooLarge);

        using var payloadBuffer = new MemoryStream(
            (int)Math.Min(Request.ContentLength ?? 0, MaxStripeWebhookBodyBytes));
        var buffer = new byte[8192];
        var bytesRead = 0;
        while (true)
        {
            var remainingWithOverflowByte = MaxStripeWebhookBodyBytes + 1 - bytesRead;
            var requestedBytes = Math.Min(buffer.Length, remainingWithOverflowByte);
            var count = await Request.Body.ReadAsync(
                buffer.AsMemory(0, requestedBytes),
                cancellationToken);
            if (count == 0)
                break;

            bytesRead += count;
            if (bytesRead > MaxStripeWebhookBodyBytes)
                return StatusCode(StatusCodes.Status413PayloadTooLarge);

            await payloadBuffer.WriteAsync(
                buffer.AsMemory(0, count),
                cancellationToken);
        }

        string payload;
        try
        {
            payload = new UTF8Encoding(
                encoderShouldEmitUTF8Identifier: false,
                throwOnInvalidBytes: true)
                .GetString(payloadBuffer.GetBuffer(), 0, (int)payloadBuffer.Length);
        }
        catch (DecoderFallbackException)
        {
            return BadRequest();
        }

        try
        {
            await _paymentService.HandleWebhookAsync(
                payload,
                Request.Headers["Stripe-Signature"].FirstOrDefault(),
                cancellationToken);
        }
        catch (UnauthorizedAccessException)
        {
            return Unauthorized();
        }
        catch (System.Text.Json.JsonException)
        {
            return BadRequest();
        }

        return Ok();
    }

    [Authorize(Policy = "PaymentOwnerOrAdmin")]
    [HttpPost("bookings/{bookingId:guid}/refund")]
    public async Task<IActionResult> Refund(
        Guid bookingId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        await _paymentService.RefundAsync(
            bookingId,
            userId,
            User.IsInRole("Admin"),
            cancellationToken);
        return NoContent();
    }

    public sealed class CheckoutRequest
    {
        public string SuccessUrl { get; set; } = string.Empty;
        public string CancelUrl { get; set; } = string.Empty;
    }
}
