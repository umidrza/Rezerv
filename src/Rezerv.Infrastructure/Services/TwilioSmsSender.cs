using System.Net.Http.Headers;
using System.Text;
using Microsoft.Extensions.Options;
using Rezerv.Application.Interfaces;
using Rezerv.Infrastructure.Settings;

namespace Rezerv.Infrastructure.Services;

public sealed class TwilioSmsSender(
    IHttpClientFactory httpClientFactory,
    IOptions<TwilioSettings> options) : ISmsSender
{
    private readonly TwilioSettings _settings = options.Value;

    public async Task SendAsync(
        string phoneNumber,
        string message,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_settings.AccountSid) ||
            string.IsNullOrWhiteSpace(_settings.AuthToken) ||
            string.IsNullOrWhiteSpace(_settings.FromNumber))
        {
            throw new InvalidOperationException(
                "SMS verification is not configured. Configure Twilio:AccountSid, Twilio:AuthToken, and Twilio:FromNumber.");
        }

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            $"https://api.twilio.com/2010-04-01/Accounts/{Uri.EscapeDataString(_settings.AccountSid)}/Messages.json")
        {
            Content = new FormUrlEncodedContent(
            [
                new KeyValuePair<string, string>("To", phoneNumber),
                new KeyValuePair<string, string>("From", _settings.FromNumber),
                new KeyValuePair<string, string>("Body", message)
            ])
        };
        var credentials = Convert.ToBase64String(
            Encoding.UTF8.GetBytes($"{_settings.AccountSid}:{_settings.AuthToken}"));
        request.Headers.Authorization = new AuthenticationHeaderValue(
            "Basic",
            credentials);

        using var response = await httpClientFactory
            .CreateClient("Twilio")
            .SendAsync(request, cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            throw new InvalidOperationException(
                $"SMS verification delivery failed with HTTP {(int)response.StatusCode}.");
        }
    }
}
