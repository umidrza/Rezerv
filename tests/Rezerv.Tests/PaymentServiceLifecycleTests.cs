using System.Text.Json;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Moq;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Settings;
using Rezerv.Infrastructure.Services;
using Rezerv.Infrastructure.Repositories;

namespace Rezerv.Tests;

public sealed class PaymentServiceLifecycleTests
{
    [Fact]
    public async Task CheckoutCreation_AllowsValidSuccessAndCancellationUrls()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        await service.CreateCheckoutAsync(
            booking.Id, booking.UserId, SuccessUrl(booking), CancelUrl(booking));

        Assert.Single(gateway.CheckoutRequests);
        Assert.Equal(SuccessUrl(booking), gateway.CheckoutRequests[0].SuccessUrl);
        Assert.Equal(CancelUrl(booking), gateway.CheckoutRequests[0].CancelUrl);
    }

    [Theory]
    [InlineData("https://evil.test/my-bookings")]
    [InlineData("https://rezerv.test.evil.test/my-bookings")]
    [InlineData("https://rezerv.test@evil.test/my-bookings")]
    [InlineData("https://rezerv.test.evil.test/my-bookings?payment=success")]
    [InlineData("https://evilrezerv.test/my-bookings")]
    [InlineData("//rezerv.test/my-bookings")]
    [InlineData("ftp://rezerv.test/my-bookings")]
    [InlineData("javascript://rezerv.test/my-bookings")]
    [InlineData("https://user:password@rezerv.test/my-bookings")]
    public async Task CheckoutCreation_RejectsExternalMisleadingOrUnexpectedSuccessUrls(
        string successUrl)
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateCheckoutAsync(
                booking.Id, booking.UserId, successUrl, CancelUrl(booking)));

        Assert.Empty(gateway.CheckoutRequests);
    }

    [Theory]
    [InlineData("https://evil.test/hotels")]
    [InlineData("https://rezerv.test.evil.test/hotels")]
    [InlineData("https://rezerv.test@evil.test/hotels")]
    [InlineData("//rezerv.test/hotels")]
    [InlineData("ftp://rezerv.test/hotels")]
    [InlineData("https://user:password@rezerv.test/hotels")]
    public async Task CheckoutCreation_RejectsExternalMisleadingOrUnexpectedCancellationUrls(
        string cancelUrl)
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateCheckoutAsync(
                booking.Id, booking.UserId, SuccessUrl(booking), cancelUrl));

        Assert.Empty(gateway.CheckoutRequests);
    }

    [Fact]
    public async Task CheckoutCreation_ValidatesSuccessAndCancellationIndependently()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateCheckoutAsync(
                booking.Id, booking.UserId,
                "https://evil.test/my-bookings",
                CancelUrl(booking)));
        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateCheckoutAsync(
                booking.Id, booking.UserId,
                SuccessUrl(booking),
                "https://evil.test/hotels"));

        Assert.Empty(gateway.CheckoutRequests);
    }

    [Fact]
    public async Task CheckoutCreation_AllowsConfiguredNonDefaultPort()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(
            database.Context, gateway, frontendBaseUrl: "https://rezerv.test:8443");

        await service.CreateCheckoutAsync(
            booking.Id,
            booking.UserId,
            $"https://rezerv.test:8443/my-bookings?payment=success&bookingId={booking.Id:D}",
            $"https://rezerv.test:8443/hotels/{booking.HotelId:D}?payment=cancelled&bookingId={booking.Id:D}");

        Assert.Single(gateway.CheckoutRequests);
    }

    [Fact]
    public async Task CheckoutCreation_AllowsExplicitDefaultHttpsPort()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(
            database.Context, gateway, frontendBaseUrl: "https://rezerv.test:443");

        await service.CreateCheckoutAsync(
            booking.Id,
            booking.UserId,
            $"https://rezerv.test/my-bookings?payment=success&bookingId={booking.Id:D}",
            $"https://rezerv.test/hotels/{booking.HotelId:D}?payment=cancelled&bookingId={booking.Id:D}");

        Assert.Single(gateway.CheckoutRequests);
    }

    [Fact]
    public async Task CheckoutCreation_RejectsWrongPort()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(
            database.Context, gateway, frontendBaseUrl: "https://rezerv.test:8443");

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateCheckoutAsync(
                booking.Id,
                booking.UserId,
                $"https://rezerv.test:9443/my-bookings?payment=success&bookingId={booking.Id:D}",
                $"https://rezerv.test:8443/hotels/{booking.HotelId:D}?payment=cancelled&bookingId={booking.Id:D}"));

        Assert.Empty(gateway.CheckoutRequests);
    }

    [Fact]
    public async Task CheckoutCreation_AllowsFrontendOriginWithTrailingSlash()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(
            database.Context, gateway, frontendBaseUrl: "https://rezerv.test/");

        await service.CreateCheckoutAsync(
            booking.Id, booking.UserId, SuccessUrl(booking), CancelUrl(booking));

        Assert.Single(gateway.CheckoutRequests);
    }

    [Fact]
    public async Task CheckoutCreation_RejectsTrailingSlashAddedToApprovedRoute()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateCheckoutAsync(
                booking.Id,
                booking.UserId,
                $"https://rezerv.test/my-bookings/?payment=success&bookingId={booking.Id:D}",
                CancelUrl(booking)));

        Assert.Empty(gateway.CheckoutRequests);
    }

    [Theory]
    [InlineData("")]
    [InlineData("not-a-uri")]
    [InlineData("ftp://rezerv.test")]
    [InlineData("https://rezerv.test/base")]
    [InlineData("https://rezerv.test?query=1")]
    [InlineData("https://user:password@rezerv.test")]
    public async Task CheckoutCreation_RejectsMissingOrInvalidFrontendOrigin(
        string frontendBaseUrl)
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(
            database.Context, gateway, frontendBaseUrl: frontendBaseUrl);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateCheckoutAsync(
                booking.Id, booking.UserId,
                "https://rezerv.test/my-bookings",
                "https://rezerv.test/hotels"));

        Assert.Empty(gateway.CheckoutRequests);
    }

    [Fact]
    public async Task CheckoutCreation_RejectsHttpFrontendOriginInProduction()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var environment = Mock.Of<IHostEnvironment>(
            value => value.EnvironmentName == Environments.Production);
        var service = CreateService(
            database.Context,
            gateway,
            frontendBaseUrl: "http://rezerv.test",
            environment: environment);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.CreateCheckoutAsync(
                booking.Id, booking.UserId,
                "http://rezerv.test/my-bookings",
                "http://rezerv.test/hotels"));

        Assert.Empty(gateway.CheckoutRequests);
    }

    [Fact]
    public async Task CheckoutCreation_IsPersistedAndRepeatedRequestReusesSession()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        var first = await service.CreateCheckoutAsync(
            booking.Id, booking.UserId, SuccessUrl(booking), CancelUrl(booking));
        var second = await service.CreateCheckoutAsync(
            booking.Id, booking.UserId, SuccessUrl(booking), CancelUrl(booking));

        Assert.Equal(first.CheckoutUrl, second.CheckoutUrl);
        Assert.Single(gateway.CheckoutRequests);
        Assert.Equal(SuccessUrl(booking), gateway.CheckoutRequests[0].SuccessUrl);
        Assert.Equal(CancelUrl(booking), gateway.CheckoutRequests[0].CancelUrl);
        database.Context.ChangeTracker.Clear();
        Assert.Equal(gateway.CheckoutRequests[0].IdempotencyKey,
            (await database.Context.PaymentAttempts.SingleAsync()).IdempotencyKey);
        Assert.Equal("cs_checkout", (await database.Context.PaymentAttempts.SingleAsync()).CheckoutSessionId);
        Assert.Equal("pi_checkout", (await database.Context.PaymentAttempts.SingleAsync()).PaymentIntentId);
        Assert.Equal(PaymentStatus.Processing,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
    }

    [Theory]
    [InlineData("https://rezerv.test/unexpected")]
    [InlineData("https://rezerv.test/my-bookings?payment=success&bookingId=00000000-0000-0000-0000-000000000000&next=https://evil.test")]
    [InlineData("https://rezerv.test/my-bookings?payment=success&bookingId=00000000-0000-0000-0000-000000000000#fragment")]
    [InlineData("https://evil.test/my-bookings?payment=success&bookingId=00000000-0000-0000-0000-000000000000")]
    [InlineData("//rezerv.test/my-bookings")]
    [InlineData("https://rezerv.test/my-bookings/%2e%2e/hotels")]
    [InlineData("https://[malformed")]
    public async Task CheckoutCreation_RejectsUnapprovedReturnDestinations(string successUrl)
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateCheckoutAsync(
            booking.Id, booking.UserId, successUrl, CancelUrl(booking)));

        Assert.Empty(gateway.CheckoutRequests);
        Assert.Empty(await database.Context.PaymentAttempts.ToListAsync());
    }

    [Fact]
    public async Task CheckoutRetryAfterProviderFailure_ReusesAttemptAndIdempotencyKey()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway { FailNextCheckout = true };
        var service = CreateService(database.Context, gateway);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.CreateCheckoutAsync(
            booking.Id, booking.UserId, SuccessUrl(booking), CancelUrl(booking)));
        var savedKey = (await database.Context.PaymentAttempts.SingleAsync()).IdempotencyKey;
        var checkout = await service.CreateCheckoutAsync(
            booking.Id, booking.UserId, SuccessUrl(booking), CancelUrl(booking));

        Assert.Equal("https://checkout.test/session", checkout.CheckoutUrl);
        Assert.Equal(2, gateway.CheckoutRequests.Count);
        Assert.All(gateway.CheckoutRequests, request => Assert.Equal(savedKey, request.IdempotencyKey));
        Assert.Single(await database.Context.PaymentAttempts.ToListAsync());
    }

    [Fact]
    public async Task CheckoutCreation_RejectsExpiredBookingBeforeCallingProvider()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-31), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.CreateCheckoutAsync(
            booking.Id, booking.UserId, SuccessUrl(booking), CancelUrl(booking)));

        Assert.Empty(gateway.CheckoutRequests);
        Assert.Empty(await database.Context.PaymentAttempts.ToListAsync());
    }

    [Fact]
    public async Task CheckoutRetryAfterPersistenceFailure_ReusesStripeSessionKey()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);
        await database.Context.Database.ExecuteSqlRawAsync(
            "CREATE TRIGGER FailAttemptUpdate BEFORE UPDATE ON PaymentAttempts " +
            "BEGIN SELECT RAISE(FAIL, 'simulated database failure'); END;");

        await Assert.ThrowsAsync<SqliteException>(() => service.CreateCheckoutAsync(
            booking.Id, booking.UserId, SuccessUrl(booking), CancelUrl(booking)));
        var originalKey = (await database.Context.PaymentAttempts.AsNoTracking().SingleAsync()).IdempotencyKey;
        await database.Context.Database.ExecuteSqlRawAsync("DROP TRIGGER FailAttemptUpdate;");
        var recovered = await service.CreateCheckoutAsync(
            booking.Id, booking.UserId, SuccessUrl(booking), CancelUrl(booking));

        Assert.Equal("https://checkout.test/session", recovered.CheckoutUrl);
        Assert.Equal(2, gateway.CheckoutRequests.Count);
        Assert.All(gateway.CheckoutRequests, request => Assert.Equal(originalKey, request.IdempotencyKey));
    }

    [Fact]
    public async Task Database_AllowsOnlyOneActiveAttemptPerBooking()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Pending);
        database.Context.PaymentAttempts.AddRange(
            CreateAttempt(booking.Id, PaymentAttemptStatus.Pending),
            CreateAttempt(booking.Id, PaymentAttemptStatus.Ready));

        await Assert.ThrowsAsync<DbUpdateException>(() =>
            database.Context.SaveChangesAsync());
    }

    private static PaymentAttempt CreateAttempt(
        Guid bookingId,
        PaymentAttemptStatus status) => new()
    {
        Id = Guid.NewGuid(), BookingId = bookingId,
        IdempotencyKey = Guid.NewGuid().ToString("N"), Status = status,
        CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow
    };

    [Fact]
    public async Task PaidCheckout_LeavesBookingSubmittedForManagerApproval()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5),
            BookingStatus.Submitted,
            PaymentStatus.Processing);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        await service.HandleWebhookAsync(CreateWebhook(booking.Id), "valid");

        database.Context.ChangeTracker.Clear();
        var updated = await database.Context.Bookings.SingleAsync();
        Assert.Equal(BookingStatus.Submitted, updated.Status);
        Assert.Equal(PaymentStatus.Paid, updated.PaymentStatus);
        Assert.Equal("pi_test", updated.PaymentIntentId);
        Assert.Empty(gateway.Refunds);
    }

    [Fact]
    public async Task UnpaidCheckoutCompletion_DoesNotMarkBookingPaid()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5),
            BookingStatus.Submitted,
            PaymentStatus.Processing);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        await service.HandleWebhookAsync(
            CreateWebhook(booking.Id, paymentStatus: "unpaid"),
            "valid");

        database.Context.ChangeTracker.Clear();
        var unchanged = await database.Context.Bookings.SingleAsync();
        Assert.Equal(BookingStatus.Submitted, unchanged.Status);
        Assert.Equal(PaymentStatus.Processing, unchanged.PaymentStatus);
        Assert.Empty(gateway.Refunds);
    }

    [Theory]
    [InlineData(BookingStatus.Submitted)]
    [InlineData(BookingStatus.Cancelled)]
    [InlineData(BookingStatus.Rejected)]
    public async Task PaidCheckoutAfterExpiration_DoesNotReviveBookingAndRefunds(
        BookingStatus initialStatus)
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-31),
            initialStatus,
            PaymentStatus.Processing);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);

        await service.HandleWebhookAsync(CreateWebhook(booking.Id), "valid");

        database.Context.ChangeTracker.Clear();
        var updated = await database.Context.Bookings.SingleAsync();
        Assert.Equal(
            initialStatus == BookingStatus.Submitted
                ? BookingStatus.Cancelled
                : initialStatus,
            updated.Status);
        Assert.Equal(PaymentStatus.Refunded, updated.PaymentStatus);
        Assert.Equal(booking.TotalPrice, updated.RefundedAmount);
        Assert.Equal("re_test", updated.RefundId);
        Assert.Collection(
            gateway.Refunds,
            refund =>
            {
                Assert.Equal("pi_test", refund.PaymentIntentId);
                Assert.Equal(booking.TotalPrice, refund.Amount);
                Assert.Equal("late-booking-payment:pi_test", refund.IdempotencyKey);
            });
    }

    [Fact]
    public async Task LatePaymentForExpiredAttempt_IsRefundedWithoutRevivingBooking()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-31), BookingStatus.Cancelled, PaymentStatus.Processing);
        var attempt = new PaymentAttempt
        {
            Id = Guid.NewGuid(), BookingId = booking.Id, IdempotencyKey = "expired-attempt",
            Status = PaymentAttemptStatus.Expired, CheckoutSessionId = "cs_test",
            PaymentIntentId = "pi_test", CheckoutUrl = "https://checkout.test/session",
            CreatedAt = DateTime.UtcNow.AddMinutes(-31), UpdatedAt = DateTime.UtcNow
        };
        await database.Context.PaymentAttempts.AddAsync(attempt);
        await database.Context.SaveChangesAsync();
        var gateway = new FakePaymentGateway();

        await CreateService(database.Context, gateway).HandleWebhookAsync(
            CreateWebhook(booking.Id, attemptId: attempt.Id), "valid");

        database.Context.ChangeTracker.Clear();
        var updatedBooking = await database.Context.Bookings.SingleAsync();
        Assert.Equal(BookingStatus.Cancelled, updatedBooking.Status);
        Assert.Equal(PaymentStatus.Refunded, updatedBooking.PaymentStatus);
        Assert.Equal(PaymentAttemptStatus.Expired,
            (await database.Context.PaymentAttempts.SingleAsync()).Status);
        Assert.Single(gateway.Refunds);
    }

    [Fact]
    public async Task DuplicateLatePaymentWebhook_RefundsOnlyOnce()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-31),
            BookingStatus.Submitted,
            PaymentStatus.Processing);
        var gateway = new FakePaymentGateway();
        var service = CreateService(database.Context, gateway);
        var webhook = CreateWebhook(booking.Id, eventId: "evt_duplicate");

        await service.HandleWebhookAsync(webhook, "valid");
        await service.HandleWebhookAsync(webhook, "valid");

        Assert.Single(gateway.Refunds);
        Assert.True(await database.Context.PaymentWebhookEvents
            .Where(paymentEvent => paymentEvent.EventId == "evt_duplicate")
            .Select(paymentEvent => paymentEvent.Processed)
            .SingleAsync());
    }

    [Theory]
    [InlineData(24000, "usd")]
    [InlineData(25000, "eur")]
    public async Task PaidCheckoutWithWrongAmountOrCurrency_IsRejected(
        long amountTotal,
        string currency)
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5),
            BookingStatus.Submitted,
            PaymentStatus.Processing);
        var service = CreateService(database.Context, new FakePaymentGateway());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.HandleWebhookAsync(
                CreateWebhook(booking.Id, amountTotal: amountTotal, currency: currency),
                "valid"));

        database.Context.ChangeTracker.Clear();
        var unchanged = await database.Context.Bookings.SingleAsync();
        Assert.Equal(BookingStatus.Submitted, unchanged.Status);
        Assert.Equal(PaymentStatus.Processing, unchanged.PaymentStatus);
        Assert.Empty(await database.Context.PaymentWebhookEvents.ToListAsync());
    }

    [Fact]
    public async Task PaidCheckoutWithUnknownBooking_IsRejected()
    {
        await using var database = await TestDatabase.CreateAsync();
        var service = CreateService(database.Context, new FakePaymentGateway());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.HandleWebhookAsync(CreateWebhook(Guid.NewGuid()), "valid"));

        Assert.Empty(await database.Context.PaymentWebhookEvents.ToListAsync());
    }

    [Fact]
    public async Task PaidCheckoutWithDifferentSessionReference_IsRejected()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5),
            BookingStatus.Submitted,
            PaymentStatus.Processing);
        var service = CreateService(database.Context, new FakePaymentGateway());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.HandleWebhookAsync(
                CreateWebhook(booking.Id, sessionId: "cs_unrelated"),
                "valid"));

        database.Context.ChangeTracker.Clear();
        var unchanged = await database.Context.Bookings.SingleAsync();
        Assert.Equal(PaymentStatus.Processing, unchanged.PaymentStatus);
    }

    [Fact]
    public async Task AsyncPaymentSucceededEvent_MarksEligibleBookingPaid()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5),
            BookingStatus.Submitted,
            PaymentStatus.Processing);
        var service = CreateService(database.Context, new FakePaymentGateway());

        await service.HandleWebhookAsync(
            CreateWebhook(
                booking.Id,
                eventType: "checkout.session.async_payment_succeeded"),
            "valid");

        database.Context.ChangeTracker.Clear();
        var updated = await database.Context.Bookings.SingleAsync();
        Assert.Equal(BookingStatus.Submitted, updated.Status);
        Assert.Equal(PaymentStatus.Paid, updated.PaymentStatus);
    }

    [Fact]
    public async Task SuccessfulWebhook_ReconcilesAttemptAndBookingByAttemptId()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Processing);
        var attempt = new PaymentAttempt
        {
            Id = Guid.NewGuid(), BookingId = booking.Id, IdempotencyKey = "attempt-key",
            Status = PaymentAttemptStatus.Ready, CheckoutSessionId = "cs_test",
            PaymentIntentId = "pi_test", CheckoutUrl = "https://checkout.test/session",
            CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow
        };
        await database.Context.PaymentAttempts.AddAsync(attempt);
        await database.Context.SaveChangesAsync();
        var service = CreateService(database.Context, new FakePaymentGateway());

        await service.HandleWebhookAsync(
            CreateWebhook(booking.Id, attemptId: attempt.Id), "valid");

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentAttemptStatus.Succeeded,
            (await database.Context.PaymentAttempts.SingleAsync()).Status);
        Assert.Equal(PaymentStatus.Paid,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
    }

    [Fact]
    public async Task InvalidWebhookSignature_IsRejectedBeforeEventPersistence()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5),
            BookingStatus.Submitted,
            PaymentStatus.Processing);
        var service = CreateService(database.Context, new FakePaymentGateway());

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            service.HandleWebhookAsync(CreateWebhook(booking.Id), "invalid"));

        Assert.Empty(await database.Context.PaymentWebhookEvents.ToListAsync());
    }

    [Theory]
    [InlineData("checkout.session.async_payment_failed")]
    [InlineData("checkout.session.expired")]
    public async Task FailedOrExpiredEventForCurrentSession_TransitionsCurrentAttempt(
        string eventType)
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Processing);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_current");

        await CreateService(database.Context, new FakePaymentGateway()).HandleWebhookAsync(
            CreateWebhook(booking.Id, sessionId: "cs_current", attemptId: attempt.Id, eventType: eventType),
            "valid");

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentStatus.Failed,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
        Assert.Equal(PaymentAttemptStatus.Expired,
            (await database.Context.PaymentAttempts.SingleAsync()).Status);
    }

    [Theory]
    [InlineData("checkout.session.async_payment_failed")]
    [InlineData("checkout.session.expired")]
    public async Task FailedOrExpiredEventForOlderSession_DoesNotFailNewAttempt(
        string eventType)
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Processing);
        var oldAttempt = await AddReadyAttemptAsync(database.Context, booking, "cs_old");
        oldAttempt.Status = PaymentAttemptStatus.Expired;
        var currentAttempt = await AddReadyAttemptAsync(database.Context, booking, "cs_current");
        booking.PaymentIntentId = "cs_current";
        booking.PaymentProviderReference = "cs_current";
        await database.Context.SaveChangesAsync();

        await CreateService(database.Context, new FakePaymentGateway()).HandleWebhookAsync(
            CreateWebhook(booking.Id, sessionId: "cs_old", attemptId: oldAttempt.Id, eventType: eventType),
            "valid");

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentStatus.Processing,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
        Assert.Equal(PaymentAttemptStatus.Ready,
            (await database.Context.PaymentAttempts.SingleAsync(a => a.Id == currentAttempt.Id)).Status);
    }

    [Fact]
    public async Task FailedEventWithMismatchedAttemptOrSession_IsSafelyIgnored()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Processing);
        var current = await AddReadyAttemptAsync(database.Context, booking, "cs_current");
        var unrelatedAttemptId = Guid.NewGuid();
        var service = CreateService(database.Context, new FakePaymentGateway());

        await service.HandleWebhookAsync(CreateWebhook(
            booking.Id, eventId: "evt_attempt_mismatch", sessionId: "cs_current",
            attemptId: unrelatedAttemptId, eventType: "checkout.session.async_payment_failed"), "valid");
        await service.HandleWebhookAsync(CreateWebhook(
            booking.Id, eventId: "evt_session_mismatch", sessionId: "cs_other",
            attemptId: current.Id, eventType: "checkout.session.expired"), "valid");

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentStatus.Processing,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
        Assert.Equal(PaymentAttemptStatus.Ready,
            (await database.Context.PaymentAttempts.SingleAsync()).Status);
        Assert.Equal(2, await database.Context.PaymentWebhookEvents.CountAsync(e => e.Processed));
    }

    [Fact]
    public async Task DuplicateFailedEvent_IsIdempotent()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Processing);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_current");
        var service = CreateService(database.Context, new FakePaymentGateway());
        var webhook = CreateWebhook(booking.Id, sessionId: "cs_current", attemptId: attempt.Id,
            eventType: "checkout.session.async_payment_failed");

        await service.HandleWebhookAsync(webhook, "valid");
        await service.HandleWebhookAsync(webhook, "valid");

        Assert.Equal(PaymentStatus.Failed,
            (await database.Context.Bookings.AsNoTracking().SingleAsync()).PaymentStatus);
        Assert.Single(await database.Context.PaymentWebhookEvents.ToListAsync());
    }

    [Fact]
    public async Task FailedEventAfterSuccessfulPayment_DoesNotDowngradePayment()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Processing);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_test");
        var service = CreateService(database.Context, new FakePaymentGateway());

        await service.HandleWebhookAsync(CreateWebhook(booking.Id, attemptId: attempt.Id), "valid");
        await service.HandleWebhookAsync(CreateWebhook(booking.Id,
            eventId: "evt_late_fail", attemptId: attempt.Id,
            eventType: "checkout.session.async_payment_failed"), "valid");

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentStatus.Paid,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
        Assert.Equal(PaymentAttemptStatus.Succeeded,
            (await database.Context.PaymentAttempts.SingleAsync()).Status);
    }

    [Fact]
    public async Task FailedEventThenSuccess_ReconcilesSameAttemptToPaid()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Processing);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_test");
        var service = CreateService(database.Context, new FakePaymentGateway());

        await service.HandleWebhookAsync(CreateWebhook(
            booking.Id, eventId: "evt_failed_first", attemptId: attempt.Id,
            eventType: "checkout.session.async_payment_failed"), "valid");
        await service.HandleWebhookAsync(CreateWebhook(
            booking.Id, eventId: "evt_success_second", attemptId: attempt.Id), "valid");

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentStatus.Paid,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
        Assert.Equal(PaymentAttemptStatus.Succeeded,
            (await database.Context.PaymentAttempts.SingleAsync()).Status);
    }

    [Fact]
    public async Task DuplicateFailureThenSuccess_ReconcilesSameAttemptToPaid()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Processing);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_test");
        var service = CreateService(database.Context, new FakePaymentGateway());
        var failed = CreateWebhook(booking.Id, eventId: "evt_repeated_failure",
            attemptId: attempt.Id, eventType: "checkout.session.async_payment_failed");

        await service.HandleWebhookAsync(failed, "valid");
        await service.HandleWebhookAsync(failed, "valid");
        await service.HandleWebhookAsync(CreateWebhook(
            booking.Id, eventId: "evt_after_duplicate_failure", attemptId: attempt.Id), "valid");

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentStatus.Paid,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
        Assert.Equal(PaymentAttemptStatus.Succeeded,
            (await database.Context.PaymentAttempts.SingleAsync()).Status);
        Assert.Equal(2, await database.Context.PaymentWebhookEvents.CountAsync());
    }

    [Fact]
    public async Task SuccessForOlderAttempt_DoesNotOverrideNewerAttempt()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Processing);
        var oldAttempt = await AddReadyAttemptAsync(database.Context, booking, "cs_old");
        oldAttempt.Status = PaymentAttemptStatus.Expired;
        var currentAttempt = await AddReadyAttemptAsync(database.Context, booking, "cs_current");
        booking.PaymentIntentId = "cs_current";
        booking.PaymentProviderReference = "cs_current";
        await database.Context.SaveChangesAsync();

        await CreateService(database.Context, new FakePaymentGateway()).HandleWebhookAsync(
            CreateWebhook(booking.Id, eventId: "evt_old_success", sessionId: "cs_old",
                attemptId: oldAttempt.Id), "valid");

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentStatus.Processing,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
        Assert.Equal(PaymentAttemptStatus.Ready,
            (await database.Context.PaymentAttempts.SingleAsync(row => row.Id == currentAttempt.Id)).Status);
    }

    [Fact]
    public async Task PaidCheckoutForCancelledBooking_VerifiesStripeStateBeforeIdempotentRefund()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Cancelled, PaymentStatus.Failed);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_test");
        attempt.Status = PaymentAttemptStatus.Expired;
        await database.Context.SaveChangesAsync();
        var gateway = new FakePaymentGateway();

        await CreateService(database.Context, gateway).HandleWebhookAsync(
            CreateWebhook(booking.Id, attemptId: attempt.Id), "valid");

        database.Context.ChangeTracker.Clear();
        var updated = await database.Context.Bookings.SingleAsync();
        Assert.Equal(BookingStatus.Cancelled, updated.Status);
        Assert.Equal(PaymentStatus.Refunded, updated.PaymentStatus);
        Assert.Equal(booking.TotalPrice, updated.RefundedAmount);
        Assert.Equal("cs_test", gateway.LastVerification?.CheckoutSessionId);
        Assert.Equal("pi_test", gateway.LastVerification?.PaymentIntentId);
        Assert.Equal($"late-booking-payment:pi_test", gateway.Refunds.Single().IdempotencyKey);
    }

    [Fact]
    public async Task CancelledBookingWithUnconfirmedStripeState_IsNotRefundedOrMarkedPaid()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Cancelled, PaymentStatus.Failed);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_test");
        attempt.Status = PaymentAttemptStatus.Expired;
        await database.Context.SaveChangesAsync();
        var gateway = new FakePaymentGateway { CheckoutIsPaid = false };

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            CreateService(database.Context, gateway).HandleWebhookAsync(
                CreateWebhook(booking.Id, attemptId: attempt.Id), "valid"));

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentStatus.Failed,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
        Assert.Empty(gateway.Refunds);
    }

    [Fact]
    public async Task DelayedFailedWebhookAfterExpiration_LeavesTerminalStatesUnchanged()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-31), BookingStatus.Submitted, PaymentStatus.Processing);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_test");
        var now = DateTime.UtcNow;
        var repository = new BookingRepository(database.Context);

        Assert.Equal(1, await repository.ExpireUnpaidSubmittedBookingsAsync(
            now.AddMinutes(-30)));
        await CreateService(database.Context, new FakePaymentGateway()).HandleWebhookAsync(
            CreateWebhook(booking.Id, eventId: "evt_delayed_failure",
                attemptId: attempt.Id, eventType: "checkout.session.async_payment_failed"), "valid");

        database.Context.ChangeTracker.Clear();
        var expiredBooking = await database.Context.Bookings.SingleAsync();
        Assert.Equal(BookingStatus.Cancelled, expiredBooking.Status);
        Assert.Equal(PaymentStatus.Failed, expiredBooking.PaymentStatus);
        Assert.Equal(PaymentAttemptStatus.Expired,
            (await database.Context.PaymentAttempts.SingleAsync()).Status);
    }

    [Fact]
    public async Task DelayedSuccessfulWebhookAfterExpiration_VerifiesAndRefundsWithoutRevivingBooking()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-31), BookingStatus.Submitted, PaymentStatus.Processing);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_test");
        var gateway = new FakePaymentGateway();
        var now = DateTime.UtcNow;
        var repository = new BookingRepository(database.Context);

        Assert.Equal(1, await repository.ExpireUnpaidSubmittedBookingsAsync(
            now.AddMinutes(-30)));
        await CreateService(database.Context, gateway).HandleWebhookAsync(
            CreateWebhook(booking.Id, eventId: "evt_delayed_success",
                attemptId: attempt.Id), "valid");

        database.Context.ChangeTracker.Clear();
        var expiredBooking = await database.Context.Bookings.SingleAsync();
        Assert.Equal(BookingStatus.Cancelled, expiredBooking.Status);
        Assert.Equal(PaymentStatus.Refunded, expiredBooking.PaymentStatus);
        Assert.Equal(booking.TotalPrice, expiredBooking.RefundedAmount);
        Assert.Equal(PaymentAttemptStatus.Expired,
            (await database.Context.PaymentAttempts.SingleAsync()).Status);
        Assert.Single(gateway.Refunds);
    }

    [Theory]
    [InlineData(24000, "usd")]
    [InlineData(25000, "eur")]
    public async Task FailedAttemptReconciliation_RejectsAmountOrCurrencyMismatch(
        long amountTotal,
        string currency)
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Failed);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_test");
        attempt.Status = PaymentAttemptStatus.Expired;
        await database.Context.SaveChangesAsync();

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            CreateService(database.Context, new FakePaymentGateway()).HandleWebhookAsync(
                CreateWebhook(booking.Id, eventId: $"evt_bad_{currency}_{amountTotal}",
                    amountTotal: amountTotal, currency: currency, attemptId: attempt.Id), "valid"));

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentStatus.Failed,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
        Assert.Empty(await database.Context.PaymentWebhookEvents.ToListAsync());
    }

    [Fact]
    public async Task SuccessAfterFailure_RejectsMismatchedPaymentIntent()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5), BookingStatus.Submitted, PaymentStatus.Failed);
        var attempt = await AddReadyAttemptAsync(database.Context, booking, "cs_test");
        attempt.Status = PaymentAttemptStatus.Expired;
        await database.Context.SaveChangesAsync();

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            CreateService(database.Context, new FakePaymentGateway()).HandleWebhookAsync(
                CreateWebhook(booking.Id, eventId: "evt_mismatched_intent",
                    attemptId: attempt.Id, paymentIntent: "pi_unrelated"), "valid"));

        database.Context.ChangeTracker.Clear();
        Assert.Equal(PaymentStatus.Failed,
            (await database.Context.Bookings.SingleAsync()).PaymentStatus);
        Assert.Equal(PaymentAttemptStatus.Expired,
            (await database.Context.PaymentAttempts.SingleAsync()).Status);
        Assert.Empty(await database.Context.PaymentWebhookEvents.ToListAsync());
    }

    private static async Task<PaymentAttempt> AddReadyAttemptAsync(
        ApplicationDbContext context,
        Booking booking,
        string sessionId)
    {
        var attempt = new PaymentAttempt
        {
            Id = Guid.NewGuid(), BookingId = booking.Id,
            IdempotencyKey = Guid.NewGuid().ToString("N"),
            Status = PaymentAttemptStatus.Ready,
            CheckoutSessionId = sessionId,
            PaymentIntentId = "pi_test",
            CheckoutUrl = "https://checkout.test/session",
            CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow
        };
        booking.PaymentIntentId = sessionId;
        booking.PaymentProviderReference = sessionId;
        context.PaymentAttempts.Add(attempt);
        await context.SaveChangesAsync();
        return attempt;
    }

    private static PaymentService CreateService(
        ApplicationDbContext context,
        IPaymentGateway gateway,
        string currency = "usd",
        string frontendBaseUrl = "https://rezerv.test",
        IHostEnvironment? environment = null) =>
        new(
            context,
            gateway,
            Options.Create(new PaymentSettings { Currency = currency }),
            Options.Create(new EmailSettings { FrontendBaseUrl = frontendBaseUrl }),
            null,
            environment);

    private static string SuccessUrl(Booking booking) =>
        $"https://rezerv.test/my-bookings?payment=success&bookingId={booking.Id:D}";

    private static string CancelUrl(Booking booking) =>
        $"https://rezerv.test/hotels/{booking.HotelId:D}?payment=cancelled&bookingId={booking.Id:D}";

    private static string CreateWebhook(
        Guid bookingId,
        string paymentStatus = "paid",
        string eventId = "evt_test",
        long amountTotal = 25000,
        string currency = "usd",
        string sessionId = "cs_test",
        string eventType = "checkout.session.completed",
        Guid? attemptId = null,
        string paymentIntent = "pi_test")
    {
        return JsonSerializer.Serialize(new
        {
            id = eventId,
            type = eventType,
            data = new
            {
                @object = new
                {
                    id = sessionId,
                    payment_status = paymentStatus,
                    amount_total = amountTotal,
                    currency,
                    payment_intent = paymentIntent,
                    metadata = attemptId.HasValue
                        ? new Dictionary<string, string>
                        {
                            ["bookingId"] = bookingId.ToString(),
                            ["paymentAttemptId"] = attemptId.Value.ToString()
                        }
                        : new Dictionary<string, string>
                        {
                            ["bookingId"] = bookingId.ToString()
                        }
                }
            }
        });
    }

    private sealed class FakePaymentGateway : IPaymentGateway
    {
        public List<RefundRequest> Refunds { get; } = [];
        public List<PaymentCheckoutRequest> CheckoutRequests { get; } = [];
        public bool FailNextCheckout { get; set; }
        public bool CheckoutIsPaid { get; set; } = true;
        public PaidCheckoutVerificationRequest? LastVerification { get; private set; }

        public Task<PaymentCheckoutResult> CreateCheckoutAsync(
            PaymentCheckoutRequest request,
            CancellationToken cancellationToken = default)
        {
            CheckoutRequests.Add(request);
            if (FailNextCheckout)
            {
                FailNextCheckout = false;
                throw new InvalidOperationException("Provider unavailable");
            }
            return Task.FromResult(new PaymentCheckoutResult(
                "cs_checkout", "pi_checkout", "https://checkout.test/session"));
        }

        public Task<PaymentRefundResult> RefundAsync(
            string paymentIntentId,
            decimal amount,
            string currency,
            CancellationToken cancellationToken = default,
            string? idempotencyKey = null)
        {
            Refunds.Add(new RefundRequest(paymentIntentId, amount, idempotencyKey));
            return Task.FromResult(new PaymentRefundResult("re_test", amount));
        }

        public Task<bool> VerifyCheckoutIsPaidAsync(
            PaidCheckoutVerificationRequest request,
            CancellationToken cancellationToken = default)
        {
            LastVerification = request;
            return Task.FromResult(CheckoutIsPaid);
        }

        public bool VerifyWebhook(string payload, string? signature) =>
            signature == "valid";
    }

    private sealed record RefundRequest(
        string PaymentIntentId,
        decimal Amount,
        string? IdempotencyKey);

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly SqliteConnection _connection;

        private TestDatabase(
            SqliteConnection connection,
            ApplicationDbContext context)
        {
            _connection = connection;
            Context = context;
        }

        public ApplicationDbContext Context { get; }

        public static async Task<TestDatabase> CreateAsync()
        {
            var connection = new SqliteConnection("Data Source=:memory:");
            await connection.OpenAsync();
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseSqlite(connection)
                .Options;
            var context = new ApplicationDbContext(options);
            await context.Database.EnsureCreatedAsync();
            return new TestDatabase(connection, context);
        }

        public async Task<Booking> AddBookingAsync(
            DateTime createdAt,
            BookingStatus status,
            PaymentStatus paymentStatus)
        {
            var hotel = new Hotel
            {
                Id = Guid.NewGuid(),
                Name = "Test Hotel",
                Address = "1 Test Street",
                City = "Test City",
                Country = "Test Country"
            };
            var roomType = new RoomType
            {
                Id = Guid.NewGuid(),
                HotelId = hotel.Id,
                Hotel = hotel,
                Name = "Standard",
                Capacity = 2,
                PricePerNight = 125
            };
            var room = new Room
            {
                Id = Guid.NewGuid(),
                RoomTypeId = roomType.Id,
                RoomType = roomType,
                RoomNumber = "101"
            };
            var booking = new Booking
            {
                Id = Guid.NewGuid(),
                UserId = Guid.NewGuid(),
                HotelId = hotel.Id,
                Hotel = hotel,
                RoomId = room.Id,
                Room = room,
                CheckIn = DateTime.UtcNow.Date.AddDays(10),
                CheckOut = DateTime.UtcNow.Date.AddDays(12),
                NumberOfGuests = 2,
                PricePerNight = 125,
                TotalPrice = 250,
                Status = status,
                PaymentStatus = paymentStatus,
                PaymentIntentId = "cs_test",
                PaymentProviderReference = "cs_test",
                CreatedAt = createdAt
            };

            await Context.Hotels.AddAsync(hotel);
            await Context.Bookings.AddAsync(booking);
            await Context.SaveChangesAsync();
            return booking;
        }

        public async ValueTask DisposeAsync()
        {
            await Context.DisposeAsync();
            await _connection.DisposeAsync();
        }
    }
}
