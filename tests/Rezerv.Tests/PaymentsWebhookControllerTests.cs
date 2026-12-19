using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using Moq;
using Rezerv.API.Controllers;
using Rezerv.Application.Interfaces;
using Rezerv.Infrastructure.Services;
using Rezerv.Infrastructure.Settings;

namespace Rezerv.Tests;

public sealed class PaymentsWebhookControllerTests
{
    [Fact]
    public void Webhook_HasEndpointSpecificBodyAndRateLimits()
    {
        var method = typeof(PaymentsController).GetMethod(nameof(PaymentsController.Webhook))!;
        var sizeLimit = CustomAttributeData.GetCustomAttributes(method)
            .Single(attribute => attribute.AttributeType == typeof(RequestSizeLimitAttribute));
        var rateLimit = method.GetCustomAttribute<EnableRateLimitingAttribute>();

        Assert.Equal(
            (long)PaymentsController.MaxStripeWebhookBodyBytes,
            Convert.ToInt64(sizeLimit.ConstructorArguments[0].Value));
        Assert.Equal("StripeWebhook", rateLimit?.PolicyName);
    }

    [Fact]
    public async Task Webhook_RejectsOversizedContentLengthWithoutReadingBody()
    {
        var paymentService = new Mock<IPaymentService>();
        var body = new MemoryStream();
        var controller = CreateController(paymentService, body);
        controller.Request.ContentLength = PaymentsController.MaxStripeWebhookBodyBytes + 1L;

        var result = await controller.Webhook(CancellationToken.None);

        Assert.Equal(StatusCodes.Status413PayloadTooLarge, Assert.IsType<StatusCodeResult>(result).StatusCode);
        Assert.Equal(0, body.Position);
        paymentService.Verify(service => service.HandleWebhookAsync(
            It.IsAny<string>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Webhook_StopsReadingChunkedBodyAtLimitPlusOneByte()
    {
        var paymentService = new Mock<IPaymentService>();
        var bytes = new byte[PaymentsController.MaxStripeWebhookBodyBytes + 4096];
        var body = new MemoryStream(bytes);
        var controller = CreateController(paymentService, body);
        controller.Request.ContentLength = null;

        var result = await controller.Webhook(CancellationToken.None);

        Assert.Equal(StatusCodes.Status413PayloadTooLarge, Assert.IsType<StatusCodeResult>(result).StatusCode);
        Assert.Equal(PaymentsController.MaxStripeWebhookBodyBytes + 1L, body.Position);
        paymentService.Verify(service => service.HandleWebhookAsync(
            It.IsAny<string>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Webhook_ReturnsBadRequestForMalformedJson()
    {
        const string payload = "{malformed";
        var paymentService = new Mock<IPaymentService>();
        paymentService.Setup(service => service.HandleWebhookAsync(
                payload, "test-signature", It.IsAny<CancellationToken>()))
            .ThrowsAsync(new JsonException("Invalid payload."));
        var controller = CreateController(paymentService, new MemoryStream(Encoding.UTF8.GetBytes(payload)));
        controller.Request.Headers["Stripe-Signature"] = "test-signature";

        var result = await controller.Webhook(CancellationToken.None);

        Assert.IsType<BadRequestResult>(result);
        paymentService.Verify(service => service.HandleWebhookAsync(
            payload, "test-signature", It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Webhook_ReturnsUnauthorizedForInvalidSignature()
    {
        const string payload = "{}";
        var paymentService = new Mock<IPaymentService>();
        paymentService.Setup(service => service.HandleWebhookAsync(
                payload, "invalid-signature", It.IsAny<CancellationToken>()))
            .ThrowsAsync(new UnauthorizedAccessException("Invalid signature."));
        var controller = CreateController(paymentService, new MemoryStream(Encoding.UTF8.GetBytes(payload)));
        controller.Request.Headers["Stripe-Signature"] = "invalid-signature";

        var result = await controller.Webhook(CancellationToken.None);

        Assert.IsType<UnauthorizedResult>(result);
    }

    [Fact]
    public async Task Webhook_ForwardsLegitimateSignedPayloadAndReturnsSuccess()
    {
        const string payload = "{\"id\":\"evt_test\",\"type\":\"checkout.session.completed\"}";
        const string webhookSecret = "whsec_endpoint_test";
        var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(webhookSecret));
        var signatureValue = Convert.ToHexString(hmac.ComputeHash(
                Encoding.UTF8.GetBytes($"{timestamp}.{payload}")))
            .ToLowerInvariant();
        var signature = $"t={timestamp},v1={signatureValue}";
        var gateway = new StripePaymentGateway(
            Options.Create(new PaymentSettings { WebhookSecret = webhookSecret }),
            Mock.Of<IHttpClientFactory>());
        var paymentService = new Mock<IPaymentService>();
        paymentService.Setup(service => service.HandleWebhookAsync(
                It.IsAny<string>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()))
            .Callback<string, string?, CancellationToken>((forwardedPayload, forwardedSignature, _) =>
                Assert.True(gateway.VerifyWebhook(forwardedPayload, forwardedSignature)))
            .Returns(Task.CompletedTask);
        var controller = CreateController(paymentService, new MemoryStream(Encoding.UTF8.GetBytes(payload)));
        controller.Request.Headers["Stripe-Signature"] = signature;

        var result = await controller.Webhook(CancellationToken.None);

        Assert.IsType<OkResult>(result);
        paymentService.Verify(service => service.HandleWebhookAsync(
            payload, signature, It.IsAny<CancellationToken>()), Times.Once);
    }

    private static PaymentsController CreateController(
        Mock<IPaymentService> paymentService,
        Stream body)
    {
        var controller = new PaymentsController(paymentService.Object);
        var context = new DefaultHttpContext();
        context.Request.Body = body;
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = context
        };
        return controller;
    }
}
