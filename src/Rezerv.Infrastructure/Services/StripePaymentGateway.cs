using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Rezerv.Application.Interfaces;
using Rezerv.Infrastructure.Settings;

namespace Rezerv.Infrastructure.Services;

public sealed class StripePaymentGateway(
    IOptions<PaymentSettings> options,
    IHttpClientFactory httpClientFactory,
    ILogger<StripePaymentGateway>? logger = null) : IPaymentGateway
{
    private readonly PaymentSettings _settings = options.Value;
    private readonly ILogger<StripePaymentGateway>? _logger = logger;

    public async Task<PaymentCheckoutResult> CreateCheckoutAsync(
        PaymentCheckoutRequest request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_settings.SecretKey))
            throw new InvalidOperationException("Payments:SecretKey is not configured.");

        var amount = (long)Math.Round(
            request.Amount * 100m,
            0,
            MidpointRounding.AwayFromZero);

        using var content = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["mode"] = "payment",
            ["metadata[bookingId]"] = request.BookingId.ToString(),
            ["metadata[paymentAttemptId]"] = request.AttemptId.ToString(),
            ["success_url"] = request.SuccessUrl,
            ["cancel_url"] = request.CancelUrl,
            ["line_items[0][quantity]"] = "1",
            ["line_items[0][price_data][currency]"] = request.Currency,
            ["line_items[0][price_data][unit_amount]"] = amount.ToString(CultureInfo.InvariantCulture),
            ["line_items[0][price_data][product_data][name]"] = "Rezerv hotel stay",
        });

        using var httpRequest = new HttpRequestMessage(
            HttpMethod.Post,
            "https://api.stripe.com/v1/checkout/sessions")
        {
            Content = content
        };
        httpRequest.Headers.Authorization =
            new AuthenticationHeaderValue(
                "Bearer",
                _settings.SecretKey);
        httpRequest.Headers.TryAddWithoutValidation(
            "Idempotency-Key",
            request.IdempotencyKey);

        using var client = httpClientFactory.CreateClient("Stripe");
        using var response = await SendAsync(
            client, httpRequest, "checkout_create", cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
            throw CreateProviderFailure("checkout_create", response, body);

        using var json = ParseProviderResponse(
            "checkout_create", response, body);
        var root = json.RootElement;
        var sessionId = root.GetProperty("id").GetString()
            ?? throw new InvalidOperationException("Stripe returned no checkout session ID.");
        var url = root.GetProperty("url").GetString()
            ?? throw new InvalidOperationException("Stripe returned no checkout URL.");
        var paymentIntent = root.TryGetProperty("payment_intent", out var paymentIntentElement)
            ? paymentIntentElement.GetString()
            : null;

        return new PaymentCheckoutResult(sessionId, paymentIntent, url);
    }

    public async Task<PaymentRefundResult> RefundAsync(
        string paymentIntentId,
        decimal amount,
        string currency,
        CancellationToken cancellationToken = default,
        string? idempotencyKey = null)
    {
        if (string.IsNullOrWhiteSpace(_settings.SecretKey))
            throw new InvalidOperationException("Payments:SecretKey is not configured.");

        var refundAmount = (long)Math.Round(
            amount * 100m,
            0,
            MidpointRounding.AwayFromZero);

        using var content = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["payment_intent"] = paymentIntentId,
            ["amount"] = refundAmount.ToString(CultureInfo.InvariantCulture)
        });
        using var httpRequest = new HttpRequestMessage(
            HttpMethod.Post,
            "https://api.stripe.com/v1/refunds")
        {
            Content = content
        };
        httpRequest.Headers.Authorization =
            new AuthenticationHeaderValue("Bearer", _settings.SecretKey);
        if (!string.IsNullOrWhiteSpace(idempotencyKey))
        {
            httpRequest.Headers.TryAddWithoutValidation(
                "Idempotency-Key",
                idempotencyKey);
        }

        using var client = httpClientFactory.CreateClient("Stripe");
        using var response = await SendAsync(
            client, httpRequest, "refund_create", cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        if (!response.IsSuccessStatusCode)
            throw CreateProviderFailure("refund_create", response, body);

        using var json = ParseProviderResponse(
            "refund_create", response, body);
        var refundId = json.RootElement.GetProperty("id").GetString()
            ?? throw new InvalidOperationException("Stripe returned no refund ID.");

        return new PaymentRefundResult(refundId, amount);
    }

    public async Task<bool> VerifyCheckoutIsPaidAsync(
        PaidCheckoutVerificationRequest request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_settings.SecretKey))
            throw new InvalidOperationException("Payments:SecretKey is not configured.");

        using var httpRequest = new HttpRequestMessage(
            HttpMethod.Get,
            $"https://api.stripe.com/v1/checkout/sessions/{Uri.EscapeDataString(request.CheckoutSessionId)}");
        httpRequest.Headers.Authorization =
            new AuthenticationHeaderValue("Bearer", _settings.SecretKey);

        using var client = httpClientFactory.CreateClient("Stripe");
        using var response = await SendAsync(
            client, httpRequest, "checkout_verify", cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        if (!response.IsSuccessStatusCode)
            throw CreateProviderFailure("checkout_verify", response, body);

        using var json = ParseProviderResponse(
            "checkout_verify", response, body);
        var root = json.RootElement;
        var sessionId = root.TryGetProperty("id", out var sessionIdElement)
            ? sessionIdElement.GetString()
            : null;
        var paymentStatus = root.TryGetProperty("payment_status", out var statusElement)
            ? statusElement.GetString()
            : null;
        var paymentIntent = root.TryGetProperty("payment_intent", out var intentElement)
            ? intentElement.ValueKind == JsonValueKind.String
                ? intentElement.GetString()
                : intentElement.ValueKind == JsonValueKind.Object &&
                  intentElement.TryGetProperty("id", out var nestedIntentId)
                    ? nestedIntentId.GetString()
                    : null
            : null;

        return string.Equals(sessionId, request.CheckoutSessionId, StringComparison.Ordinal) &&
               string.Equals(paymentStatus, "paid", StringComparison.Ordinal) &&
               string.Equals(paymentIntent, request.PaymentIntentId, StringComparison.Ordinal) &&
               root.TryGetProperty("amount_total", out var amountElement) &&
               amountElement.TryGetInt64(out var amountTotal) &&
               amountTotal == request.AmountTotal &&
               root.TryGetProperty("currency", out var currencyElement) &&
               string.Equals(
                   currencyElement.GetString(),
                   request.Currency,
                   StringComparison.OrdinalIgnoreCase);
    }

    public bool VerifyWebhook(string payload, string? signature)
    {
        if (string.IsNullOrWhiteSpace(_settings.WebhookSecret))
            return false;
        if (string.IsNullOrWhiteSpace(signature))
            return false;

        var timestamp = GetSignatureValues(signature, "t").FirstOrDefault();
        var expectedSignatures = GetSignatureValues(signature, "v1").ToArray();
        if (timestamp is null || expectedSignatures.Length == 0)
            return false;

        if (!long.TryParse(
                timestamp,
                NumberStyles.None,
                CultureInfo.InvariantCulture,
                out var unixTimestamp))
            return false;

        DateTimeOffset eventTime;
        try
        {
            eventTime = DateTimeOffset.FromUnixTimeSeconds(unixTimestamp);
        }
        catch (ArgumentOutOfRangeException)
        {
            return false;
        }

        if (Math.Abs((DateTimeOffset.UtcNow - eventTime).TotalMinutes) > 5)
            return false;

        using var hmac = new HMACSHA256(
            Encoding.UTF8.GetBytes(_settings.WebhookSecret));
        var signedPayload = Encoding.UTF8.GetBytes($"{timestamp}.{payload}");
        var actual = Encoding.ASCII.GetBytes(Convert.ToHexString(
            hmac.ComputeHash(signedPayload)).ToLowerInvariant());

        return expectedSignatures.Any(expected =>
            CryptographicOperations.FixedTimeEquals(
                actual,
                Encoding.ASCII.GetBytes(expected)));
    }

    private static IEnumerable<string> GetSignatureValues(
        string signature,
        string key)
    {
        return signature.Split(',')
            .Select(part => part.Split('=', 2))
            .Where(parts =>
                parts.Length == 2 &&
                parts[0].Trim() == key &&
                !string.IsNullOrWhiteSpace(parts[1]))
            .Select(parts => parts[1].Trim());
    }

    private async Task<HttpResponseMessage> SendAsync(
        HttpClient client,
        HttpRequestMessage request,
        string operation,
        CancellationToken cancellationToken)
    {
        try
        {
            return await client.SendAsync(request, cancellationToken);
        }
        catch (HttpRequestException exception)
        {
            var statusCode = exception.StatusCode;
            LogProviderFailure(operation, statusCode, null, null);
            throw new StripePaymentProviderException(
                operation, statusCode, null, null, "The payment provider request failed.");
        }
    }

    private JsonDocument ParseProviderResponse(
        string operation,
        HttpResponseMessage response,
        string body)
    {
        try
        {
            return JsonDocument.Parse(body);
        }
        catch (JsonException)
        {
            throw CreateProviderFailure(operation, response, body);
        }
    }

    private StripePaymentProviderException CreateProviderFailure(
        string operation,
        HttpResponseMessage response,
        string body)
    {
        var statusCode = response.StatusCode;
        var requestId = GetSafeRequestId(response);
        var errorCode = GetSafeProviderErrorCode(body);
        LogProviderFailure(operation, statusCode, requestId, errorCode);
        return new StripePaymentProviderException(
            operation,
            statusCode,
            requestId,
            errorCode,
            "The payment provider rejected or returned an invalid response.");
    }

    private void LogProviderFailure(
        string operation,
        HttpStatusCode? statusCode,
        string? requestId,
        string? errorCode)
    {
        _logger?.LogError(
            "Stripe operation {Operation} failed with HTTP status {HttpStatusCode}, " +
            "request ID {StripeRequestId}, and provider error code {StripeErrorCode}.",
            operation,
            statusCode is null ? "unavailable" : ((int)statusCode.Value).ToString(CultureInfo.InvariantCulture),
            requestId ?? "unavailable",
            errorCode ?? "unavailable");
    }

    private static string? GetSafeRequestId(HttpResponseMessage response)
    {
        if (!response.Headers.TryGetValues("Request-Id", out var values))
            return null;

        var requestId = values.FirstOrDefault();
        if (requestId is null ||
            !requestId.StartsWith("req_", StringComparison.Ordinal) ||
            requestId.Length is < 5 or > 68 ||
            !requestId[4..].All(character =>
                (character >= 'a' && character <= 'z') ||
                (character >= 'A' && character <= 'Z') ||
                (character >= '0' && character <= '9')))
            return null;

        return requestId;
    }

    private static string? GetSafeProviderErrorCode(string body)
    {
        try
        {
            using var json = JsonDocument.Parse(body);
            if (json.RootElement.ValueKind != JsonValueKind.Object ||
                !json.RootElement.TryGetProperty("error", out var error) ||
                error.ValueKind != JsonValueKind.Object ||
                !error.TryGetProperty("code", out var codeElement) ||
                codeElement.ValueKind != JsonValueKind.String)
                return null;

            var code = codeElement.GetString();
            if (string.IsNullOrEmpty(code) || code.Length > 64 ||
                code[0] is < 'a' or > 'z' ||
                code.Any(character => !(
                    (character >= 'a' && character <= 'z') ||
                    (character >= '0' && character <= '9') ||
                    character == '_')) ||
                code.Contains("secret", StringComparison.Ordinal) ||
                code.Contains("token", StringComparison.Ordinal) ||
                code.Contains("password", StringComparison.Ordinal) ||
                code.Contains("sk_", StringComparison.Ordinal) ||
                code.Contains("pk_", StringComparison.Ordinal) ||
                code.Contains("whsec", StringComparison.Ordinal) ||
                code.Contains("bearer", StringComparison.Ordinal))
                return null;

            return code;
        }
        catch (JsonException)
        {
            return null;
        }
    }
}

public sealed class StripePaymentProviderException : InvalidOperationException
{
    internal StripePaymentProviderException(
        string operation,
        HttpStatusCode? statusCode,
        string? requestId,
        string? providerErrorCode,
        string safeReason)
        : base(BuildMessage(operation, statusCode, requestId, providerErrorCode, safeReason))
    {
        Operation = operation;
        StatusCode = statusCode;
        RequestId = requestId;
        ProviderErrorCode = providerErrorCode;
    }

    public string Operation { get; }
    public HttpStatusCode? StatusCode { get; }
    public string? RequestId { get; }
    public string? ProviderErrorCode { get; }

    private static string BuildMessage(
        string operation,
        HttpStatusCode? statusCode,
        string? requestId,
        string? providerErrorCode,
        string safeReason)
    {
        var details = new List<string>();
        if (statusCode.HasValue)
            details.Add($"HTTP {(int)statusCode.Value}");
        if (requestId is not null)
            details.Add($"request {requestId}");
        if (providerErrorCode is not null)
            details.Add($"provider code {providerErrorCode}");
        return $"Stripe {operation} failed: {safeReason}" +
               (details.Count == 0 ? string.Empty : $" ({string.Join(", ", details)}).");
    }
}
