using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Globalization;
using FluentAssertions;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Rezerv.Infrastructure.Identity;
using Rezerv.IntegrationTests.Infrastructure;

namespace Rezerv.IntegrationTests;

[Collection(PostgreSqlCollection.Name)]
public sealed class AuthenticationEndpointTests : ApiIntegrationTestBase
{
    public AuthenticationEndpointTests(PostgreSqlFixture postgres)
        : base(postgres)
    {
    }

    [Fact]
    public async Task Register_ReturnsCustomerAndSignedJwtCookieUsableByCurrentUserEndpoint()
    {
        var session = await RegisterCustomerAsync();

        session.User.Email.Should().EndWith("@rezerv.test");
        session.User.Roles.Should().Contain("Customer");

        var principal = ValidateToken(session);
        principal.FindFirst(JwtRegisteredClaimNames.Sub)!.Value
            .Should().Be(session.User.Id.ToString());
        principal.FindFirst(JwtRegisteredClaimNames.Email)!.Value
            .Should().Be(session.User.Email);
        principal.IsInRole("Customer").Should().BeTrue();

        var response = await session.Client.GetAsync("/api/auth/me");
        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var currentUser = await ReadJsonAsync<Rezerv.Application.DTOs.Auth.AuthUserDto>(response);
        currentUser.Id.Should().Be(session.User.Id);
        currentUser.Email.Should().Be(session.User.Email);
    }

    [Fact]
    public async Task AuthenticationCookie_IsSecureHttpOnlyAndPersistsAcrossRequests()
    {
        var email = $"cookie-{Guid.NewGuid():N}@rezerv.test";
        var registrationResponse = await Client.PostAsJsonAsync("/api/auth/register", new
        {
            FullName = "Cookie Customer",
            Email = email,
            Password = "Customer!Test123"
        });
        registrationResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        registrationResponse.Headers.Contains("Set-Cookie").Should().BeFalse();
        await MarkEmailConfirmedAsync(email);

        var login = await LoginAsync(email, "Customer!Test123");
        var normalizedCookie = login.SetCookieHeader.ToLowerInvariant();
        normalizedCookie.Should().Contain("rezerv.auth=");
        normalizedCookie.Should().Contain("secure");
        normalizedCookie.Should().Contain("httponly");
        normalizedCookie.Should().Contain("samesite=lax");
        normalizedCookie.Should().Contain("path=/api");

        var token = login.Cookie[(login.Cookie.IndexOf('=') + 1)..];
        var jwtExpiration = new JwtSecurityTokenHandler().ReadJwtToken(token).ValidTo;
        var expiresValue = login.SetCookieHeader.Split(';')
            .Single(part => part.TrimStart().StartsWith(
                "expires=", StringComparison.OrdinalIgnoreCase))
            .Trim()[8..].Trim();
        var cookieExpiration = DateTimeOffset.Parse(
            expiresValue,
            CultureInfo.InvariantCulture,
            DateTimeStyles.AssumeUniversal);
        Math.Abs((cookieExpiration.UtcDateTime - jwtExpiration).TotalSeconds)
            .Should().BeLessThan(2);

        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/auth/me");
        request.Headers.TryAddWithoutValidation("Cookie", login.Cookie);
        var currentUserResponse = await Client.SendAsync(request);

        currentUserResponse.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Login_RejectsUnconfirmedEmailAndSucceedsAfterConfirmation()
    {
        var email = $"confirmation-{Guid.NewGuid():N}@rezerv.test";
        var registration = await Client.PostAsJsonAsync("/api/auth/register", new
        {
            FullName = "Confirmation Customer",
            Email = email,
            Password = "Customer!Test123"
        });
        registration.StatusCode.Should().Be(HttpStatusCode.OK);

        var unconfirmedLogin = await Client.PostAsJsonAsync("/api/auth/login", new
        {
            Email = email,
            Password = "Customer!Test123"
        });
        unconfirmedLogin.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        await MarkEmailConfirmedAsync(email);

        var confirmedLogin = await Client.PostAsJsonAsync("/api/auth/login", new
        {
            Email = email,
            Password = "Customer!Test123"
        });
        confirmedLogin.StatusCode.Should().Be(HttpStatusCode.OK);
        confirmedLogin.Headers.Contains("Set-Cookie").Should().BeTrue();
    }

    [Fact]
    public async Task VerifyEmail_RejectsInvalidReusedAndOtherUsersTokens()
    {
        var firstEmail = $"verify-first-{Guid.NewGuid():N}@rezerv.test";
        var secondEmail = $"verify-second-{Guid.NewGuid():N}@rezerv.test";
        (await Client.PostAsJsonAsync("/api/auth/register", new
        {
            FullName = "First Verification Customer",
            Email = firstEmail,
            Password = "Customer!Test123"
        })).StatusCode.Should().Be(HttpStatusCode.OK);
        (await Client.PostAsJsonAsync("/api/auth/register", new
        {
            FullName = "Second Verification Customer",
            Email = secondEmail,
            Password = "Customer!Test123"
        })).StatusCode.Should().Be(HttpStatusCode.OK);

        var token = await GenerateEmailConfirmationTokenAsync(firstEmail);

        var invalid = await Client.PostAsJsonAsync("/api/auth/verify-email", new
        {
            Email = firstEmail,
            Token = token + "tampered"
        });
        invalid.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var crossAccount = await Client.PostAsJsonAsync("/api/auth/verify-email", new
        {
            Email = secondEmail,
            Token = token
        });
        crossAccount.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var success = await Client.PostAsJsonAsync("/api/auth/verify-email", new
        {
            Email = firstEmail,
            Token = token
        });
        success.StatusCode.Should().Be(HttpStatusCode.OK);

        var reused = await Client.PostAsJsonAsync("/api/auth/verify-email", new
        {
            Email = firstEmail,
            Token = token
        });
        reused.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    private async Task<string> GenerateEmailConfirmationTokenAsync(string email)
    {
        await using var scope = Services.CreateAsyncScope();
        var userManager = scope.ServiceProvider
            .GetRequiredService<UserManager<ApplicationUser>>();
        var user = await userManager.FindByEmailAsync(email);
        return await userManager.GenerateEmailConfirmationTokenAsync(user!);
    }

    [Fact]
    public async Task Register_DoesNotIssueAuthenticationCookieBeforeEmailConfirmation()
    {
        var response = await Client.PostAsJsonAsync("/api/auth/register", new
        {
            FullName = "Unconfirmed Customer",
            Email = $"unconfirmed-{Guid.NewGuid():N}@rezerv.test",
            Password = "Customer!Test123"
        });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        response.Headers.Contains("Set-Cookie").Should().BeFalse();
    }

    [Fact]
    public async Task Cors_PreflightAllowsConfiguredOriginAndCredentials()
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Options, "/api/auth/login");
        request.Headers.TryAddWithoutValidation(
            "Access-Control-Request-Method", "POST");
        request.Headers.TryAddWithoutValidation(
            "Access-Control-Request-Headers", "content-type");

        var response = await Client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
        response.Headers.GetValues("Access-Control-Allow-Origin")
            .Should().ContainSingle().Which.Should().Be("https://localhost");
        response.Headers.GetValues("Access-Control-Allow-Credentials")
            .Should().ContainSingle().Which.Should().Be("true");
    }

    [Fact]
    public async Task HttpsResponses_IncludeHstsOutsideDevelopment()
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            "https://integration.test/");
        var response = await Client.SendAsync(request);

        response.Headers.GetValues("Strict-Transport-Security")
            .Should().ContainSingle()
            .Which.Should().Be("max-age=31536000; includeSubDomains; preload");
    }

    [Fact]
    public async Task HttpResponses_DoNotIncludeHsts()
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            "http://integration.test/");
        var response = await Client.SendAsync(request);

        response.Headers.Contains("Strict-Transport-Security")
            .Should().BeFalse();
    }

    [Fact]
    public async Task Login_ReturnsValidJwtForRegisteredCustomer()
    {
        var registration = await RegisterCustomerAsync();

        var login = await LoginAsync(registration.User.Email, "Customer!Test123");

        login.User.Id.Should().Be(registration.User.Id);
        ValidateToken(login)
            .FindFirst(JwtRegisteredClaimNames.Sub)!.Value
            .Should().Be(registration.User.Id.ToString());
    }

    [Fact]
    public async Task Login_RejectsInvalidCredentialsAndCurrentUserRejectsAnonymousRequest()
    {
        var registration = await RegisterCustomerAsync();
        var invalidLogin = await Client.PostAsJsonAsync("/api/auth/login", new
        {
            Email = registration.User.Email,
            Password = "incorrect-password"
        });
        var anonymousCurrentUser = await Client.GetAsync("/api/auth/me");

        invalidLogin.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        anonymousCurrentUser.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        invalidLogin.Content.Headers.ContentType?.MediaType
            .Should().Be("application/problem+json");
        anonymousCurrentUser.Content.Headers.ContentType?.MediaType
            .Should().Be("application/json");
    }

    [Fact]
    public async Task StateChangingAuthRequest_RejectsDisallowedOrigin()
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            "/api/auth/register");
        request.Headers.TryAddWithoutValidation(
            "Origin",
            "https://evil.example.com");
        request.Content = JsonContent.Create(new
        {
            FullName = "Blocked Customer",
            Email = $"blocked-{Guid.NewGuid():N}@rezerv.test",
            Password = "Customer!Test123"
        });

        var response = await Client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        response.Content.Headers.ContentType?.MediaType
            .Should().Be("application/json");
    }
}
