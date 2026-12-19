using System.Security.Cryptography;
using System.Text;
using System.Net;
using Microsoft.Extensions.Logging;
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

    [Theory]
    [InlineData("checkout_create")]
    [InlineData("refund_create")]
    [InlineData("checkout_verify")]
    public async Task ProviderFailures_ExposeOnlySanitizedDiagnostics(string operation)
    {
        const string sensitiveBody =
            "{\"error\":{\"code\":\"card_declined\",\"message\":" +
            "\"sk_live_rawsecret whsec_rawsecret Bearer payment-credential " +
            "customer@example.test pi_sensitive\"}}";
        var handler = new StaticResponseHandler(
            sensitiveBody, HttpStatusCode.PaymentRequired, "req_testABC123");
        var logger = new CapturingLogger<StripePaymentGateway>();
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(clientFactory => clientFactory.CreateClient("Stripe"))
            .Returns(new HttpClient(handler));
        var gateway = new StripePaymentGateway(
            Options.Create(new PaymentSettings
            {
                SecretKey = "sk_test_gateway_secret",
                WebhookSecret = "whsec_gateway_secret"
            }),
            factory.Object,
            logger);

        var exception = await Assert.ThrowsAsync<StripePaymentProviderException>(async () =>
        {
            switch (operation)
            {
                case "checkout_create":
                    await gateway.CreateCheckoutAsync(new PaymentCheckoutRequest(
                        Guid.NewGuid(), Guid.NewGuid(), 25, "usd",
                        "https://frontend.test/success", "https://frontend.test/cancel", "idem"));
                    break;
                case "refund_create":
                    await gateway.RefundAsync("pi_test", 25, "usd");
                    break;
                default:
                    await gateway.VerifyCheckoutIsPaidAsync(
                        new PaidCheckoutVerificationRequest("cs_test", "pi_test", 2500, "usd"));
                    break;
            }
        });

        Assert.Equal(operation, exception.Operation);
        Assert.Equal(HttpStatusCode.PaymentRequired, exception.StatusCode);
        Assert.Equal("req_testABC123", exception.RequestId);
        Assert.Equal("card_declined", exception.ProviderErrorCode);
        Assert.Contains("HTTP 402", exception.Message);
        Assert.Contains("req_testABC123", exception.Message);
        Assert.Contains("card_declined", exception.Message);
        Assert.DoesNotContain(sensitiveBody, exception.ToString(), StringComparison.Ordinal);
        Assert.DoesNotContain("sk_live_rawsecret", exception.ToString(), StringComparison.Ordinal);
        Assert.DoesNotContain("whsec_rawsecret", exception.ToString(), StringComparison.Ordinal);
        Assert.DoesNotContain("payment-credential", exception.ToString(), StringComparison.Ordinal);
        Assert.DoesNotContain("customer@example.test", exception.ToString(), StringComparison.Ordinal);
        Assert.DoesNotContain("pi_sensitive", exception.ToString(), StringComparison.Ordinal);
        Assert.DoesNotContain("sk_test_gateway_secret", string.Join("\n", logger.Messages), StringComparison.Ordinal);
        Assert.DoesNotContain("whsec_gateway_secret", string.Join("\n", logger.Messages), StringComparison.Ordinal);
        Assert.DoesNotContain(sensitiveBody, string.Join("\n", logger.Messages), StringComparison.Ordinal);
        Assert.Contains(logger.Messages, message =>
            message.Contains(operation, StringComparison.Ordinal) &&
            message.Contains("402", StringComparison.Ordinal) &&
            message.Contains("req_testABC123", StringComparison.Ordinal) &&
            message.Contains("card_declined", StringComparison.Ordinal));
    }

    [Fact]
    public async Task ProviderFailure_UnsafeErrorCodeIsOmittedFromDiagnostics()
    {
        var body = "{\"error\":{\"code\":\"sk_live_secret\",\"message\":\"private\"}}";
        var handler = new StaticResponseHandler(body, HttpStatusCode.BadRequest);
        var logger = new CapturingLogger<StripePaymentGateway>();
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(clientFactory => clientFactory.CreateClient("Stripe"))
            .Returns(new HttpClient(handler));
        var gateway = new StripePaymentGateway(
            Options.Create(new PaymentSettings { SecretKey = "sk_test" }),
            factory.Object,
            logger);

        var exception = await Assert.ThrowsAsync<StripePaymentProviderException>(() =>
            gateway.RefundAsync("pi_test", 10, "usd"));

        Assert.Null(exception.ProviderErrorCode);
        Assert.DoesNotContain("sk_live_secret", exception.ToString(), StringComparison.Ordinal);
        Assert.DoesNotContain("sk_live_secret", string.Join("\n", logger.Messages), StringComparison.Ordinal);
    }

    [Fact]
    public async Task MalformedSuccessfulResponse_DoesNotExposeRawBody()
    {
        const string sensitiveBody = "not-json sk_live_rawsecret customer@example.test";
        var handler = new StaticResponseHandler(sensitiveBody);
        var logger = new CapturingLogger<StripePaymentGateway>();
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(clientFactory => clientFactory.CreateClient("Stripe"))
            .Returns(new HttpClient(handler));
        var gateway = new StripePaymentGateway(
            Options.Create(new PaymentSettings { SecretKey = "sk_test" }),
            factory.Object,
            logger);

        var exception = await Assert.ThrowsAsync<StripePaymentProviderException>(() =>
            gateway.CreateCheckoutAsync(new PaymentCheckoutRequest(
                Guid.NewGuid(), Guid.NewGuid(), 10, "usd", "https://ok.test", "https://cancel.test", "idem")));

        Assert.DoesNotContain(sensitiveBody, exception.ToString(), StringComparison.Ordinal);
        Assert.DoesNotContain(sensitiveBody, string.Join("\n", logger.Messages), StringComparison.Ordinal);
    }

    [Fact]
    public async Task TransportFailure_DoesNotPropagateProviderExceptionDetails()
    {
        const string sensitiveDetail = "sk_live_transportsecret customer@example.test";
        var handler = new ThrowingHandler(new HttpRequestException(sensitiveDetail));
        var logger = new CapturingLogger<StripePaymentGateway>();
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(clientFactory => clientFactory.CreateClient("Stripe"))
            .Returns(new HttpClient(handler));
        var gateway = new StripePaymentGateway(
            Options.Create(new PaymentSettings { SecretKey = "sk_test" }),
            factory.Object,
            logger);

        var exception = await Assert.ThrowsAsync<StripePaymentProviderException>(() =>
            gateway.RefundAsync("pi_test", 10, "usd"));

        Assert.Equal("refund_create", exception.Operation);
        Assert.DoesNotContain(sensitiveDetail, exception.ToString(), StringComparison.Ordinal);
        Assert.DoesNotContain(sensitiveDetail, string.Join("\n", logger.Messages), StringComparison.Ordinal);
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

    private sealed class StaticResponseHandler(
        string body,
        HttpStatusCode statusCode = HttpStatusCode.OK,
        string? requestId = null) : HttpMessageHandler
    {
        public HttpMethod? Method { get; private set; }
        public string? Path { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            Method = request.Method;
            Path = request.RequestUri?.AbsolutePath;
            var response = new HttpResponseMessage(statusCode)
            {
                Content = new StringContent(body)
            };
            if (requestId is not null)
                response.Headers.TryAddWithoutValidation("Request-Id", requestId);
            return Task.FromResult(response);
        }
    }

    private sealed class ThrowingHandler(HttpRequestException exception) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken) => Task.FromException<HttpResponseMessage>(exception);
    }

    private sealed class CapturingLogger<T> : ILogger<T>
    {
        public List<string> Messages { get; } = [];

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(
            LogLevel logLevel,
            EventId eventId,
            TState state,
            Exception? exception,
            Func<TState, Exception?, string> formatter)
        {
            Messages.Add(formatter(state, exception));
            if (exception is not null)
                Messages.Add(exception.ToString());
        }
    }
}
