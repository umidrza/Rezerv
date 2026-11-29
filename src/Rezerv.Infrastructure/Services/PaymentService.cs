using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Rezerv.Application.DTOs.Booking;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Rezerv.Domain.Entities;

namespace Rezerv.Infrastructure.Services;

public sealed class PaymentService(
    ApplicationDbContext dbContext,
    IPaymentGateway paymentGateway) : IPaymentService
{
    public async Task<PaymentCheckoutDto> CreateCheckoutAsync(
        Guid bookingId,
        Guid userId,
        string successUrl,
        string cancelUrl,
        CancellationToken cancellationToken = default)
    {
        var booking = await dbContext.Bookings
            .Include(candidate => candidate.Hotel)
            .FirstOrDefaultAsync(
                candidate =>
                    candidate.Id == bookingId &&
                    candidate.UserId == userId,
                cancellationToken)
            ?? throw new KeyNotFoundException("Booking not found.");

        if (booking.Status != BookingStatus.Submitted &&
            booking.Status != BookingStatus.Approved)
            throw new InvalidOperationException(
                "Payment checkout is not available for this booking.");

        if (booking.PaymentStatus == PaymentStatus.Paid)
            throw new InvalidOperationException("This booking is already paid.");

        var result = await paymentGateway.CreateCheckoutAsync(
            new PaymentCheckoutRequest(
                booking.Id,
                booking.TotalPrice,
                "usd",
                successUrl,
                cancelUrl),
            cancellationToken);

        booking.PaymentStatus = PaymentStatus.Processing;
        booking.PaymentIntentId = result.PaymentIntentId;
        booking.PaymentProviderReference = result.PaymentIntentId;
        await dbContext.SaveChangesAsync(cancellationToken);

        return new PaymentCheckoutDto
        {
            CheckoutUrl = result.CheckoutUrl,
            PaymentIntentId = result.PaymentIntentId
        };
    }

    public async Task HandleWebhookAsync(
        string payload,
        string? signature,
        CancellationToken cancellationToken = default)
    {
        if (!paymentGateway.VerifyWebhook(payload, signature))
            throw new UnauthorizedAccessException("Invalid payment webhook signature.");

        using var json = JsonDocument.Parse(payload);
        var root = json.RootElement;
        var eventId = root.GetProperty("id").GetString()
            ?? throw new InvalidOperationException("Webhook event ID is missing.");
        var eventType = root.GetProperty("type").GetString()
            ?? throw new InvalidOperationException("Webhook event type is missing.");

        var existingEvent = await dbContext.PaymentWebhookEvents
            .FirstOrDefaultAsync(
                webhook =>
                    webhook.Provider == "Stripe" &&
                    webhook.EventId == eventId,
                cancellationToken);
        if (existingEvent?.Processed == true)
            return;

        if (existingEvent is null)
        {
            existingEvent = new Domain.Entities.PaymentWebhookEvent
            {
                Id = Guid.NewGuid(),
                Provider = "Stripe",
                EventId = eventId,
                EventType = eventType
            };
            dbContext.PaymentWebhookEvents.Add(existingEvent);
        }

        if (eventType == "checkout.session.completed")
        {
            var session = root.GetProperty("data").GetProperty("object");
            var paymentIntent = session.TryGetProperty("payment_intent", out var intent)
                ? intent.GetString()
                : null;
            var metadata = session.GetProperty("metadata");
            var bookingIdValue = metadata.TryGetProperty("bookingId", out var bookingIdElement)
                ? bookingIdElement.GetString()
                : null;

            if (!string.IsNullOrWhiteSpace(bookingIdValue) &&
                Guid.TryParse(bookingIdValue, out var bookingId))
            {
                var booking = await dbContext.Bookings
                    .FirstOrDefaultAsync(
                        candidate => candidate.Id == bookingId,
                        cancellationToken);

                if (booking is not null)
                {
                    booking.PaymentStatus = PaymentStatus.Paid;
                    booking.PaymentIntentId = paymentIntent ?? booking.PaymentIntentId;
                    booking.Status = BookingStatus.Approved;
                }
            }
        }

        existingEvent.Processed = true;
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task RefundAsync(
        Guid bookingId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var booking = await dbContext.Bookings
            .FirstOrDefaultAsync(
                candidate =>
                    candidate.Id == bookingId &&
                    candidate.UserId == userId,
                cancellationToken)
            ?? throw new KeyNotFoundException("Booking not found.");

        if (booking.PaymentStatus != PaymentStatus.Paid ||
            string.IsNullOrWhiteSpace(booking.PaymentIntentId))
            throw new InvalidOperationException(
                "This booking has no refundable payment.");

        if (booking.CheckIn <= DateTime.UtcNow)
            throw new InvalidOperationException(
                "Bookings cannot be cancelled or refunded after check-in.");

        var refund = await paymentGateway.RefundAsync(
            booking.PaymentIntentId,
            booking.TotalPrice - booking.RefundedAmount,
            "usd",
            cancellationToken);

        booking.RefundId = refund.RefundId;
        booking.RefundedAmount = refund.RefundedAmount;
        booking.PaymentStatus =
            booking.RefundedAmount >= booking.TotalPrice
                ? PaymentStatus.Refunded
                : PaymentStatus.PartiallyRefunded;
        booking.Status = BookingStatus.Cancelled;
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
