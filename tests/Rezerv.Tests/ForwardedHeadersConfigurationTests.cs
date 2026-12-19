using System.Net;
using FluentAssertions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Rezerv.API.Settings;

namespace Rezerv.Tests;

public sealed class ForwardedHeadersConfigurationTests
{
    [Fact]
    public async Task Configure_TrustsConfiguredProxyAndIgnoresForwardedHost()
    {
        var options = CreateOptions("192.0.2.10");
        var context = CreateContext("192.0.2.10");
        context.Request.Headers["X-Forwarded-Proto"] = "https";
        context.Request.Headers["X-Forwarded-Host"] = "attacker.example.test";

        await CreateMiddleware(options).Invoke(context);

        context.Request.IsHttps.Should().BeTrue();
        context.Request.Host.Value.Should().Be("internal.example.test");
    }

    [Fact]
    public async Task Configure_IgnoresForwardedProtoFromUntrustedProxy()
    {
        var options = CreateOptions("192.0.2.10");
        var context = CreateContext("198.51.100.20");
        context.Request.Headers["X-Forwarded-Proto"] = "https";

        await CreateMiddleware(options).Invoke(context);

        context.Request.IsHttps.Should().BeFalse();
    }

    [Fact]
    public void Configure_RejectsInvalidConfiguredProxyAddress()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ForwardedHeaders:KnownProxies:0"] = "not-an-ip"
            })
            .Build();

        var action = () => ForwardedHeadersConfiguration.Configure(
            new ForwardedHeadersOptions(), configuration);

        action.Should().Throw<InvalidOperationException>()
            .WithMessage("*invalid IP address*");
    }

    private static ForwardedHeadersOptions CreateOptions(string proxyAddress)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ForwardedHeaders:KnownProxies:0"] = proxyAddress
            })
            .Build();
        var options = new ForwardedHeadersOptions();
        ForwardedHeadersConfiguration.Configure(options, configuration);
        return options;
    }

    private static ForwardedHeadersMiddleware CreateMiddleware(
        ForwardedHeadersOptions options) =>
        new(_ => Task.CompletedTask, NullLoggerFactory.Instance, Options.Create(options));

    private static DefaultHttpContext CreateContext(string remoteAddress)
    {
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse(remoteAddress);
        context.Request.Scheme = "http";
        context.Request.Host = new HostString("internal.example.test");
        return context;
    }
}
