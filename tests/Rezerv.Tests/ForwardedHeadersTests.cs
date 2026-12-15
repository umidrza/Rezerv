using System.Net;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Rezerv.Tests;

public sealed class ForwardedHeadersTests
{
    [Theory]
    [InlineData("172.30.0.20", "https")]
    [InlineData("172.30.0.21", "http")]
    public async Task ForwardedProtocol_IsUsedOnlyForKnownProxy(
        string remoteAddress,
        string expectedScheme)
    {
        var trustedProxy = IPAddress.Parse("172.30.0.20");
        var options = new ForwardedHeadersOptions
        {
            ForwardedHeaders = ForwardedHeaders.XForwardedProto,
            ForwardLimit = 1
        };
        options.KnownProxies.Clear();
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Add(trustedProxy);

        var middleware = new ForwardedHeadersMiddleware(
            context => Task.CompletedTask,
            NullLoggerFactory.Instance,
            Options.Create(options));
        var context = new DefaultHttpContext();
        context.Request.Scheme = "http";
        context.Request.Headers["X-Forwarded-Proto"] = "https";
        context.Connection.RemoteIpAddress = IPAddress.Parse(remoteAddress);

        await middleware.Invoke(context);

        Assert.Equal(expectedScheme, context.Request.Scheme);
    }
}
