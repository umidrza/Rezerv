using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rezerv.Application.Interfaces;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/payments")]
public sealed class PaymentsController : ApiControllerBase
{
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
    public async Task<IActionResult> Webhook(
        CancellationToken cancellationToken)
    {
        Request.EnableBuffering();
        using var reader = new StreamReader(
            Request.Body,
            Encoding.UTF8,
            detectEncodingFromByteOrderMarks: false,
            leaveOpen: true);
        var payload = await reader.ReadToEndAsync(cancellationToken);
        Request.Body.Position = 0;

        await _paymentService.HandleWebhookAsync(
            payload,
            Request.Headers["Stripe-Signature"].FirstOrDefault(),
            cancellationToken);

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
