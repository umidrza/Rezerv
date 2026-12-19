using System.Data;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Hosting;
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
    IOptions<PaymentSettings> paymentOptions,
    IOptions<EmailSettings>? emailOptions = null,
    ILogger<PaymentService>? logger = null,
    IHostEnvironment? hostEnvironment = null) : IPaymentService
{
    private static readonly TimeSpan UnpaidBookingLifetime =
        TimeSpan.FromMinutes(30);
    private readonly PaymentSettings _paymentSettings = paymentOptions.Value;
    private readonly EmailSettings _emailSettings =
        emailOptions?.Value ?? new EmailSettings();
    private readonly ILogger<PaymentService>? _logger = logger;
    private readonly IHostEnvironment? _hostEnvironment = hostEnvironment;

    public async Task<PaymentDetailsDto?> GetBookingPaymentAsync(
        Guid bookingId,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var booking = await dbContext.Bookings.AsNoTracking()
            .FirstOrDefaultAsync(candidate => candidate.Id == bookingId &&
                (isAdmin || candidate.UserId == userId), cancellationToken);
        if (booking is null)
            return null;

        var attempts = await dbContext.PaymentAttempts.AsNoTracking()
            .Where(attempt => attempt.BookingId == bookingId)
            .OrderByDescending(attempt => attempt.CreatedAt)
            .Select(attempt => new PaymentAttemptDetailsDto
            {
                Id = attempt.Id,
                BookingId = attempt.BookingId,
                Status = attempt.Status,
                CheckoutSessionId = attempt.CheckoutSessionId,
                PaymentIntentId = attempt.PaymentIntentId,
                CreatedAt = attempt.CreatedAt
            })
            .ToListAsync(cancellationToken);

        return ToPaymentDetails(booking, attempts);
    }

    public async Task<IReadOnlyList<PaymentDetailsDto>> GetPaymentHistoryAsync(
        CancellationToken cancellationToken = default)
    {
        var bookings = await dbContext.Bookings.AsNoTracking()
            .Where(booking => booking.PaymentStatus != PaymentStatus.Pending ||
                dbContext.PaymentAttempts.Any(attempt => attempt.BookingId == booking.Id))
            .OrderByDescending(booking => booking.CreatedAt)
            .ToListAsync(cancellationToken);
        var bookingIds = bookings.Select(booking => booking.Id).ToArray();
        var attempts = await dbContext.PaymentAttempts.AsNoTracking()
            .Where(attempt => bookingIds.Contains(attempt.BookingId))
            .OrderByDescending(attempt => attempt.CreatedAt)
            .Select(attempt => new PaymentAttemptDetailsDto
            {
                Id = attempt.Id,
                BookingId = attempt.BookingId,
                Status = attempt.Status,
                CheckoutSessionId = attempt.CheckoutSessionId,
                PaymentIntentId = attempt.PaymentIntentId,
                CreatedAt = attempt.CreatedAt
            })
            .ToListAsync(cancellationToken);
        var attemptsByBooking = attempts.GroupBy(attempt => attempt.BookingId)
            .ToDictionary(group => group.Key, group => group.ToList());

        return bookings.Select(booking => ToPaymentDetails(
            booking,
            attemptsByBooking.GetValueOrDefault(booking.Id) ?? [])).ToArray();
    }

    private static PaymentDetailsDto ToPaymentDetails(
        Booking booking,
        List<PaymentAttemptDetailsDto> attempts) => new()
    {
        BookingId = booking.Id,
        CustomerId = booking.UserId,
        Status = booking.PaymentStatus,
        TotalAmount = booking.TotalPrice,
        RefundedAmount = booking.RefundedAmount,
        PaymentIntentId = booking.PaymentIntentId,
        RefundId = booking.RefundId,
        LastRefundActorUserId = booking.LastRefundActorUserId,
        LastRefundWasAdmin = booking.LastRefundWasAdmin,
        Attempts = attempts
    };

    public async Task<PaymentCheckoutDto> CreateCheckoutAsync(
        Guid bookingId,
        Guid userId,
        string successUrl,
        string cancelUrl,
        CancellationToken cancellationToken = default)
    {
        var booking = await dbContext.Bookings
            .FirstOrDefaultAsync(candidate =>
                candidate.Id == bookingId && candidate.UserId == userId,
                cancellationToken)
            ?? throw new KeyNotFoundException("Booking not found.");

        EnsureCheckoutAllowed(booking);
        var approvedSuccessUrl = BuildReturnUrl(
            $"/my-bookings?payment=success&bookingId={booking.Id:D}");
        var approvedCancelUrl = BuildReturnUrl(
            $"/hotels/{booking.HotelId:D}?payment=cancelled&bookingId={booking.Id:D}");
        EnsureReturnUrlAllowed(successUrl, approvedSuccessUrl);
        EnsureReturnUrlAllowed(cancelUrl, approvedCancelUrl);

        var attempt = await dbContext.PaymentAttempts
            .AsNoTracking()
            .Where(candidate => candidate.BookingId == bookingId &&
                (candidate.Status == PaymentAttemptStatus.Pending ||
                 candidate.Status == PaymentAttemptStatus.Ready))
            .OrderByDescending(candidate => candidate.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);

        if (attempt is null)
        {
            attempt = new PaymentAttempt
            {
                Id = Guid.NewGuid(),
                BookingId = bookingId,
                IdempotencyKey = $"rezerv-checkout-{Guid.NewGuid():N}",
                Status = PaymentAttemptStatus.Pending,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            dbContext.PaymentAttempts.Add(attempt);
            try
            {
                await dbContext.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                dbContext.Entry(attempt).State = EntityState.Detached;
                var activeAttempt = await dbContext.PaymentAttempts
                    .SingleOrDefaultAsync(candidate =>
                        candidate.BookingId == bookingId &&
                        (candidate.Status == PaymentAttemptStatus.Pending ||
                         candidate.Status == PaymentAttemptStatus.Ready),
                        cancellationToken);
                if (activeAttempt is null)
                    throw;
                attempt = activeAttempt;
            }
        }

        if (attempt.Status == PaymentAttemptStatus.Ready &&
            !string.IsNullOrWhiteSpace(attempt.CheckoutUrl))
            return ToCheckoutDto(attempt);

        EnsureCheckoutAllowed(booking);
        var result = await paymentGateway.CreateCheckoutAsync(
            new PaymentCheckoutRequest(
                attempt.Id,
                booking.Id,
                booking.TotalPrice,
                _paymentSettings.Currency,
                approvedSuccessUrl,
                approvedCancelUrl,
                attempt.IdempotencyKey),
            cancellationToken);

        await using var transaction = await dbContext.Database
            .BeginTransactionAsync(IsolationLevel.ReadCommitted, cancellationToken);
        var now = DateTime.UtcNow;
        var bookingUpdated = await dbContext.Bookings
            .Where(candidate => candidate.Id == booking.Id &&
                (candidate.Status == BookingStatus.Submitted ||
                 candidate.Status == BookingStatus.Approved) &&
                candidate.PaymentStatus != PaymentStatus.Paid &&
                candidate.PaymentStatus != PaymentStatus.Refunded &&
                candidate.PaymentStatus != PaymentStatus.PartiallyRefunded &&
                (candidate.Status == BookingStatus.Approved ||
                 candidate.CreatedAt > now - UnpaidBookingLifetime))
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(candidate => candidate.PaymentStatus, PaymentStatus.Processing)
                .SetProperty(candidate => candidate.PaymentIntentId,
                    result.PaymentIntentId ?? result.CheckoutSessionId)
                .SetProperty(candidate => candidate.PaymentProviderReference,
                    result.CheckoutSessionId), cancellationToken);

        var targetStatus = bookingUpdated > 0
            ? PaymentAttemptStatus.Ready
            : PaymentAttemptStatus.Expired;
        var attemptUpdated = await dbContext.PaymentAttempts
            .Where(candidate => candidate.Id == attempt.Id &&
                (candidate.Status == PaymentAttemptStatus.Pending ||
                 candidate.Status == PaymentAttemptStatus.Expired))
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(candidate => candidate.Status, targetStatus)
                .SetProperty(candidate => candidate.CheckoutSessionId, result.CheckoutSessionId)
                .SetProperty(candidate => candidate.PaymentIntentId, result.PaymentIntentId)
                .SetProperty(candidate => candidate.CheckoutUrl, result.CheckoutUrl)
                .SetProperty(candidate => candidate.UpdatedAt, now)
                .SetProperty(candidate => candidate.Version, candidate => candidate.Version + 1),
                cancellationToken);

        if (attemptUpdated == 0)
        {
            var latestAttempt = await dbContext.PaymentAttempts.AsNoTracking()
                .FirstOrDefaultAsync(candidate => candidate.Id == attempt.Id, cancellationToken);
            if (latestAttempt?.Status == PaymentAttemptStatus.Ready)
            {
                await transaction.CommitAsync(cancellationToken);
                return ToCheckoutDto(latestAttempt);
            }
        }

        if (bookingUpdated == 0)
        {
            await dbContext.Bookings
                .Where(candidate => candidate.Id == booking.Id)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(candidate => candidate.PaymentIntentId,
                        result.PaymentIntentId ?? result.CheckoutSessionId)
                    .SetProperty(candidate => candidate.PaymentProviderReference,
                        result.CheckoutSessionId), cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        if (bookingUpdated == 0)
            throw new InvalidOperationException(
                "This booking expired or became unavailable while checkout was being created.");

        return new PaymentCheckoutDto
        {
            CheckoutUrl = result.CheckoutUrl,
            PaymentIntentId = result.PaymentIntentId ?? result.CheckoutSessionId
        };
    }

    private string BuildReturnUrl(string pathAndQuery)
    {
        if (!Uri.TryCreate(_emailSettings.FrontendBaseUrl, UriKind.Absolute, out var frontend) ||
            frontend.Scheme is not ("http" or "https") ||
            (_hostEnvironment?.IsProduction() == true &&
             !string.Equals(frontend.Scheme, Uri.UriSchemeHttps,
                 StringComparison.OrdinalIgnoreCase)) ||
            !string.IsNullOrEmpty(frontend.UserInfo) ||
            frontend.AbsolutePath != "/" ||
            !string.IsNullOrEmpty(frontend.Query) ||
            !string.IsNullOrEmpty(frontend.Fragment))
        {
            throw new ArgumentException(
                "Payments:FrontendBaseUrl must be a valid frontend origin.");
        }

        return frontend.GetLeftPart(UriPartial.Authority) + pathAndQuery;
    }

    private static void EnsureReturnUrlAllowed(string suppliedUrl, string approvedUrl)
    {
        if (!Uri.TryCreate(suppliedUrl, UriKind.Absolute, out var supplied) ||
            !Uri.TryCreate(approvedUrl, UriKind.Absolute, out var approved) ||
            supplied.Scheme is not ("http" or "https") ||
            !string.IsNullOrEmpty(supplied.UserInfo) ||
            !string.IsNullOrEmpty(supplied.Fragment) ||
            !string.Equals(supplied.Scheme, approved.Scheme,
                StringComparison.OrdinalIgnoreCase) ||
            !string.Equals(supplied.IdnHost, approved.IdnHost,
                StringComparison.OrdinalIgnoreCase) ||
            supplied.Port != approved.Port ||
            !string.Equals(supplied.AbsolutePath, approved.AbsolutePath,
                StringComparison.Ordinal) ||
            !string.Equals(supplied.Query, approved.Query,
                StringComparison.Ordinal))
        {
            throw new ArgumentException(
                "Payment return URL does not match the approved booking destination.");
        }
    }

    private static PaymentCheckoutDto ToCheckoutDto(PaymentAttempt attempt) => new()
    {
        CheckoutUrl = attempt.CheckoutUrl!,
        PaymentIntentId = attempt.PaymentIntentId ?? attempt.CheckoutSessionId ?? string.Empty
    };

    private static void EnsureCheckoutAllowed(Booking booking)
    {
        if (booking.Status != BookingStatus.Submitted &&
            booking.Status != BookingStatus.Approved)
            throw new InvalidOperationException(
                "Payment checkout is not available for this booking.");
        if (booking.PaymentStatus == PaymentStatus.Paid ||
            booking.PaymentStatus == PaymentStatus.Refunded ||
            booking.PaymentStatus == PaymentStatus.PartiallyRefunded)
            throw new InvalidOperationException("This booking is already paid.");
        if (booking.Status == BookingStatus.Submitted &&
            booking.CreatedAt <= DateTime.UtcNow - UnpaidBookingLifetime)
            throw new InvalidOperationException("This unpaid booking has expired.");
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
                    eventId,
                    cancellationToken);
            }
            else if (eventType is "checkout.session.expired" or
                "checkout.session.async_payment_failed")
            {
                await ProcessFailedCheckoutAsync(
                    root.GetProperty("data").GetProperty("object"),
                    eventId,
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

    private async Task ProcessFailedCheckoutAsync(
        JsonElement session,
        string eventId,
        CancellationToken cancellationToken)
    {
        if (!session.TryGetProperty("metadata", out var metadata) ||
            !metadata.TryGetProperty("bookingId", out var bookingIdElement) ||
            !Guid.TryParse(bookingIdElement.GetString(), out var bookingId) ||
            !session.TryGetProperty("id", out var sessionIdElement) ||
            string.IsNullOrWhiteSpace(sessionIdElement.GetString()))
            throw new InvalidOperationException(
                "Failed checkout event does not contain a valid booking or session ID.");

        var sessionId = sessionIdElement.GetString()!;
        var paymentIntent = session.TryGetProperty("payment_intent", out var intentElement) &&
                            intentElement.ValueKind == JsonValueKind.String
            ? intentElement.GetString()
            : null;
        Guid? attemptId = null;
        if (metadata.TryGetProperty("paymentAttemptId", out var attemptElement))
        {
            if (!Guid.TryParse(attemptElement.GetString(), out var parsedAttemptId))
            {
                LogIgnoredStaleEvent(eventId, bookingId);
                return;
            }
            attemptId = parsedAttemptId;
        }

        var attemptQuery = dbContext.PaymentAttempts.Where(attempt =>
            attempt.BookingId == bookingId &&
            attempt.CheckoutSessionId == sessionId &&
            (paymentIntent == null || attempt.PaymentIntentId == null ||
             attempt.PaymentIntentId == paymentIntent));
        if (attemptId.HasValue)
            attemptQuery = attemptQuery.Where(attempt => attempt.Id == attemptId.Value);

        var paymentAttempt = await attemptQuery.SingleOrDefaultAsync(cancellationToken);
        if (paymentAttempt is null || paymentAttempt.Status != PaymentAttemptStatus.Ready)
        {
            LogIgnoredStaleEvent(eventId, bookingId);
            return;
        }

        var bookingUpdated = await dbContext.Bookings
            .Where(booking =>
                booking.Id == bookingId &&
                booking.PaymentStatus == PaymentStatus.Processing &&
                (booking.Status == BookingStatus.Submitted ||
                 booking.Status == BookingStatus.Approved) &&
                (booking.PaymentIntentId == sessionId ||
                 booking.PaymentProviderReference == sessionId))
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(booking => booking.PaymentStatus, PaymentStatus.Failed),
                cancellationToken);

        if (bookingUpdated == 0)
        {
            LogIgnoredStaleEvent(eventId, bookingId);
            return;
        }

        var attemptUpdated = await dbContext.PaymentAttempts
            .Where(attempt => attempt.Id == paymentAttempt.Id &&
                attempt.BookingId == bookingId &&
                attempt.CheckoutSessionId == sessionId &&
                (paymentIntent == null || attempt.PaymentIntentId == null ||
                 attempt.PaymentIntentId == paymentIntent) &&
                attempt.Status == PaymentAttemptStatus.Ready)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(attempt => attempt.PaymentIntentId,
                    attempt => paymentIntent ?? attempt.PaymentIntentId)
                .SetProperty(attempt => attempt.Status, PaymentAttemptStatus.Expired)
                .SetProperty(attempt => attempt.UpdatedAt, DateTime.UtcNow)
                .SetProperty(attempt => attempt.Version, attempt => attempt.Version + 1),
                cancellationToken);

        if (attemptUpdated == 0)
            throw new DbUpdateConcurrencyException(
                "The payment attempt changed while its webhook was being processed.");
    }

    private void LogIgnoredStaleEvent(string eventId, Guid bookingId)
    {
        _logger?.LogInformation(
            "Ignored stale Stripe checkout event {EventId} for booking {BookingId}.",
            eventId,
            bookingId);
    }

    private async Task ProcessSuccessfulCheckoutAsync(
        JsonElement session,
        string eventId,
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

        Guid? attemptId = null;
        if (metadata.TryGetProperty("paymentAttemptId", out var attemptElement))
        {
            if (!Guid.TryParse(attemptElement.GetString(), out var parsedAttemptId))
                throw new InvalidOperationException(
                    "Paid checkout event contains an invalid payment attempt ID.");
            attemptId = parsedAttemptId;
        }
        var paymentAttempt = attemptId.HasValue
            ? await dbContext.PaymentAttempts.AsNoTracking().FirstOrDefaultAsync(
                candidate => candidate.Id == attemptId.Value &&
                             candidate.BookingId == bookingId,
                cancellationToken)
            : await dbContext.PaymentAttempts.AsNoTracking().SingleOrDefaultAsync(
                candidate => candidate.BookingId == bookingId &&
                             candidate.CheckoutSessionId == sessionId,
                cancellationToken);
        if (attemptId.HasValue && paymentAttempt is null)
            throw new InvalidOperationException(
                "Paid checkout event refers to an unknown payment attempt.");
        var matchesAttempt = paymentAttempt is not null &&
            paymentAttempt.CheckoutSessionId == sessionId &&
            (paymentAttempt.PaymentIntentId is null ||
             paymentAttempt.PaymentIntentId == paymentIntent);
        if (paymentAttempt is not null ? !matchesAttempt :
            !MatchesCheckoutSession(booking, sessionId, paymentIntent))
            throw new InvalidOperationException(
                "Paid checkout event does not match the booking payment reference.");
        if (paymentAttempt is not null &&
            paymentAttempt.Status is not PaymentAttemptStatus.Ready and
                not PaymentAttemptStatus.Expired and
                not PaymentAttemptStatus.Succeeded)
        {
            LogIgnoredStaleEvent(eventId, bookingId);
            return;
        }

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
            if (paymentAttempt is not null &&
                paymentAttempt.Status != PaymentAttemptStatus.Succeeded)
            {
                await dbContext.PaymentAttempts
                    .Where(candidate => candidate.Id == paymentAttempt.Id &&
                        candidate.BookingId == bookingId &&
                        candidate.CheckoutSessionId == sessionId &&
                        (candidate.Status == PaymentAttemptStatus.Ready ||
                         candidate.Status == PaymentAttemptStatus.Expired))
                    .ExecuteUpdateAsync(setters => setters
                        .SetProperty(candidate => candidate.Status, PaymentAttemptStatus.Succeeded)
                        .SetProperty(candidate => candidate.PaymentIntentId, paymentIntent)
                        .SetProperty(candidate => candidate.UpdatedAt, DateTime.UtcNow)
                        .SetProperty(candidate => candidate.Version, candidate => candidate.Version + 1),
                        cancellationToken);
            }
            return;
        }

        if (booking.RefundedAmount >= booking.TotalPrice)
        {
            return;
        }

        var now = DateTime.UtcNow;
        var expirationCutoff = now - UnpaidBookingLifetime;
        var canFulfillBooking = booking.Status is BookingStatus.Submitted or BookingStatus.Approved;
        var paidBookingCount = canFulfillBooking
            ? await dbContext.Bookings
            .Where(booking =>
                booking.Id == bookingId &&
                (booking.Status == BookingStatus.Submitted ||
                 booking.Status == BookingStatus.Approved) &&
                (booking.PaymentStatus == PaymentStatus.Processing ||
                 booking.PaymentStatus == PaymentStatus.Failed) &&
                (booking.Status == BookingStatus.Approved ||
                 booking.CreatedAt > expirationCutoff) &&
                (booking.PaymentIntentId == sessionId ||
                 booking.PaymentIntentId == paymentIntent ||
                 booking.PaymentProviderReference == sessionId ||
                 booking.PaymentProviderReference == paymentIntent))
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(booking => booking.PaymentStatus, PaymentStatus.Paid)
                    .SetProperty(booking => booking.PaymentIntentId, paymentIntent)
                    .SetProperty(booking => booking.PaymentProviderReference, paymentIntent),
                cancellationToken)
            : 0;

        if (paidBookingCount > 0 && paymentAttempt is not null)
        {
            var attemptUpdated = await dbContext.PaymentAttempts
                .Where(candidate => candidate.Id == paymentAttempt.Id &&
                    candidate.BookingId == bookingId &&
                    candidate.CheckoutSessionId == sessionId &&
                    (candidate.Status == PaymentAttemptStatus.Ready ||
                     candidate.Status == PaymentAttemptStatus.Expired ||
                     candidate.Status == PaymentAttemptStatus.Succeeded))
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(candidate => candidate.Status, PaymentAttemptStatus.Succeeded)
                    .SetProperty(candidate => candidate.PaymentIntentId, paymentIntent)
                    .SetProperty(candidate => candidate.UpdatedAt, now)
                    .SetProperty(candidate => candidate.Version, candidate => candidate.Version + 1),
                    cancellationToken);
            if (attemptUpdated == 0)
                throw new DbUpdateConcurrencyException(
                    "The payment attempt changed while its success webhook was being processed.");
        }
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

        if (!await paymentGateway.VerifyCheckoutIsPaidAsync(
                new PaidCheckoutVerificationRequest(
                    sessionId,
                    paymentIntent,
                    amountTotal,
                    currencyElement.GetString()!),
                cancellationToken))
        {
            throw new InvalidOperationException(
                "Stripe checkout state does not confirm the payment for reconciliation.");
        }

        var refund = await paymentGateway.RefundAsync(
            paymentIntent,
            booking.TotalPrice - booking.RefundedAmount,
            _paymentSettings.Currency,
            cancellationToken,
            $"late-booking-payment:{paymentIntent}");

        if (paymentAttempt is not null)
        {
            await dbContext.PaymentAttempts
                .Where(candidate => candidate.Id == paymentAttempt.Id)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(candidate => candidate.Status, PaymentAttemptStatus.Expired)
                    .SetProperty(candidate => candidate.PaymentIntentId, paymentIntent)
                    .SetProperty(candidate => candidate.UpdatedAt, DateTime.UtcNow)
                    .SetProperty(candidate => candidate.Version, candidate => candidate.Version + 1),
                    cancellationToken);
        }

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

    public Task RefundAsync(
        Guid bookingId,
        Guid userId,
        CancellationToken cancellationToken = default) =>
        RefundAsync(bookingId, userId, false, cancellationToken);

    public async Task RefundAsync(
        Guid bookingId,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var booking = await dbContext.Bookings
            .FirstOrDefaultAsync(
                candidate =>
                    candidate.Id == bookingId &&
                    (isAdmin || candidate.UserId == userId),
                cancellationToken)
            ?? throw new KeyNotFoundException("Booking not found.");

        if ((booking.PaymentStatus != PaymentStatus.Paid &&
             booking.PaymentStatus != PaymentStatus.PartiallyRefunded) ||
            string.IsNullOrWhiteSpace(booking.PaymentIntentId))
            throw new InvalidOperationException(
                "This booking has no refundable payment.");

        if (booking.PaymentStatus == PaymentStatus.Refunded ||
            booking.RefundedAmount >= booking.TotalPrice)
            throw new InvalidOperationException(
                "This booking payment has already been refunded.");

        if (booking.CheckIn <= DateTime.UtcNow)
            throw new InvalidOperationException(
                "Bookings cannot be cancelled or refunded after check-in.");

        var refund = await paymentGateway.RefundAsync(
            booking.PaymentIntentId,
            booking.TotalPrice - booking.RefundedAmount,
            _paymentSettings.Currency,
            cancellationToken,
            $"rezerv-refund-{booking.Id:N}-{booking.TotalPrice - booking.RefundedAmount}");

        booking.RefundId = refund.RefundId;
        booking.RefundedAmount += refund.RefundedAmount;
        var targetPaymentStatus =
            booking.RefundedAmount >= booking.TotalPrice
                ? PaymentStatus.Refunded
                : PaymentStatus.PartiallyRefunded;
        PaymentStateTransitions.EnsureTransition(
            booking.PaymentStatus,
            targetPaymentStatus);
        booking.PaymentStatus = targetPaymentStatus;
        booking.Status = BookingStatus.Cancelled;
        booking.LastRefundActorUserId = userId;
        booking.LastRefundWasAdmin = isAdmin;
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
