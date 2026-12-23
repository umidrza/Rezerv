namespace Rezerv.API.Settings;

public static class HostConfiguration
{
    public static void ValidateProductionAllowedHosts(IConfiguration configuration)
    {
        var allowedHosts = configuration["AllowedHosts"]?
            .Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries) ?? [];

        if (allowedHosts.Length == 0)
        {
            throw new InvalidOperationException(
                "AllowedHosts must contain explicit host names in production.");
        }

        foreach (var host in allowedHosts)
        {
            if (host.Contains('*') ||
                host.Any(char.IsWhiteSpace) ||
                host.Contains('/') ||
                host.Contains('?') ||
                host.Contains('#'))
            {
                throw new InvalidOperationException(
                    "AllowedHosts must contain explicit host names in production.");
            }
        }
    }
}
