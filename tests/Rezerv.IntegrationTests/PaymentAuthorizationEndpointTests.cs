using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Rezerv.IntegrationTests.Infrastructure;

namespace Rezerv.IntegrationTests;

[Collection(PostgreSqlCollection.Name)]
public sealed class PaymentAuthorizationEndpointTests(PostgreSqlFixture postgres)
    : ApiIntegrationTestBase(postgres)
{
    [Fact]
    public async Task Customer_CanCreateCheckoutAndDatabaseRecordsProcessingAttempt()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(customer.Client, hotel.Id, room.Id);

        var checkout = await customer.Client.PostAsJsonAsync(
            $"/api/payments/bookings/{booking.Id}/checkout",
            new
            {
                SuccessUrl = $"https://localhost/my-bookings?payment=success&bookingId={booking.Id}",
                CancelUrl = $"https://localhost/hotels/{hotel.Id}?payment=cancelled&bookingId={booking.Id}"
            });

        checkout.StatusCode.Should().Be(HttpStatusCode.OK);

        await using var scope = Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var stored = await context.Bookings
            .SingleAsync(row => row.Id == booking.Id);
        stored.PaymentStatus.Should().Be(PaymentStatus.Processing);
        stored.PaymentProviderReference.Should().StartWith("cs_integration_");

        (await context.PaymentAttempts
            .SingleAsync(attempt =>
                attempt.BookingId == booking.Id &&
                attempt.Status == PaymentAttemptStatus.Ready))
            .CheckoutUrl.Should().Be("https://checkout.example.test/session");
    }

    [Fact]
    public async Task Customer_CanRetrieveOwnPayment_ButNotAnotherCustomersPayment()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var owner = await RegisterCustomerAsync();
        var other = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(owner.Client, hotel.Id, room.Id);
        await MarkPaymentPaidAsync(booking.Id);

        var own = await owner.Client.GetAsync($"/api/payments/bookings/{booking.Id}");
        var otherCustomer = await other.Client.GetAsync($"/api/payments/bookings/{booking.Id}");

        own.StatusCode.Should().Be(HttpStatusCode.OK);
        otherCustomer.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Admin_CanRetrieveAnotherCustomersPaymentAndPaymentHistory()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(customer.Client, hotel.Id, room.Id);
        await MarkPaymentPaidAsync(booking.Id);

        var details = await admin.Client.GetAsync($"/api/payments/bookings/{booking.Id}");
        var history = await admin.Client.GetAsync("/api/payments/admin/history");
        var adminCheckout = await admin.Client.PostAsJsonAsync(
            $"/api/payments/bookings/{booking.Id}/checkout",
            new
            {
                SuccessUrl = $"https://localhost/my-bookings?payment=success&bookingId={booking.Id}",
                CancelUrl = $"https://localhost/hotels/{hotel.Id}?payment=cancelled&bookingId={booking.Id}"
            });

        details.StatusCode.Should().Be(HttpStatusCode.OK);
        history.StatusCode.Should().Be(HttpStatusCode.OK);
        adminCheckout.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await history.Content.ReadAsStringAsync()).Should().Contain(customer.User.Id.ToString());
    }

    [Fact]
    public async Task Customer_CannotRefundAnotherCustomersPayment_AndAdminRefundIsAudited()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var owner = await RegisterCustomerAsync();
        var other = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(owner.Client, hotel.Id, room.Id);
        await MarkPaymentPaidAsync(booking.Id);

        var forbiddenRefund = await other.Client.PostAsync(
            $"/api/payments/bookings/{booking.Id}/refund", null);
        forbiddenRefund.StatusCode.Should().Be(HttpStatusCode.NotFound);

        var refund = await admin.Client.PostAsync(
            $"/api/payments/bookings/{booking.Id}/refund", null);
        refund.StatusCode.Should().Be(HttpStatusCode.NoContent);

        await using var scope = Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var refundedBooking = await context.Bookings.SingleAsync(row => row.Id == booking.Id);
        refundedBooking.LastRefundActorUserId.Should().Be(admin.User.Id);
        refundedBooking.LastRefundWasAdmin.Should().BeTrue();
        refundedBooking.PaymentStatus.Should().Be(PaymentStatus.Refunded);
    }

    [Fact]
    public async Task AnonymousUser_CannotAccessPaymentOperations()
    {
        var bookingId = Guid.NewGuid();
        var responses = new[]
        {
            await Client.GetAsync("/api/payments/admin/history"),
            await Client.GetAsync($"/api/payments/bookings/{bookingId}"),
            await Client.PostAsync($"/api/payments/bookings/{bookingId}/refund", null),
            await Client.PostAsJsonAsync($"/api/payments/bookings/{bookingId}/checkout", new
            {
                SuccessUrl = "https://localhost/my-bookings",
                CancelUrl = "https://localhost/hotels/test"
            })
        };

        responses.Should().OnlyContain(response =>
            response.StatusCode == HttpStatusCode.Unauthorized);
    }

    private async Task MarkPaymentPaidAsync(Guid bookingId)
    {
        await using var scope = Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var booking = await context.Bookings.SingleAsync(row => row.Id == bookingId);
        booking.PaymentStatus = PaymentStatus.Paid;
        booking.PaymentIntentId = $"pi_auth_{bookingId:N}";
        booking.PaymentProviderReference = booking.PaymentIntentId;
        await context.SaveChangesAsync();
    }
}
