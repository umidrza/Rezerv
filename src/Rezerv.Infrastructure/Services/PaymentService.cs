using System.Data;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;
using Rezerv.Application.DTOs.Booking;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Enums;
using Rezerv.Domain.Entities;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Settings;

namespace Rezerv.Infrastructure.Services;

public sealed class PaymentService(
    ApplicationDbContext dbContext,
    IPaymentGateway paymentGateway,
    IOptions<PaymentSettings> paymentOptions) : IPaymentService
{
    private static readonly TimeSpan UnpaidBookingLifetime =
        TimeSpan.FromMinutes(30);
    private readonly PaymentSettings _paymentSettings = paymentOptions.Value;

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
                _paymentSettings.Currency,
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
        var sessionId = session.TryGetProperty("id", out var sessionIdElement)
            ? sessionIdElement.GetString()
            : null;
        if (string.IsNullOrWhiteSpace(paymentIntent) ||
            string.IsNullOrWhiteSpace(sessionId))
            throw new InvalidOperationException(
                "Paid checkout event is missing its session or payment intent ID.");

        if (!session.TryGetProperty("metadata", out var metadata) ||
            !metadata.TryGetProperty("bookingId", out var bookingIdElement) ||
            !Guid.TryParse(bookingIdElement.GetString(), out var bookingId))
        {
            throw new InvalidOperationException(
                "Paid checkout event does not contain a valid booking ID.");
        }

        var booking = await dbContext.Bookings
            .AsNoTracking()
            .FirstOrDefaultAsync(candidate => candidate.Id == bookingId, cancellationToken)
            ?? throw new InvalidOperationException(
                "Paid checkout event refers to an unknown booking.");

        if (!MatchesCheckoutSession(booking, sessionId, paymentIntent))
            throw new InvalidOperationException(
                "Paid checkout event does not match the booking payment reference.");

        if (!session.TryGetProperty("amount_total", out var amountElement) ||
            !amountElement.TryGetInt64(out var amountTotal) ||
            !session.TryGetProperty("currency", out var currencyElement) ||
            string.IsNullOrWhiteSpace(currencyElement.GetString()))
        {
            throw new InvalidOperationException(
                "Paid checkout event is missing its amount or currency.");
        }

        var expectedAmount = (long)Math.Round(
            booking.TotalPrice * 100m,
            0,
            MidpointRounding.AwayFromZero);
        if (amountTotal != expectedAmount ||
            !string.Equals(
                currencyElement.GetString(),
                _paymentSettings.Currency,
                StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "Paid checkout amount or currency does not match the booking.");
        }

        if ((booking.Status == BookingStatus.Submitted ||
             booking.Status == BookingStatus.Approved) &&
            booking.PaymentStatus == PaymentStatus.Paid)
        {
            return;
        }

        if (booking.RefundedAmount >= booking.TotalPrice)
        {
            return;
        }

        var now = DateTime.UtcNow;
        var expirationCutoff = now - UnpaidBookingLifetime;
        var paidBookingCount = await dbContext.Bookings
            .Where(booking =>
                booking.Id == bookingId &&
                booking.Status == BookingStatus.Submitted &&
                booking.PaymentStatus == PaymentStatus.Processing &&
                booking.CreatedAt > expirationCutoff &&
                (booking.PaymentIntentId == sessionId ||
                 booking.PaymentIntentId == paymentIntent ||
                 booking.PaymentProviderReference == sessionId ||
                 booking.PaymentProviderReference == paymentIntent))
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(booking => booking.PaymentStatus, PaymentStatus.Paid)
                    .SetProperty(booking => booking.PaymentIntentId, paymentIntent)
                    .SetProperty(booking => booking.PaymentProviderReference, paymentIntent),
                cancellationToken);

        if (paidBookingCount > 0)
            return;

        booking = await dbContext.Bookings
            .AsNoTracking()
            .FirstOrDefaultAsync(candidate => candidate.Id == bookingId, cancellationToken);
        if (booking is null ||
            (booking.PaymentStatus == PaymentStatus.Paid &&
             (booking.Status == BookingStatus.Submitted ||
              booking.Status == BookingStatus.Approved)) ||
            booking.RefundedAmount >= booking.TotalPrice)
            return;

        if (booking.Status == BookingStatus.Submitted &&
            booking.CreatedAt <= expirationCutoff)
        {
            await dbContext.Bookings
                .Where(candidate =>
                    candidate.Id == bookingId &&
                    candidate.Status == BookingStatus.Submitted &&
                    candidate.PaymentStatus == PaymentStatus.Processing &&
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
             booking.Status != BookingStatus.Rejected &&
             booking.Status != BookingStatus.Completed) ||
            booking.RefundedAmount >= booking.TotalPrice)
        {
            return;
        }

        var refund = await paymentGateway.RefundAsync(
            paymentIntent,
            booking.TotalPrice - booking.RefundedAmount,
            _paymentSettings.Currency,
            cancellationToken,
            $"late-booking-payment:{paymentIntent}");

        await dbContext.Bookings
            .Where(candidate =>
                candidate.Id == bookingId &&
                (candidate.Status == BookingStatus.Cancelled ||
                 candidate.Status == BookingStatus.Rejected ||
                 candidate.Status == BookingStatus.Completed))
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(candidate => candidate.PaymentStatus, PaymentStatus.Refunded)
                    .SetProperty(candidate => candidate.PaymentIntentId, paymentIntent)
                    .SetProperty(candidate => candidate.PaymentProviderReference, paymentIntent)
                    .SetProperty(candidate => candidate.RefundId, refund.RefundId)
                    .SetProperty(candidate => candidate.RefundedAmount, booking.TotalPrice),
                cancellationToken);
    }

    private static bool MatchesCheckoutSession(
        Booking booking,
        string sessionId,
        string paymentIntent)
    {
        return Matches(booking.PaymentIntentId, sessionId, paymentIntent) ||
               Matches(booking.PaymentProviderReference, sessionId, paymentIntent);
    }

    private static bool Matches(
        string? storedReference,
        string sessionId,
        string paymentIntent)
    {
        return string.Equals(storedReference, sessionId, StringComparison.Ordinal) ||
               string.Equals(storedReference, paymentIntent, StringComparison.Ordinal);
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
            _paymentSettings.Currency,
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
