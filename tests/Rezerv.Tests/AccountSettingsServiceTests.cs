using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Moq;
using Rezerv.Application.DTOs.AccountSettings;
using Rezerv.Application.Interfaces;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Services;

namespace Rezerv.Tests;

public sealed class AccountSettingsServiceTests
{
    [Fact]
    public async Task UpdatePreferences_SavesSupportedLanguageAndUsdCurrency()
    {
        await using var connection = await CreateOpenConnectionAsync();
        await using var context = await CreateContextAsync(connection);
        var user = CreateUser();
        var userManager = IdentityTestDoubles.CreateUserManager();
        userManager.Setup(manager => manager.FindByIdAsync(user.Id.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(manager => manager.UpdateAsync(user))
            .ReturnsAsync(IdentityResult.Success);
        var service = new AccountSettingsService(
            context,
            userManager.Object,
            Mock.Of<ISmsSender>());

        var result = await service.UpdatePreferencesAsync(
            user.Id,
            new UpdateAccountPreferencesRequest
            {
                Language = "az",
                Currency = "USD"
            });

        Assert.Equal("az", result.Language);
        Assert.Equal("USD", result.Currency);
    }

    [Fact]
    public async Task SetTwoFactor_RequiresBothVerifiedChannels()
    {
        await using var connection = await CreateOpenConnectionAsync();
        await using var context = await CreateContextAsync(connection);
        var user = CreateUser();
        user.PhoneNumber = "+15555550100";
        user.PhoneNumberConfirmed = false;
        var userManager = IdentityTestDoubles.CreateUserManager();
        userManager.Setup(manager => manager.FindByIdAsync(user.Id.ToString()))
            .ReturnsAsync(user);
        var service = new AccountSettingsService(
            context,
            userManager.Object,
            Mock.Of<ISmsSender>());

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.SetTwoFactorAsync(user.Id, true));

        userManager.Verify(
            manager => manager.SetTwoFactorEnabledAsync(
                It.IsAny<ApplicationUser>(),
                It.IsAny<bool>()),
            Times.Never);
    }

    [Fact]
    public async Task RevokeSession_OnlyInvalidatesTheSelectedUsersSession()
    {
        await using var connection = await CreateOpenConnectionAsync();
        await using var context = await CreateContextAsync(connection);
        var firstUser = CreateUser();
        var secondUser = CreateUser();
        context.Users.AddRange(firstUser, secondUser);
        await context.SaveChangesAsync();

        var service = new AccountSettingsService(
            context,
            IdentityTestDoubles.CreateUserManager().Object,
            Mock.Of<ISmsSender>());
        var firstSession = Guid.NewGuid();
        var secondSession = Guid.NewGuid();
        await service.RegisterSessionAsync(firstUser.Id, firstSession, "Chrome");
        await service.RegisterSessionAsync(secondUser.Id, secondSession, "Firefox");

        var revoked = await service.RevokeSessionAsync(firstUser.Id, secondSession);

        Assert.False(revoked);
        Assert.True(await service.IsSessionActiveAsync(firstUser.Id, firstSession));
        Assert.True(await service.IsSessionActiveAsync(secondUser.Id, secondSession));
    }

    [Fact]
    public async Task Deactivate_RetainsUserAndRevokesTheirSessions()
    {
        await using var connection = await CreateOpenConnectionAsync();
        await using var context = await CreateContextAsync(connection);
        var user = CreateUser();
        context.Users.Add(user);
        await context.SaveChangesAsync();
        var sessionId = Guid.NewGuid();
        context.UserSessions.Add(new Rezerv.Domain.Entities.UserSession
        {
            Id = sessionId,
            UserId = user.Id,
            UserAgent = "Chrome"
        });
        await context.SaveChangesAsync();

        var userManager = IdentityTestDoubles.CreateUserManager();
        userManager.Setup(manager => manager.FindByIdAsync(user.Id.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(manager => manager.CheckPasswordAsync(user, "current"))
            .ReturnsAsync(true);
        userManager.Setup(manager => manager.UpdateAsync(user))
            .ReturnsAsync(IdentityResult.Success);
        var service = new AccountSettingsService(
            context,
            userManager.Object,
            Mock.Of<ISmsSender>());

        await service.DeactivateAsync(user.Id, "current");

        Assert.NotNull(await context.Users.SingleOrDefaultAsync(item => item.Id == user.Id));
        Assert.False(user.IsActive);
        Assert.False(await service.IsSessionActiveAsync(user.Id, sessionId));
    }

    private static ApplicationUser CreateUser() =>
        new()
        {
            Id = Guid.NewGuid(),
            UserName = $"{Guid.NewGuid():N}@example.test",
            Email = $"{Guid.NewGuid():N}@example.test",
            FullName = "Test Guest",
            EmailConfirmed = true
        };

    private static async Task<SqliteConnection> CreateOpenConnectionAsync()
    {
        var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        return connection;
    }

    private static async Task<ApplicationDbContext> CreateContextAsync(
        SqliteConnection connection)
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlite(connection)
            .Options;
        var context = new ApplicationDbContext(options);
        await context.Database.EnsureCreatedAsync();
        return context;
    }
}
