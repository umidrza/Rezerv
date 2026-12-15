using System.Text.Json;
using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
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
    private static readonly TimeSpan UnpaidBookingLifetime =
        TimeSpan.FromMinutes(30);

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

        await using var transaction = await dbContext.Database
            .BeginTransactionAsync(IsolationLevel.ReadCommitted, cancellationToken);

        try
        {
            var existingEvent = await dbContext.PaymentWebhookEvents
                .FirstOrDefaultAsync(
                    webhook =>
                        webhook.Provider == "Stripe" &&
                        webhook.EventId == eventId,
                    cancellationToken);
            if (existingEvent?.Processed == true)
            {
                await transaction.CommitAsync(cancellationToken);
                return;
            }

            if (existingEvent is null)
            {
                existingEvent = new PaymentWebhookEvent
                {
                    Id = Guid.NewGuid(),
                    Provider = "Stripe",
                    EventId = eventId,
                    EventType = eventType
                };
                dbContext.PaymentWebhookEvents.Add(existingEvent);
                await dbContext.SaveChangesAsync(cancellationToken);
            }

            if (eventType is "checkout.session.completed" or
                "checkout.session.async_payment_succeeded")
            {
                await ProcessSuccessfulCheckoutAsync(
                    root.GetProperty("data").GetProperty("object"),
                    cancellationToken);
            }

            existingEvent.Processed = true;
            await dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (
            IsDuplicateWebhookEvent(exception))
        {
            await transaction.RollbackAsync(cancellationToken);
        }
    }

    private async Task ProcessSuccessfulCheckoutAsync(
        JsonElement session,
        CancellationToken cancellationToken)
    {
        if (!session.TryGetProperty("payment_status", out var paymentStatus) ||
            paymentStatus.GetString() != "paid")
        {
            return;
        }

        var paymentIntent = session.TryGetProperty("payment_intent", out var intent)
            ? intent.GetString()
            : null;
        if (string.IsNullOrWhiteSpace(paymentIntent))
            throw new InvalidOperationException(
                "Paid checkout event does not contain a payment intent.");

        if (!session.TryGetProperty("metadata", out var metadata) ||
            !metadata.TryGetProperty("bookingId", out var bookingIdElement) ||
            !Guid.TryParse(bookingIdElement.GetString(), out var bookingId))
        {
            return;
        }

        var now = DateTime.UtcNow;
        var expirationCutoff = now - UnpaidBookingLifetime;
        var paidBookingCount = await dbContext.Bookings
            .Where(booking =>
                booking.Id == bookingId &&
                booking.Status == BookingStatus.Submitted &&
                booking.PaymentStatus != PaymentStatus.Paid &&
                booking.CreatedAt > expirationCutoff)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(booking => booking.PaymentStatus, PaymentStatus.Paid)
                    .SetProperty(booking => booking.PaymentIntentId, paymentIntent)
                    .SetProperty(booking => booking.PaymentProviderReference, paymentIntent),
                cancellationToken);

        if (paidBookingCount > 0)
            return;

        var booking = await dbContext.Bookings
            .AsNoTracking()
            .FirstOrDefaultAsync(candidate => candidate.Id == bookingId, cancellationToken);
        if (booking is null || booking.PaymentStatus == PaymentStatus.Paid)
            return;

        if (booking.Status == BookingStatus.Submitted &&
            booking.CreatedAt <= expirationCutoff)
        {
            await dbContext.Bookings
                .Where(candidate =>
                    candidate.Id == bookingId &&
                    candidate.Status == BookingStatus.Submitted &&
                    candidate.PaymentStatus != PaymentStatus.Paid &&
                    candidate.CreatedAt <= expirationCutoff)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(
                        candidate => candidate.Status,
                        BookingStatus.Cancelled),
                    cancellationToken);

            booking = await dbContext.Bookings
                .AsNoTracking()
                .FirstOrDefaultAsync(candidate => candidate.Id == bookingId, cancellationToken);
        }

        if (booking is null ||
            (booking.Status != BookingStatus.Cancelled &&
             booking.Status != BookingStatus.Rejected) ||
            booking.RefundedAmount >= booking.TotalPrice)
        {
            return;
        }

        var refund = await paymentGateway.RefundAsync(
            paymentIntent,
            booking.TotalPrice - booking.RefundedAmount,
            "usd",
            cancellationToken,
            $"late-booking-payment:{paymentIntent}");

        await dbContext.Bookings
            .Where(candidate =>
                candidate.Id == bookingId &&
                (candidate.Status == BookingStatus.Cancelled ||
                 candidate.Status == BookingStatus.Rejected))
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(candidate => candidate.PaymentStatus, PaymentStatus.Refunded)
                    .SetProperty(candidate => candidate.PaymentIntentId, paymentIntent)
                    .SetProperty(candidate => candidate.PaymentProviderReference, paymentIntent)
                    .SetProperty(candidate => candidate.RefundId, refund.RefundId)
                    .SetProperty(candidate => candidate.RefundedAmount, booking.TotalPrice),
                cancellationToken);
    }

    private static bool IsDuplicateWebhookEvent(DbUpdateException exception)
    {
        return exception.GetBaseException() is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: "IX_PaymentWebhookEvents_Provider_EventId"
        };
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
