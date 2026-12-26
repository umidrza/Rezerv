using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Moq;
using Rezerv.API.Controllers;
using Rezerv.Application.DTOs.Auth;
using Rezerv.Application.Interfaces;
using Rezerv.Infrastructure.Settings;
using Rezerv.Infrastructure.Identity;

namespace Rezerv.Tests;

public sealed class AuthCookieTests
{
    [Theory]
    [InlineData(false, false)]
    [InlineData(true, true)]
    public async Task Login_SetsPersistentCookieOnlyWhenRememberMeIsSelected(
        bool rememberMe,
        bool expectExpires)
    {
        var authService = new Mock<IAuthService>();
        authService.Setup(service => service.LoginAsync(
                It.IsAny<LoginDto>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new AuthResponseDto(
                new AuthUserDto(Guid.NewGuid(), "user@example.test", "Test User", []),
                "test-jwt"));
        var environment = new Mock<IHostEnvironment>();
        environment.SetupGet(host => host.EnvironmentName).Returns("Production");
        var controller = new AuthController(
            authService.Object,
            Options.Create(new JwtSettings { ExpirationInMinutes = 30 }),
            environment.Object,
            IdentityTestDoubles.CreateUserManager().Object);
        var httpContext = new DefaultHttpContext();
        httpContext.Request.Scheme = "https";
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = httpContext
        };

        await controller.Login(
            new LoginDto
            {
                Email = "user@example.test",
                Password = "password",
                RememberMe = rememberMe
            },
            CancellationToken.None);

        var cookie = httpContext.Response.Headers["Set-Cookie"].ToString();
        Assert.Equal(expectExpires,
            cookie.Contains("expires=", StringComparison.OrdinalIgnoreCase));
    }

    [Theory]
    [InlineData("Development", "http", false)]
    [InlineData("Development", "https", true)]
    [InlineData("Production", "http", true)]
    public async Task Login_SetsCookieSecurityForEnvironmentAndRequestScheme(
        string environmentName,
        string scheme,
        bool expectedSecure)
    {
        var authService = new Mock<IAuthService>();
        authService.Setup(service => service.LoginAsync(
                It.IsAny<LoginDto>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new AuthResponseDto(
                new AuthUserDto(Guid.NewGuid(), "user@example.test", "Test User", []),
                "test-jwt"));
        var environment = new Mock<IHostEnvironment>();
        environment.SetupGet(host => host.EnvironmentName).Returns(environmentName);
        var controller = new AuthController(
            authService.Object,
            Options.Create(new JwtSettings { ExpirationInMinutes = 30 }),
            environment.Object,
            IdentityTestDoubles.CreateUserManager().Object);
        var httpContext = new DefaultHttpContext();
        httpContext.Request.Scheme = scheme;
        httpContext.Request.Host = new HostString("rezerv.test");
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = httpContext
        };

        await controller.Login(
            new LoginDto { Email = "user@example.test", Password = "password" },
            CancellationToken.None);

        var cookie = httpContext.Response.Headers["Set-Cookie"].ToString();
        Assert.False(string.IsNullOrWhiteSpace(cookie));
        Assert.Contains("httponly", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=lax", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("path=/api", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Equal(expectedSecure,
            cookie.Contains("; secure", StringComparison.OrdinalIgnoreCase));
    }
}
