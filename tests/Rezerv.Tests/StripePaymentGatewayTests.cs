using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using Moq;
using Rezerv.Infrastructure.Services;
using Rezerv.Infrastructure.Settings;

namespace Rezerv.Tests;

public sealed class StripePaymentGatewayTests
{
    private const string WebhookSecret = "whsec_test_secret";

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
}
