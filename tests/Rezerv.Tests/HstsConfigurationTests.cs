using FluentAssertions;
using Microsoft.AspNetCore.HttpsPolicy;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Rezerv.API.Settings;

namespace Rezerv.Tests;

public sealed class HstsConfigurationTests
{
    [Fact]
    public void Configure_UsesSecureProductionPolicy()
    {
        var options = new HstsOptions();

        HstsConfiguration.Configure(options);

        options.MaxAge.Should().Be(TimeSpan.FromDays(365));
        options.IncludeSubDomains.Should().BeTrue();
        options.Preload.Should().BeTrue();
    }

    [Theory]
    [InlineData("Production", true)]
    [InlineData("Testing", true)]
    [InlineData("Development", false)]
    [InlineData("Staging", true)]
    public void ShouldUseHsts_OnlyDisablesDevelopment(
        string environmentName,
        bool expected)
    {
        var environment = new TestHostEnvironment(environmentName);

        HstsConfiguration.ShouldUseHsts(environment).Should().Be(expected);
    }

    [Fact]
    public async Task HstsMiddleware_AddsHeaderOnlyForHttps()
    {
        var options = new HstsOptions();
        HstsConfiguration.Configure(options);
        var middleware = new HstsMiddleware(
            _ => Task.CompletedTask,
            Microsoft.Extensions.Options.Options.Create(options),
            Microsoft.Extensions.Logging.Abstractions.NullLoggerFactory.Instance);

        var httpsContext = new Microsoft.AspNetCore.Http.DefaultHttpContext();
        httpsContext.Request.Scheme = "https";
        await middleware.Invoke(httpsContext);

        httpsContext.Response.Headers["Strict-Transport-Security"]
            .ToString()
            .Should().Be("max-age=31536000; includeSubDomains; preload");

        var httpContext = new Microsoft.AspNetCore.Http.DefaultHttpContext();
        httpContext.Request.Scheme = "http";
        await middleware.Invoke(httpContext);

        httpContext.Response.Headers.ContainsKey("Strict-Transport-Security")
            .Should().BeFalse();
    }

    private sealed class TestHostEnvironment(string environmentName) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;
        public string ApplicationName { get; set; } = "Rezerv.Tests";
        public string ContentRootPath { get; set; } = Directory.GetCurrentDirectory();
        public IFileProvider ContentRootFileProvider { get; set; } =
            new NullFileProvider();
    }
}
