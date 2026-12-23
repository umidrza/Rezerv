using Microsoft.AspNetCore.HttpsPolicy;
using Microsoft.Extensions.Hosting;

namespace Rezerv.API.Settings;

public static class HstsConfiguration
{
    public static void Configure(HstsOptions options)
    {
        options.MaxAge = TimeSpan.FromDays(365);
        options.IncludeSubDomains = true;
        options.Preload = true;
    }

    public static bool ShouldUseHsts(IHostEnvironment environment) =>
        !environment.IsDevelopment();
}
