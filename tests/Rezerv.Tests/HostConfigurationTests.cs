using FluentAssertions;
using Microsoft.Extensions.Configuration;
using Rezerv.API.Settings;

namespace Rezerv.Tests;

public sealed class HostConfigurationTests
{
    [Theory]
    [InlineData("localhost")]
    [InlineData("localhost;rezerv.example")]
    [InlineData("127.0.0.1")]
    public void ValidateProductionAllowedHosts_AcceptsExplicitHosts(string allowedHosts)
    {
        var configuration = BuildConfiguration(allowedHosts);

        var action = () => HostConfiguration.ValidateProductionAllowedHosts(configuration);

        action.Should().NotThrow();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("*")]
    [InlineData("*.example.test")]
    [InlineData("localhost;*.example.test")]
    [InlineData("local host")]
    public void ValidateProductionAllowedHosts_RejectsMissingOrWildcardHosts(string? allowedHosts)
    {
        var configuration = BuildConfiguration(allowedHosts);

        var action = () => HostConfiguration.ValidateProductionAllowedHosts(configuration);

        action.Should().Throw<InvalidOperationException>()
            .WithMessage("*explicit host names*");
    }

    private static IConfiguration BuildConfiguration(string? allowedHosts)
    {
        var values = allowedHosts is null
            ? null
            : new Dictionary<string, string?> { ["AllowedHosts"] = allowedHosts };

        return new ConfigurationBuilder()
            .AddInMemoryCollection(values)
            .Build();
    }
}
