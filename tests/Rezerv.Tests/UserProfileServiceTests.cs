using FluentAssertions;
using Microsoft.AspNetCore.Identity;
using Moq;
using Rezerv.Application.DTOs.Profile;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Services;

namespace Rezerv.Tests;

public sealed class UserProfileServiceTests
{
    [Fact]
    public async Task GetProfileAsync_ReturnsProfileAndSplitsFullName()
    {
        var (service, userManager) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            FullName = "Alex Marie Vance",
            Email = "alex@example.com",
            PreferredBedType = "King Bed"
        };
        userManager.Setup(manager => manager.FindByIdAsync(user.Id.ToString()))
            .ReturnsAsync(user);

        var profile = await service.GetProfileAsync(
            user.Id,
            CancellationToken.None);

        profile.Should().BeEquivalentTo(new UserProfileResponse(
            "Alex",
            "Marie Vance",
            "alex@example.com",
            null,
            null,
            null,
            "King Bed",
            null,
            null));
    }

    [Fact]
    public async Task UpdatePersonalInformationAsync_UpdatesUserAndUnconfirmsChangedPhone()
    {
        var (service, userManager) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            FullName = "Old Name",
            Email = "alex@example.com",
            PhoneNumber = "+994501112233",
            PhoneNumberConfirmed = true
        };
        userManager.Setup(manager => manager.FindByIdAsync(user.Id.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(manager => manager.UpdateAsync(user))
            .ReturnsAsync(IdentityResult.Success);

        var profile = await service.UpdatePersonalInformationAsync(
            user.Id,
            new UpdatePersonalInformationRequest
            {
                FirstName = " Alex ",
                LastName = "Vance ",
                PhoneNumber = "+994505550142",
                DateOfBirth = new DateOnly(1992, 6, 14),
                CountryOrRegion = " Azerbaijan "
            },
            CancellationToken.None);

        user.FullName.Should().Be("Alex Vance");
        user.PhoneNumber.Should().Be("+994505550142");
        user.PhoneNumberConfirmed.Should().BeFalse();
        profile.Should().NotBeNull();
        profile!.Email.Should().Be("alex@example.com");
        profile.DateOfBirth.Should().Be(new DateOnly(1992, 6, 14));
        profile.CountryOrRegion.Should().Be("Azerbaijan");
    }

    [Fact]
    public async Task UpdateStayPreferences_NormalizesBlankValuesToNull()
    {
        var (service, userManager) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            FullName = "Alex Vance",
            Email = "alex@example.com",
            PreferredBedType = "King Bed",
            FloorPreference = "High floor"
        };
        userManager.Setup(manager => manager.FindByIdAsync(user.Id.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(manager => manager.UpdateAsync(user))
            .ReturnsAsync(IdentityResult.Success);

        var profile = await service.UpdateStayPreferencesAsync(
            user.Id,
            new UpdateStayPreferencesRequest
            {
                PreferredBedType = " Twin Beds ",
                FloorPreference = " ",
                SpecialRequests = "No feather pillows"
            },
            CancellationToken.None);

        user.PreferredBedType.Should().Be("Twin Beds");
        user.FloorPreference.Should().BeNull();
        profile!.SpecialRequests.Should().Be("No feather pillows");
    }

    private static (
        UserProfileService Service,
        Mock<UserManager<ApplicationUser>> UserManager) CreateService()
    {
        var store = new Mock<IUserStore<ApplicationUser>>();
        var userManager = new Mock<UserManager<ApplicationUser>>(
            store.Object,
            null!,
            null!,
            null!,
            null!,
            null!,
            null!,
            null!,
            null!);
        return (new UserProfileService(userManager.Object), userManager);
    }
}
