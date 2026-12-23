using FluentAssertions;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Mvc.Testing;
using Rezerv.Domain.Entities;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Identity;
using Rezerv.IntegrationTests.Infrastructure;

namespace Rezerv.IntegrationTests;

[Collection(PostgreSqlCollection.Name)]
public sealed class StartupSeedingTests(PostgreSqlFixture postgres)
{
    private const string DevelopmentSeedPassword = "Development!Seed123";

    [Fact]
    public async Task ProductionStartupSkipsDevelopmentDataAndKeepsAdminProvisioning()
    {
        await WithApplicationAsync("Production", null, async services =>
        {
            await using var scope = services.CreateAsyncScope();
            var context = scope.ServiceProvider
                .GetRequiredService<ApplicationDbContext>();
            var userManager = scope.ServiceProvider
                .GetRequiredService<UserManager<ApplicationUser>>();

            (await context.Hotels.CountAsync()).Should().Be(0);
            (await userManager.FindByEmailAsync("manager1@rezerv.local"))
                .Should().BeNull();
            (await userManager.FindByEmailAsync(RezervApiFactory.AdminEmail))
                .Should().NotBeNull();
        });
    }

    [Fact]
    public async Task DevelopmentStartupSeedsSampleDataAndKeepsAdminProvisioning()
    {
        await WithApplicationAsync(
            "Development",
            DevelopmentSeedPassword,
            async services =>
            {
                await using var scope = services.CreateAsyncScope();
                var context = scope.ServiceProvider
                    .GetRequiredService<ApplicationDbContext>();
                var userManager = scope.ServiceProvider
                    .GetRequiredService<UserManager<ApplicationUser>>();

                (await context.Hotels.CountAsync()).Should().Be(3);
                (await userManager.FindByEmailAsync("manager1@rezerv.local"))
                    .Should().NotBeNull();
                (await userManager.FindByEmailAsync(RezervApiFactory.AdminEmail))
                    .Should().NotBeNull();
            });
    }

    [Fact]
    public async Task ProductionHttpsResponseIncludesHstsHeader()
    {
        var databaseName = $"rezerv_hsts_{Guid.NewGuid():N}";
        await postgres.CreateDatabaseAsync(databaseName);

        try
        {
            using var factory = new RezervApiFactory(
                postgres.GetConnectionString(databaseName),
                "Production");
            using var client = factory.CreateClient(
                new WebApplicationFactoryClientOptions
                {
                    BaseAddress = new Uri("https://integration.test"),
                    AllowAutoRedirect = false
                });

            using var request = new HttpRequestMessage(
                HttpMethod.Get,
                "https://integration.test/");
            using var response = await client.SendAsync(request);

            response.StatusCode.Should().Be(System.Net.HttpStatusCode.OK);
            response.Headers.GetValues("Strict-Transport-Security")
                .Should().ContainSingle()
                .Which.Should().Be("max-age=31536000; includeSubDomains; preload");
        }
        finally
        {
            await postgres.DropDatabaseAsync(databaseName);
        }
    }

    [Fact]
    public async Task DevelopmentHttpsResponseDoesNotIncludeHstsHeader()
    {
        var databaseName = $"rezerv_hsts_{Guid.NewGuid():N}";
        await postgres.CreateDatabaseAsync(databaseName);

        try
        {
            using var factory = new RezervApiFactory(
                postgres.GetConnectionString(databaseName),
                "Development",
                DevelopmentSeedPassword);
            using var client = factory.CreateClient(
                new WebApplicationFactoryClientOptions
                {
                    BaseAddress = new Uri("https://integration.test"),
                    AllowAutoRedirect = false
                });

            using var request = new HttpRequestMessage(
                HttpMethod.Get,
                "https://integration.test/");
            using var response = await client.SendAsync(request);

            response.Headers.Contains("Strict-Transport-Security")
                .Should().BeFalse();
        }
        finally
        {
            await postgres.DropDatabaseAsync(databaseName);
        }
    }

    private async Task WithApplicationAsync(
        string environment,
        string? developmentSeedPassword,
        Func<IServiceProvider, Task> assertion)
    {
        var databaseName = $"rezerv_seed_{Guid.NewGuid():N}";
        await postgres.CreateDatabaseAsync(databaseName);

        try
        {
            using var factory = new RezervApiFactory(
                postgres.GetConnectionString(databaseName),
                environment,
                developmentSeedPassword);

            _ = factory.Services;
            await assertion(factory.Services);
        }
        finally
        {
            await postgres.DropDatabaseAsync(databaseName);
        }
    }
}
