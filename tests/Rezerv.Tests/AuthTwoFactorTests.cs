using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Moq;
using Rezerv.Application.DTOs.Auth;
using Rezerv.Application.Interfaces;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Services;
using Rezerv.Infrastructure.Settings;

namespace Rezerv.Tests;

public sealed class AuthTwoFactorTests
{
    [Fact]
    public async Task LoginRequiresASecondFactorAndConsumesTheChallengeOnce()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlite(connection)
            .Options;
        await using var context = new ApplicationDbContext(options);
        await context.Database.EnsureCreatedAsync();

        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = "guest@example.test",
            Email = "guest@example.test",
            FullName = "Test Guest",
            EmailConfirmed = true,
            PhoneNumber = "+15555550100",
            PhoneNumberConfirmed = true,
            TwoFactorEnabled = true
        };
        context.Users.Add(user);
        await context.SaveChangesAsync();

        var userManager = IdentityTestDoubles.CreateUserManager();
        userManager.Setup(manager => manager.FindByEmailAsync(user.Email))
            .ReturnsAsync(user);
        userManager.Setup(manager => manager.FindByIdAsync(user.Id.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(manager => manager.GenerateTwoFactorTokenAsync(
                user,
                TokenOptions.DefaultEmailProvider))
            .ReturnsAsync("123456");
        userManager.Setup(manager => manager.VerifyTwoFactorTokenAsync(
                user,
                TokenOptions.DefaultEmailProvider,
                "123456"))
            .ReturnsAsync(true);
        userManager.Setup(manager => manager.GetRolesAsync(user))
            .ReturnsAsync([]);
        var signInManager = IdentityTestDoubles.CreateSignInManager(userManager);
        signInManager.Setup(manager => manager.CheckPasswordSignInAsync(
                user,
                "correct-password",
                true))
            .ReturnsAsync(SignInResult.Success);
        var emailSender = new Mock<IEmailSender>();
        emailSender.Setup(sender => sender.SendAsync(
                user.Email,
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var service = new AuthService(
            userManager.Object,
            signInManager.Object,
            Options.Create(new JwtSettings
            {
                Secret = "unit-test-key-for-jwt-signature-32-bytes",
                Issuer = "https://rezerv.test",
                Audience = "https://rezerv.test",
                ExpirationInMinutes = 30
            }),
            context,
            Mock.Of<ISmsSender>(),
            emailSender.Object,
            Options.Create(new EmailSettings { Enabled = true }));

        var login = await service.LoginAsync(new LoginDto
        {
            Email = user.Email,
            Password = "correct-password",
            RememberMe = true
        });

        Assert.Null(login.Authentication);
        Assert.NotNull(login.ChallengeId);
        Assert.Equal(["email", "sms"], login.AvailableChannels);
        Assert.Empty(await context.UserSessions.ToListAsync());

        await service.SendTwoFactorCodeAsync(login.ChallengeId!.Value, "email");
        var authentication = await service.VerifyTwoFactorCodeAsync(
            login.ChallengeId.Value,
            "123456");

        Assert.True(authentication.RememberMe);
        Assert.Contains(
            new JwtSecurityTokenHandler().ReadJwtToken(authentication.Token).Claims,
            claim => claim.Type == JwtRegisteredClaimNames.Jti);
        Assert.Empty(await context.LoginChallenges.ToListAsync());
    }
}
