using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Rezerv.Application.DTOs.Profile;
using Rezerv.IntegrationTests.Infrastructure;

namespace Rezerv.IntegrationTests;

[Collection(PostgreSqlCollection.Name)]
public sealed class ProfileEndpointTests : ApiIntegrationTestBase
{
    public ProfileEndpointTests(PostgreSqlFixture postgres)
        : base(postgres)
    {
    }

    [Fact]
    public async Task ProfileEndpoints_ReadAndPersistPersonalInformationAndPreferences()
    {
        var session = await RegisterCustomerAsync();
        var initialResponse = await session.Client.GetAsync("/api/profile");

        initialResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var initialProfile =
            await ReadJsonAsync<UserProfileResponse>(initialResponse);
        initialProfile.FirstName.Should().Be("Integration");
        initialProfile.LastName.Should().Be("Customer");
        initialProfile.Email.Should().Be(session.User.Email);

        var personalResponse = await session.Client.PutAsJsonAsync(
            "/api/profile/personal-information",
            new UpdatePersonalInformationRequest
            {
                FirstName = "Alex",
                LastName = "Vance",
                PhoneNumber = "+994505550142",
                DateOfBirth = new DateOnly(1992, 6, 14),
                CountryOrRegion = "Azerbaijan"
            });
        personalResponse.StatusCode.Should().Be(HttpStatusCode.OK);

        var preferencesResponse = await session.Client.PutAsJsonAsync(
            "/api/profile/stay-preferences",
            new UpdateStayPreferencesRequest
            {
                PreferredBedType = "King Bed",
                FloorPreference = "High floor, away from elevator",
                SpecialRequests = "Non-smoking room"
            });
        preferencesResponse.StatusCode.Should().Be(HttpStatusCode.OK);

        var refreshedResponse = await session.Client.GetAsync("/api/profile");
        var refreshed = await ReadJsonAsync<UserProfileResponse>(refreshedResponse);
        refreshed.FirstName.Should().Be("Alex");
        refreshed.LastName.Should().Be("Vance");
        refreshed.PhoneNumber.Should().Be("+994505550142");
        refreshed.DateOfBirth.Should().Be(new DateOnly(1992, 6, 14));
        refreshed.CountryOrRegion.Should().Be("Azerbaijan");
        refreshed.PreferredBedType.Should().Be("King Bed");
        refreshed.FloorPreference.Should().Be("High floor, away from elevator");
        refreshed.SpecialRequests.Should().Be("Non-smoking room");
    }

    [Fact]
    public async Task ProfileEndpoints_RequireAuthentication()
    {
        var response = await Client.GetAsync("/api/profile");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task UpdatePersonalInformation_RejectsFutureDateOfBirth()
    {
        var session = await RegisterCustomerAsync();
        var response = await session.Client.PutAsJsonAsync(
            "/api/profile/personal-information",
            new UpdatePersonalInformationRequest
            {
                FirstName = "Alex",
                LastName = "Vance",
                DateOfBirth = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1)
            });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }
}
