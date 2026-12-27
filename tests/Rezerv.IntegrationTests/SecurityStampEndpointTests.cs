using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using FluentAssertions;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Rezerv.Infrastructure.Identity;
using Rezerv.IntegrationTests.Infrastructure;

namespace Rezerv.IntegrationTests;

[Collection(PostgreSqlCollection.Name)]
public sealed class SecurityStampEndpointTests(PostgreSqlFixture postgres)
    : ApiIntegrationTestBase(postgres)
{
    [Fact]
    public async Task Logout_InvalidatesPreviouslyIssuedJwt()
    {
        var session = await RegisterCustomerAsync();

        var logout = await session.Client.PostAsync("/api/auth/logout", null);
        logout.StatusCode.Should().Be(HttpStatusCode.NoContent);
        var clearedCookie = logout.Headers.GetValues("Set-Cookie").Single()
            .ToLowerInvariant();
        clearedCookie.Should().Contain("rezerv.auth=");
        clearedCookie.Should().Contain("path=/api");
        clearedCookie.Should().Contain("secure");
        clearedCookie.Should().Contain("httponly");
        clearedCookie.Should().Contain("samesite=lax");
        (clearedCookie.Contains("max-age=0") || clearedCookie.Contains("expires="))
            .Should().BeTrue();

        var me = await session.Client.GetAsync("/api/auth/me");
        me.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task PasswordReset_InvalidatesPreviouslyIssuedJwt()
    {
        var session = await RegisterCustomerAsync();
        var token = await GeneratePasswordResetTokenAsync(session.User.Email);

        var tampered = await session.Client.PostAsJsonAsync("/api/auth/reset-password", new
        {
            Email = session.User.Email,
            Token = token + "tampered",
            NewPassword = "ResetPassword123!"
        });
        tampered.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var reset = await session.Client.PostAsJsonAsync("/api/auth/reset-password", new
        {
            Email = session.User.Email,
            Token = token,
            NewPassword = "ResetPassword123!"
        });
        reset.StatusCode.Should().Be(HttpStatusCode.OK);

        var reused = await session.Client.PostAsJsonAsync("/api/auth/reset-password", new
        {
            Email = session.User.Email,
            Token = token,
            NewPassword = "AnotherPassword123!"
        });
        reused.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var me = await session.Client.GetAsync("/api/auth/me");
        me.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        var newLogin = await LoginAsync(
            session.User.Email,
            "ResetPassword123!");
        var newMe = await newLogin.Client.GetAsync("/api/auth/me");
        newMe.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task RoleChange_InvalidatesOldJwtAndNewLoginHasCurrentRoles()
    {
        var admin = await LoginAdminAsync();
        var customer = await RegisterCustomerAsync();
        var hotel = await CreateHotelAsync(admin.Client);

        var assign = await admin.Client.PostAsJsonAsync(
            "/api/hotelmanagers/assign",
            new { UserId = customer.User.Id, HotelId = hotel.Id });
        assign.StatusCode.Should().Be(HttpStatusCode.OK);

        var oldMe = await customer.Client.GetAsync("/api/auth/me");
        oldMe.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        var newLogin = await LoginAsync(customer.User.Email, "Customer!Test123");
        newLogin.User.Roles.Should().Contain("HotelManager");
        newLogin.User.Roles.Should().NotContain("Customer");
        var newMe = await newLogin.Client.GetAsync("/api/auth/me");
        newMe.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task DeletedUser_InvalidatesPreviouslyIssuedJwt()
    {
        var session = await RegisterCustomerAsync();
        await using var scope = Services.CreateAsyncScope();
        var userManager = scope.ServiceProvider
            .GetRequiredService<UserManager<ApplicationUser>>();
        var user = await userManager.FindByEmailAsync(session.User.Email);
        (await userManager.DeleteAsync(user!)).Succeeded.Should().BeTrue();

        var me = await session.Client.GetAsync("/api/auth/me");
        me.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task MissingOrMalformedSecurityStampClaim_IsRejected()
    {
        var session = await RegisterCustomerAsync();
        var user = await FindUserAsync(session.User.Email);

        var missingStampToken = CreateSignedToken(
            user,
            user.SecurityStamp!,
            includeStamp: false,
            duplicateStamp: false);
        var missingStampClient = CreateClient($"rezerv.auth={missingStampToken}");
        (await missingStampClient.GetAsync("/api/auth/me"))
            .StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        var duplicateStampToken = CreateSignedToken(
            user,
            user.SecurityStamp!,
            includeStamp: true,
            duplicateStamp: true);
        var duplicateStampClient = CreateClient($"rezerv.auth={duplicateStampToken}");
        (await duplicateStampClient.GetAsync("/api/auth/me"))
            .StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task SignedTokenWithAdminRoleClaim_DoesNotOverrideDatabaseRoles()
    {
        var session = await RegisterCustomerAsync();
        var user = await FindUserAsync(session.User.Email);
        var tokenValue = session.Cookie[(session.Cookie.IndexOf('=') + 1)..];
        var sessionId = new JwtSecurityTokenHandler()
            .ReadJwtToken(tokenValue)
            .Id;
        var token = CreateSignedToken(
            user,
            user.SecurityStamp!,
            includeStamp: true,
            duplicateStamp: false,
            roleOverride: "Admin",
            sessionId: sessionId);
        var forgedRoleClient = CreateClient($"rezerv.auth={token}");

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            "/api/hotels");
        request.Content = JsonContent.Create(new
        {
            Name = "Unauthorized Hotel",
            Description = "Should not be created.",
            Address = "1 Test Road",
            City = "Test City",
            Country = "Test Country",
            StarRating = 4
        });
        var response = await forgedRoleClient.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task UnconfirmedUserCannotAccessProtectedEndpoint()
    {
        var email = $"unconfirmed-{Guid.NewGuid():N}@rezerv.test";
        var registration = await Client.PostAsJsonAsync("/api/auth/register", new
        {
            FullName = "Unconfirmed Customer",
            Email = email,
            Password = "Customer!Test123"
        });
        registration.StatusCode.Should().Be(HttpStatusCode.OK);

        var login = await Client.PostAsJsonAsync("/api/auth/login", new
        {
            Email = email,
            Password = "Customer!Test123"
        });
        login.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        (await Client.GetAsync("/api/auth/me"))
            .StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    private async Task<string> GeneratePasswordResetTokenAsync(string email)
    {
        await using var scope = Services.CreateAsyncScope();
        var userManager = scope.ServiceProvider
            .GetRequiredService<UserManager<ApplicationUser>>();
        var user = await userManager.FindByEmailAsync(email);
        return await userManager.GeneratePasswordResetTokenAsync(user!);
    }

    private async Task<ApplicationUser> FindUserAsync(string email)
    {
        await using var scope = Services.CreateAsyncScope();
        var userManager = scope.ServiceProvider
            .GetRequiredService<UserManager<ApplicationUser>>();
        return (await userManager.FindByEmailAsync(email))!;
    }

    private static string CreateSignedToken(
        ApplicationUser user,
        string securityStamp,
        bool includeStamp,
        bool duplicateStamp,
        string? roleOverride = null,
        string? sessionId = null)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email!),
            new(JwtRegisteredClaimNames.Name, user.FullName),
            new("role", roleOverride ?? "Customer")
        };
        if (includeStamp)
        {
            claims.Add(new Claim("security_stamp", securityStamp));
            if (duplicateStamp)
                claims.Add(new Claim("security_stamp", securityStamp));
        }
        if (sessionId is not null)
            claims.Add(new Claim(JwtRegisteredClaimNames.Jti, sessionId));

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(RezervApiFactory.JwtSecret)),
            SecurityAlgorithms.HmacSha256);

        return new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(
            issuer: RezervApiFactory.JwtIssuer,
            audience: RezervApiFactory.JwtAudience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(60),
            signingCredentials: credentials));
    }
}
