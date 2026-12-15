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
                    payment_status = "paid",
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
}
