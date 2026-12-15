using System.Text.Json;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Services;

namespace Rezerv.Tests;

public sealed class PaymentServiceLifecycleTests
{
    [Fact]
    public async Task PaidCheckout_LeavesBookingSubmittedForManagerApproval()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-5),
            BookingStatus.Submitted,
            PaymentStatus.Processing);
        var gateway = new FakePaymentGateway();
        var service = new PaymentService(database.Context, gateway);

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
        var service = new PaymentService(database.Context, gateway);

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
        var service = new PaymentService(database.Context, gateway);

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
    public async Task DuplicateLatePaymentWebhook_RefundsOnlyOnce()
    {
        await using var database = await TestDatabase.CreateAsync();
        var booking = await database.AddBookingAsync(
            DateTime.UtcNow.AddMinutes(-31),
            BookingStatus.Submitted,
            PaymentStatus.Processing);
        var gateway = new FakePaymentGateway();
        var service = new PaymentService(database.Context, gateway);
        var webhook = CreateWebhook(booking.Id, eventId: "evt_duplicate");

        await service.HandleWebhookAsync(webhook, "valid");
        await service.HandleWebhookAsync(webhook, "valid");

        Assert.Single(gateway.Refunds);
        Assert.True(await database.Context.PaymentWebhookEvents
            .Where(paymentEvent => paymentEvent.EventId == "evt_duplicate")
            .Select(paymentEvent => paymentEvent.Processed)
            .SingleAsync());
    }

    private static string CreateWebhook(
        Guid bookingId,
        string paymentStatus = "paid",
        string eventId = "evt_test")
    {
        return JsonSerializer.Serialize(new
        {
            id = eventId,
            type = "checkout.session.completed",
            data = new
            {
                @object = new
                {
                    payment_status = paymentStatus,
                    payment_intent = "pi_test",
                    metadata = new { bookingId = bookingId.ToString() }
                }
            }
        });
    }

    private sealed class FakePaymentGateway : IPaymentGateway
    {
        public List<RefundRequest> Refunds { get; } = [];

        public Task<PaymentCheckoutResult> CreateCheckoutAsync(
            PaymentCheckoutRequest request,
            CancellationToken cancellationToken = default) =>
            throw new NotImplementedException();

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
