using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Rezerv.API.Middleware;
using Microsoft.Extensions.Options;
using Rezerv.API.Settings;

namespace Rezerv.Tests;

public sealed class OriginProtectionMiddlewareTests
{
    [Theory]
    [InlineData("POST")]
    [InlineData("PUT")]
    [InlineData("PATCH")]
    [InlineData("DELETE")]
    public async Task StateChangingRequest_AllowsConfiguredOrigin(string method)
    {
        var context = CreateContext(
            method,
            "https://app.example.com",
            "https://rezerv.example.com");
        var nextCalled = false;
        var middleware = new OriginProtectionMiddleware(
            _ =>
            {
                nextCalled = true;
                return Task.CompletedTask;
            },
            Options.Create(new OriginProtectionOptions
            {
                AllowedOrigins =
                [
                    "https://app.example.com",
                    "https://rezerv.example.com"
                ]
            }));

        await middleware.InvokeAsync(context);

        nextCalled.Should().BeTrue();
        context.Response.StatusCode.Should().Be(StatusCodes.Status200OK);
    }

    [Fact]
    public async Task StateChangingRequest_AllowsSameOrigin()
    {
        var context = CreateContext(
            "POST",
            "https://rezerv.example.com",
            "https://rezerv.example.com");
        var nextCalled = false;
        var middleware = new OriginProtectionMiddleware(
            _ =>
            {
                nextCalled = true;
                return Task.CompletedTask;
            },
            Options.Create(new OriginProtectionOptions
            {
                AllowedOrigins =
                [
                    "https://app.example.com",
                    "https://rezerv.example.com"
                ]
            }));

        await middleware.InvokeAsync(context);

        nextCalled.Should().BeTrue();
        context.Response.StatusCode.Should().Be(StatusCodes.Status200OK);
    }

    [Fact]
    public async Task StateChangingRequest_AllowsConfiguredCrossSubdomainOrigin()
    {
        var context = CreateContext(
            "POST",
            "https://admin.example.com",
            "https://rezerv.example.com");
        var nextCalled = false;
        var middleware = new OriginProtectionMiddleware(
            _ =>
            {
                nextCalled = true;
                return Task.CompletedTask;
            },
            Options.Create(new OriginProtectionOptions
            {
                AllowedOrigins = ["https://app.example.com", "https://admin.example.com"]
            }));

        await middleware.InvokeAsync(context);

        nextCalled.Should().BeTrue();
        context.Response.StatusCode.Should().Be(StatusCodes.Status200OK);
    }

    [Fact]
    public async Task StateChangingRequest_UsesRefererFallback()
    {
        var context = CreateContext(
            "PUT",
            null,
            "https://rezerv.example.com",
            "https://app.example.com/hotels/123");
        var nextCalled = false;
        var middleware = new OriginProtectionMiddleware(
            _ =>
            {
                nextCalled = true;
                return Task.CompletedTask;
            },
            Options.Create(new OriginProtectionOptions
            {
                AllowedOrigins = ["https://app.example.com"]
            }));

        await middleware.InvokeAsync(context);

        nextCalled.Should().BeTrue();
    }

    [Theory]
    [InlineData("https://evil.example.com")]
    [InlineData("null")]
    public async Task StateChangingRequest_RejectsDisallowedOrigin(string origin)
    {
        var context = CreateContext(
            "POST",
            origin,
            "https://rezerv.example.com");
        var nextCalled = false;
        var middleware = new OriginProtectionMiddleware(
            _ =>
            {
                nextCalled = true;
                return Task.CompletedTask;
            },
            Options.Create(new OriginProtectionOptions
            {
                AllowedOrigins = ["https://app.example.com"]
            }));

        await middleware.InvokeAsync(context);

        nextCalled.Should().BeFalse();
        context.Response.StatusCode.Should().Be(StatusCodes.Status403Forbidden);
    }

    [Fact]
    public async Task StateChangingRequest_RejectsMissingOriginAndReferer()
    {
        var context = CreateContext(
            "DELETE",
            null,
            "https://rezerv.example.com");
        var nextCalled = false;
        var middleware = new OriginProtectionMiddleware(
            _ =>
            {
                nextCalled = true;
                return Task.CompletedTask;
            },
            Options.Create(new OriginProtectionOptions
            {
                AllowedOrigins = ["https://app.example.com"]
            }));

        await middleware.InvokeAsync(context);

        nextCalled.Should().BeFalse();
        context.Response.StatusCode.Should().Be(StatusCodes.Status403Forbidden);
    }

    [Theory]
    [InlineData("GET")]
    [InlineData("HEAD")]
    [InlineData("OPTIONS")]
    public async Task SafeRequest_DoesNotRequireOrigin(string method)
    {
        var context = CreateContext(method, null, "https://rezerv.example.com");
        var nextCalled = false;
        var middleware = new OriginProtectionMiddleware(
            _ =>
            {
                nextCalled = true;
                return Task.CompletedTask;
            },
            Options.Create(new OriginProtectionOptions
            {
                AllowedOrigins = ["https://app.example.com"]
            }));

        await middleware.InvokeAsync(context);

        nextCalled.Should().BeTrue();
    }

    [Fact]
    public async Task StateChangingRequest_DoesNotUseHostAsOriginFallback()
    {
        var context = CreateContext(
            "POST",
            null,
            "https://app.example.com");
        var nextCalled = false;
        var middleware = new OriginProtectionMiddleware(
            _ =>
            {
                nextCalled = true;
                return Task.CompletedTask;
            },
            Options.Create(new OriginProtectionOptions
            {
                AllowedOrigins = ["https://app.example.com"]
            }));

        await middleware.InvokeAsync(context);

        nextCalled.Should().BeFalse();
        context.Response.StatusCode.Should().Be(StatusCodes.Status403Forbidden);
    }

    [Fact]
    public async Task StateChangingRequest_RejectsMultipleOriginValues()
    {
        var context = CreateContext(
            "POST",
            null,
            "https://rezerv.example.com");
        context.Request.Headers.Origin = new Microsoft.Extensions.Primitives.StringValues(
            ["https://app.example.com", "https://evil.example.com"]);
        var nextCalled = false;
        var middleware = new OriginProtectionMiddleware(
            _ =>
            {
                nextCalled = true;
                return Task.CompletedTask;
            },
            Options.Create(new OriginProtectionOptions
            {
                AllowedOrigins = ["https://app.example.com"]
            }));

        await middleware.InvokeAsync(context);

        nextCalled.Should().BeFalse();
        context.Response.StatusCode.Should().Be(StatusCodes.Status403Forbidden);
    }

    private static DefaultHttpContext CreateContext(
        string method,
        string? origin,
        string requestAuthority,
        string? referer = null)
    {
        var requestUri = new Uri(requestAuthority);
        var context = new DefaultHttpContext();
        context.Request.Method = method;
        context.Request.Scheme = requestUri.Scheme;
        context.Request.Host = new HostString(requestUri.Authority);
        context.Request.Path = "/api/test";

        if (origin is not null)
            context.Request.Headers.Origin = origin;

        if (referer is not null)
            context.Request.Headers.Referer = referer;

        context.Response.Body = new MemoryStream();
        return context;
    }
}
