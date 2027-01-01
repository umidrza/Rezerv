using System.Net;
using System.Text;
using System.Text.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Rezerv.IntegrationTests.Infrastructure;

namespace Rezerv.IntegrationTests;

[Collection(PostgreSqlCollection.Name)]
public sealed class PaymentLifecycleEndpointTests(PostgreSqlFixture postgres)
    : ApiIntegrationTestBase(postgres)
{
    [Fact]
    public async Task WebhookEndpoint_PersistsSuccessfulPaymentForBooking()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(customer.Client, hotel.Id, room.Id);
        var sessionId = $"cs_http_{booking.Id:N}";
        var paymentIntentId = $"pi_http_{booking.Id:N}";

        await using (var scope = Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider
                .GetRequiredService<ApplicationDbContext>();
            var storedBooking = await context.Bookings
                .SingleAsync(candidate => candidate.Id == booking.Id);
            storedBooking.PaymentStatus = PaymentStatus.Processing;
            storedBooking.PaymentIntentId = sessionId;
            storedBooking.PaymentProviderReference = sessionId;
            await context.SaveChangesAsync();
        }

        var payload = JsonSerializer.Serialize(new
        {
            id = $"evt_http_{booking.Id:N}",
            type = "checkout.session.completed",
            data = new
            {
                @object = new
                {
                    id = sessionId,
                    payment_status = "paid",
                    amount_total = (long)(booking.TotalPrice * 100m),
                    currency = "usd",
                    payment_intent = paymentIntentId,
                    metadata = new { bookingId = booking.Id.ToString() }
                }
            }
        });
        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            "/api/payments/webhook");
        request.Headers.Add("Stripe-Signature", "integration-test-signature");
        request.Content = new StringContent(payload, Encoding.UTF8, "application/json");

        var response = await Client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        await using var resultScope = Services.CreateAsyncScope();
        var resultContext = resultScope.ServiceProvider
            .GetRequiredService<ApplicationDbContext>();
        var stored = await resultContext.Bookings
            .SingleAsync(candidate => candidate.Id == booking.Id);
        stored.PaymentStatus.Should().Be(PaymentStatus.Paid);
        stored.PaymentIntentId.Should().Be(paymentIntentId);
        stored.PaymentProviderReference.Should().Be(paymentIntentId);
    }

    [Theory]
    [InlineData(31, BookingStatus.Cancelled, PaymentStatus.Refunded)]
    [InlineData(29, BookingStatus.Submitted, PaymentStatus.Paid)]
    public async Task ExpirationRacingWithPayment_LeavesAConsistentBookingState(
        int bookingAgeMinutes,
        BookingStatus expectedBookingStatus,
        PaymentStatus expectedPaymentStatus)
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(
            customer.Client,
            hotel.Id,
            room.Id);

        await using (var scope = Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider
                .GetRequiredService<ApplicationDbContext>();
            var storedBooking = await context.Bookings
                .SingleAsync(candidate => candidate.Id == booking.Id);
            storedBooking.CreatedAt = DateTime.UtcNow.AddMinutes(-bookingAgeMinutes);
            storedBooking.PaymentStatus = PaymentStatus.Processing;
            storedBooking.PaymentIntentId = $"cs_lifecycle_{booking.Id:N}";
            storedBooking.PaymentProviderReference = storedBooking.PaymentIntentId;
            await context.SaveChangesAsync();
        }

        var webhook = JsonSerializer.Serialize(new
        {
            id = $"evt_late_{Guid.NewGuid():N}",
            type = "checkout.session.completed",
            data = new
            {
                @object = new
                {
                    id = $"cs_lifecycle_{booking.Id:N}",
                    payment_status = "paid",
                    amount_total = (long)(booking.TotalPrice * 100m),
                    currency = "usd",
                    payment_intent = $"pi_late_{booking.Id:N}",
                    metadata = new { bookingId = booking.Id.ToString() }
                }
            }
        });

        var expireTask = ExpireBookingsAsync();
        var paymentTask = HandlePaymentWebhookAsync(webhook);
        await Task.WhenAll(expireTask, paymentTask);

        await using var resultScope = Services.CreateAsyncScope();
        var resultContext = resultScope.ServiceProvider
            .GetRequiredService<ApplicationDbContext>();
        var finalBooking = await resultContext.Bookings
            .SingleAsync(candidate => candidate.Id == booking.Id);
        finalBooking.Status.Should().Be(expectedBookingStatus);
        finalBooking.PaymentStatus.Should().Be(expectedPaymentStatus);
        finalBooking.RefundedAmount.Should().Be(
            expectedPaymentStatus == PaymentStatus.Refunded
                ? booking.TotalPrice
                : 0);
    }

    [Fact]
    public async Task ConcurrentDuplicateSuccessfulWebhook_ProcessesPaymentOnce()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(
            customer.Client,
            hotel.Id,
            room.Id);
        var sessionId = $"cs_duplicate_{booking.Id:N}";

        await using (var scope = Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider
                .GetRequiredService<ApplicationDbContext>();
            var storedBooking = await context.Bookings
                .SingleAsync(candidate => candidate.Id == booking.Id);
            storedBooking.PaymentStatus = PaymentStatus.Processing;
            storedBooking.PaymentIntentId = sessionId;
            storedBooking.PaymentProviderReference = sessionId;
            await context.SaveChangesAsync();
        }

        var eventId = $"evt_duplicate_{Guid.NewGuid():N}";
        var webhook = JsonSerializer.Serialize(new
        {
            id = eventId,
            type = "checkout.session.completed",
            data = new
            {
                @object = new
                {
                    id = sessionId,
                    payment_status = "paid",
                    amount_total = (long)(booking.TotalPrice * 100m),
                    currency = "usd",
                    payment_intent = $"pi_duplicate_{booking.Id:N}",
                    metadata = new { bookingId = booking.Id.ToString() }
                }
            }
        });

        await Task.WhenAll(
            HandlePaymentWebhookAsync(webhook),
            HandlePaymentWebhookAsync(webhook));

        await using var resultScope = Services.CreateAsyncScope();
        var resultContext = resultScope.ServiceProvider
            .GetRequiredService<ApplicationDbContext>();
        var finalBooking = await resultContext.Bookings
            .SingleAsync(candidate => candidate.Id == booking.Id);
        finalBooking.Status.Should().Be(BookingStatus.Submitted);
        finalBooking.PaymentStatus.Should().Be(PaymentStatus.Paid);
        (await resultContext.PaymentWebhookEvents.CountAsync(
            paymentEvent => paymentEvent.EventId == eventId))
            .Should().Be(1);
    }

    [Fact]
    public async Task ConcurrentFailedAndExpiredEvents_OnlyTransitionTheCurrentAttemptOnce()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(customer.Client, hotel.Id, room.Id);
        var attemptId = Guid.NewGuid();
        var sessionId = $"cs_concurrent_failure_{booking.Id:N}";

        await using (var scope = Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var storedBooking = await context.Bookings.SingleAsync(row => row.Id == booking.Id);
            storedBooking.PaymentStatus = PaymentStatus.Processing;
            storedBooking.PaymentIntentId = sessionId;
            storedBooking.PaymentProviderReference = sessionId;
            context.PaymentAttempts.Add(new Rezerv.Domain.Entities.PaymentAttempt
            {
                Id = attemptId,
                BookingId = booking.Id,
                IdempotencyKey = $"attempt-{attemptId:N}",
                Status = PaymentAttemptStatus.Ready,
                CheckoutSessionId = sessionId,
                PaymentIntentId = $"pi_{booking.Id:N}",
                CheckoutUrl = "https://checkout.test/session",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
            await context.SaveChangesAsync();
        }

        var failed = CreateFailureWebhook(
            booking.Id, attemptId, sessionId, "evt_concurrent_failed",
            "checkout.session.async_payment_failed");
        var expired = CreateFailureWebhook(
            booking.Id, attemptId, sessionId, "evt_concurrent_expired",
            "checkout.session.expired");
        await Task.WhenAll(
            HandlePaymentWebhookAsync(failed),
            HandlePaymentWebhookAsync(expired));

        await using var resultScope = Services.CreateAsyncScope();
        var resultContext = resultScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var finalBooking = await resultContext.Bookings.SingleAsync(row => row.Id == booking.Id);
        finalBooking.PaymentStatus.Should().Be(PaymentStatus.Failed);
        (await resultContext.PaymentAttempts.SingleAsync(attempt => attempt.Id == attemptId))
            .Status.Should().Be(PaymentAttemptStatus.Expired);
        (await resultContext.PaymentWebhookEvents.CountAsync(paymentEvent =>
            paymentEvent.EventId == "evt_concurrent_failed" ||
            paymentEvent.EventId == "evt_concurrent_expired"))
            .Should().Be(2);
    }

    [Fact]
    public async Task ConcurrentFailureAndSuccess_ReconcileToPaidForTheSameAttempt()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(customer.Client, hotel.Id, room.Id);
        var attemptId = Guid.NewGuid();
        var sessionId = $"cs_concurrent_reconcile_{booking.Id:N}";
        var paymentIntentId = $"pi_concurrent_reconcile_{booking.Id:N}";

        await using (var scope = Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var storedBooking = await context.Bookings.SingleAsync(row => row.Id == booking.Id);
            storedBooking.PaymentStatus = PaymentStatus.Processing;
            storedBooking.PaymentIntentId = sessionId;
            storedBooking.PaymentProviderReference = sessionId;
            context.PaymentAttempts.Add(new Rezerv.Domain.Entities.PaymentAttempt
            {
                Id = attemptId,
                BookingId = booking.Id,
                IdempotencyKey = $"attempt-{attemptId:N}",
                Status = PaymentAttemptStatus.Ready,
                CheckoutSessionId = sessionId,
                PaymentIntentId = paymentIntentId,
                CheckoutUrl = "https://checkout.test/session",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
            await context.SaveChangesAsync();
        }

        var failed = CreateFailureWebhook(
            booking.Id, attemptId, sessionId, "evt_reconcile_failed",
            "checkout.session.async_payment_failed");
        var succeeded = JsonSerializer.Serialize(new
        {
            id = "evt_reconcile_succeeded",
            type = "checkout.session.async_payment_succeeded",
            data = new
            {
                @object = new
                {
                    id = sessionId,
                    payment_status = "paid",
                    amount_total = (long)(booking.TotalPrice * 100m),
                    currency = "usd",
                    payment_intent = paymentIntentId,
                    metadata = new
                    {
                        bookingId = booking.Id.ToString(),
                        paymentAttemptId = attemptId.ToString()
                    }
                }
            }
        });

        await Task.WhenAll(
            HandlePaymentWebhookAsync(failed),
            HandlePaymentWebhookAsync(succeeded));

        await using var resultScope = Services.CreateAsyncScope();
        var resultContext = resultScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        (await resultContext.Bookings.SingleAsync(row => row.Id == booking.Id))
            .PaymentStatus.Should().Be(PaymentStatus.Paid);
        (await resultContext.PaymentAttempts.SingleAsync(attempt => attempt.Id == attemptId))
            .Status.Should().Be(PaymentAttemptStatus.Succeeded);
        (await resultContext.PaymentWebhookEvents.CountAsync(paymentEvent =>
            paymentEvent.EventId == "evt_reconcile_failed" ||
            paymentEvent.EventId == "evt_reconcile_succeeded"))
            .Should().Be(2);
    }

    [Fact]
    public async Task FailureFollowedBySuccess_ReconcilesAttemptToPaid()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(customer.Client, hotel.Id, room.Id);
        var attemptId = Guid.NewGuid();
        var sessionId = $"cs_failure_success_{booking.Id:N}";
        var paymentIntentId = $"pi_failure_success_{booking.Id:N}";

        await using (var scope = Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var storedBooking = await context.Bookings.SingleAsync(row => row.Id == booking.Id);
            storedBooking.PaymentStatus = PaymentStatus.Processing;
            storedBooking.PaymentIntentId = sessionId;
            storedBooking.PaymentProviderReference = sessionId;
            context.PaymentAttempts.Add(new Rezerv.Domain.Entities.PaymentAttempt
            {
                Id = attemptId,
                BookingId = booking.Id,
                IdempotencyKey = $"attempt-{attemptId:N}",
                Status = PaymentAttemptStatus.Ready,
                CheckoutSessionId = sessionId,
                PaymentIntentId = paymentIntentId,
                CheckoutUrl = "https://checkout.test/session",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
            await context.SaveChangesAsync();
        }

        var failed = CreateFailureWebhook(
            booking.Id, attemptId, sessionId, "evt_failure_then_success_failed",
            "checkout.session.async_payment_failed");
        var succeeded = JsonSerializer.Serialize(new
        {
            id = "evt_failure_then_success_succeeded",
            type = "checkout.session.async_payment_succeeded",
            data = new
            {
                @object = new
                {
                    id = sessionId,
                    payment_status = "paid",
                    amount_total = (long)(booking.TotalPrice * 100m),
                    currency = "usd",
                    payment_intent = paymentIntentId,
                    metadata = new
                    {
                        bookingId = booking.Id.ToString(),
                        paymentAttemptId = attemptId.ToString()
                    }
                }
            }
        });

        await HandlePaymentWebhookAsync(failed);
        await HandlePaymentWebhookAsync(succeeded);

        await using var resultScope = Services.CreateAsyncScope();
        var resultContext = resultScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        (await resultContext.Bookings.SingleAsync(row => row.Id == booking.Id))
            .PaymentStatus.Should().Be(PaymentStatus.Paid);
        (await resultContext.PaymentAttempts.SingleAsync(attempt => attempt.Id == attemptId))
            .Status.Should().Be(PaymentAttemptStatus.Succeeded);
    }

    [Fact]
    public async Task DelayedSuccessWebhookAfterExpiration_RefundsAndKeepsBookingCancelled()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(customer.Client, hotel.Id, room.Id);
        var sessionId = $"cs_delayed_expired_{booking.Id:N}";
        var paymentIntentId = $"pi_delayed_expired_{booking.Id:N}";

        await using (var scope = Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var storedBooking = await context.Bookings.SingleAsync(row => row.Id == booking.Id);
            storedBooking.Status = BookingStatus.Cancelled;
            storedBooking.PaymentStatus = PaymentStatus.Processing;
            storedBooking.CreatedAt = DateTime.UtcNow.AddMinutes(-31);
            storedBooking.PaymentIntentId = sessionId;
            storedBooking.PaymentProviderReference = sessionId;
            await context.SaveChangesAsync();
        }

        var succeeded = JsonSerializer.Serialize(new
        {
            id = "evt_delayed_after_expiration",
            type = "checkout.session.completed",
            data = new
            {
                @object = new
                {
                    id = sessionId,
                    payment_status = "paid",
                    amount_total = (long)(booking.TotalPrice * 100m),
                    currency = "usd",
                    payment_intent = paymentIntentId,
                    metadata = new { bookingId = booking.Id.ToString() }
                }
            }
        });

        await HandlePaymentWebhookAsync(succeeded);

        await using var resultScope = Services.CreateAsyncScope();
        var resultContext = resultScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var finalBooking = await resultContext.Bookings.SingleAsync(row => row.Id == booking.Id);
        finalBooking.Status.Should().Be(BookingStatus.Cancelled);
        finalBooking.PaymentStatus.Should().Be(PaymentStatus.Refunded);
        finalBooking.RefundedAmount.Should().Be(booking.TotalPrice);
    }

    private async Task ExpireBookingsAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        await scope.ServiceProvider
            .GetRequiredService<IBookingService>()
            .ExpireUnpaidBookingsAsync(DateTime.UtcNow);
    }

    private async Task HandlePaymentWebhookAsync(string payload)
    {
        await using var scope = Services.CreateAsyncScope();
        await scope.ServiceProvider
            .GetRequiredService<IPaymentService>()
            .HandleWebhookAsync(payload, "integration-test-signature");
    }

    private static string CreateFailureWebhook(
        Guid bookingId,
        Guid attemptId,
        string sessionId,
        string eventId,
        string eventType) =>
        JsonSerializer.Serialize(new
        {
            id = eventId,
            type = eventType,
            data = new
            {
                @object = new
                {
                    id = sessionId,
                    metadata = new
                    {
                        bookingId = bookingId.ToString(),
                        paymentAttemptId = attemptId.ToString()
                    }
                }
            }
        });
}
