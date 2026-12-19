using System.Security.Cryptography;
using System.Text;
using System.Net;
using Microsoft.Extensions.Options;
using Rezerv.Application.Interfaces;
using Moq;
using Rezerv.Infrastructure.Services;
using Rezerv.Infrastructure.Settings;

namespace Rezerv.Tests;

public sealed class StripePaymentGatewayTests
{
    private const string WebhookSecret = "whsec_test_secret";

    [Fact]
    public async Task CreateCheckout_SendsStableIdempotencyKeyAndAttemptMetadata()
    {
        var handler = new RecordingHandler();
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(clientFactory => clientFactory.CreateClient("Stripe"))
            .Returns(new HttpClient(handler));
        var gateway = new StripePaymentGateway(
            Options.Create(new PaymentSettings { SecretKey = "sk_test" }), factory.Object);
        var attemptId = Guid.NewGuid();
        var bookingId = Guid.NewGuid();

        var result = await gateway.CreateCheckoutAsync(new PaymentCheckoutRequest(
            attemptId, bookingId, 50, "usd", "https://ok.test", "https://cancel.test",
            "stable-attempt-key"));

        Assert.Equal("stable-attempt-key", handler.IdempotencyKey);
        Assert.Contains($"metadata%5BpaymentAttemptId%5D={attemptId}", handler.FormBody);
        Assert.Contains($"metadata%5BbookingId%5D={bookingId}", handler.FormBody);
        Assert.Equal("cs_test", result.CheckoutSessionId);
        Assert.Equal("pi_test", result.PaymentIntentId);
    }

    [Fact]
    public async Task VerifyCheckoutIsPaid_RetrievesAndMatchesStripeSessionState()
    {
        var handler = new StaticResponseHandler(
            "{\"id\":\"cs_test\",\"payment_status\":\"paid\",\"payment_intent\":\"pi_test\",\"amount_total\":5000,\"currency\":\"usd\"}");
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(clientFactory => clientFactory.CreateClient("Stripe"))
            .Returns(new HttpClient(handler));
        var gateway = new StripePaymentGateway(
            Options.Create(new PaymentSettings { SecretKey = "sk_test" }), factory.Object);

        var verified = await gateway.VerifyCheckoutIsPaidAsync(
            new PaidCheckoutVerificationRequest("cs_test", "pi_test", 5000, "usd"));

        Assert.True(verified);
        Assert.Equal(HttpMethod.Get, handler.Method);
        Assert.Equal("/v1/checkout/sessions/cs_test", handler.Path);
    }

    [Fact]
    public async Task VerifyCheckoutIsPaid_RejectsMismatchedProviderState()
    {
        var handler = new StaticResponseHandler(
            "{\"id\":\"cs_other\",\"payment_status\":\"unpaid\",\"payment_intent\":\"pi_other\",\"amount_total\":1,\"currency\":\"eur\"}");
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(clientFactory => clientFactory.CreateClient("Stripe"))
            .Returns(new HttpClient(handler));
        var gateway = new StripePaymentGateway(
            Options.Create(new PaymentSettings { SecretKey = "sk_test" }), factory.Object);

        var verified = await gateway.VerifyCheckoutIsPaidAsync(
            new PaidCheckoutVerificationRequest("cs_test", "pi_test", 5000, "usd"));

        Assert.False(verified);
    }

    [Fact]
    public void VerifyWebhook_AcceptsMatchingSignatureAmongMultipleV1Values()
    {
        var payload = "{\"id\":\"evt_test\"}";
        var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var validSignature = CreateSignature(payload, timestamp);
        var gateway = CreateGateway(WebhookSecret);

        var isValid = gateway.VerifyWebhook(
            payload,
            $"t={timestamp},v1=invalid,v1={validSignature}");

        Assert.True(isValid);
    }

    [Fact]
    public void VerifyWebhook_RejectsTamperedPayload()
    {
        var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var signature = CreateSignature("original", timestamp);
        var gateway = CreateGateway(WebhookSecret);

        var isValid = gateway.VerifyWebhook(
            "modified",
            $"t={timestamp},v1={signature}");

        Assert.False(isValid);
    }

    [Fact]
    public void VerifyWebhook_RejectsExpiredTimestamp()
    {
        var payload = "{\"id\":\"evt_test\"}";
        var timestamp = DateTimeOffset.UtcNow.AddMinutes(-6).ToUnixTimeSeconds();
        var signature = CreateSignature(payload, timestamp);
        var gateway = CreateGateway(WebhookSecret);

        var isValid = gateway.VerifyWebhook(
            payload,
            $"t={timestamp},v1={signature}");

        Assert.False(isValid);
    }

    [Fact]
    public void VerifyWebhook_RejectsMissingSecret()
    {
        var gateway = CreateGateway(string.Empty);

        Assert.False(gateway.VerifyWebhook("payload", "t=1,v1=invalid"));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("t=bad,v1=invalid")]
    public void VerifyWebhook_RejectsMalformedSignature(string? signature)
    {
        var gateway = CreateGateway(WebhookSecret);

        Assert.False(gateway.VerifyWebhook("payload", signature));
    }

    private static StripePaymentGateway CreateGateway(string secret)
    {
        return new StripePaymentGateway(
            Options.Create(new PaymentSettings { WebhookSecret = secret }),
            Mock.Of<IHttpClientFactory>());
    }

    private static string CreateSignature(string payload, long timestamp)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(WebhookSecret));
        var signedPayload = Encoding.UTF8.GetBytes($"{timestamp}.{payload}");
        return Convert.ToHexString(hmac.ComputeHash(signedPayload))
            .ToLowerInvariant();
    }

    private sealed class RecordingHandler : HttpMessageHandler
    {
        public string? IdempotencyKey { get; private set; }
        public string FormBody { get; private set; } = string.Empty;

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            IdempotencyKey = request.Headers.GetValues("Idempotency-Key").Single();
            FormBody = await request.Content!.ReadAsStringAsync(cancellationToken);
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(
                    "{\"id\":\"cs_test\",\"url\":\"https://checkout.test/session\",\"payment_intent\":\"pi_test\"}")
            };
        }
    }

    private sealed class StaticResponseHandler(string body) : HttpMessageHandler
    {
        public HttpMethod? Method { get; private set; }
        public string? Path { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            Method = request.Method;
            Path = request.RequestUri?.AbsolutePath;
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(body)
            });
        }
    }
}
