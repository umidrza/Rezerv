namespace Rezerv.Infrastructure.Settings;

public sealed class PaymentSettings
{
    public const string SectionName = "Payments";

    public string Provider { get; set; } = "Stripe";
    public string SecretKey { get; set; } = string.Empty;
    public string WebhookSecret { get; set; } = string.Empty;
    public string Currency { get; set; } = "usd";
}
