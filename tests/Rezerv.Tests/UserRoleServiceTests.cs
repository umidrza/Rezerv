using FluentAssertions;
using Microsoft.AspNetCore.Identity;
using Moq;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Services;

namespace Rezerv.Tests;

public sealed class UserRoleServiceTests
{
    [Fact]
    public async Task AssignRoleAsync_AddsRoleForExistingUser()
    {
        var userManager = IdentityTestDoubles.CreateUserManager();
        var userId = Guid.NewGuid();
        var user = new ApplicationUser { Id = userId };
        userManager.Setup(x => x.FindByIdAsync(userId.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(x => x.IsInRoleAsync(user, "HotelManager"))
            .ReturnsAsync(false);
        userManager.Setup(x => x.AddToRoleAsync(user, "HotelManager"))
            .ReturnsAsync(IdentityResult.Success);
        userManager.Setup(x => x.UpdateSecurityStampAsync(user))
            .ReturnsAsync(IdentityResult.Success);
        var service = new UserRoleService(userManager.Object);

        await service.AssignRoleAsync(userId, "HotelManager");

        userManager.Verify(x => x.AddToRoleAsync(
            user,
            "HotelManager"), Times.Once);
    }

    [Fact]
    public async Task AssignRoleAsync_RemovesCustomerRoleWhenPromotingToHotelManager()
    {
        var userManager = IdentityTestDoubles.CreateUserManager();
        var userId = Guid.NewGuid();
        var user = new ApplicationUser { Id = userId };
        userManager.Setup(x => x.FindByIdAsync(userId.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(x => x.IsInRoleAsync(user, "HotelManager"))
            .ReturnsAsync(false);
        userManager.Setup(x => x.AddToRoleAsync(user, "HotelManager"))
            .ReturnsAsync(IdentityResult.Success);
        userManager.Setup(x => x.IsInRoleAsync(user, "Customer"))
            .ReturnsAsync(true);
        userManager.Setup(x => x.RemoveFromRoleAsync(user, "Customer"))
            .ReturnsAsync(IdentityResult.Success);
        userManager.Setup(x => x.UpdateSecurityStampAsync(user))
            .ReturnsAsync(IdentityResult.Success);
        var service = new UserRoleService(userManager.Object);

        await service.AssignRoleAsync(userId, "HotelManager");

        userManager.Verify(x => x.RemoveFromRoleAsync(
            user,
            "Customer"), Times.Once);
    }

    [Fact]
    public async Task AssignRoleAsync_DoesNotAddRoleWhenUserAlreadyHasIt()
    {
        var userManager = IdentityTestDoubles.CreateUserManager();
        var userId = Guid.NewGuid();
        var user = new ApplicationUser { Id = userId };
        userManager.Setup(x => x.FindByIdAsync(userId.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(x => x.IsInRoleAsync(user, "Customer"))
            .ReturnsAsync(true);
        var service = new UserRoleService(userManager.Object);

        await service.AssignRoleAsync(userId, "Customer");

        userManager.Verify(x => x.AddToRoleAsync(
            It.IsAny<ApplicationUser>(),
            It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task AssignRoleAsync_ThrowsWhenUserDoesNotExist()
    {
        var userManager = IdentityTestDoubles.CreateUserManager();
        var userId = Guid.NewGuid();
        userManager.Setup(x => x.FindByIdAsync(userId.ToString()))
            .ReturnsAsync((ApplicationUser?)null);
        var service = new UserRoleService(userManager.Object);

        var action = () => service.AssignRoleAsync(userId, "HotelManager");

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("User not found.");
        userManager.Verify(x => x.IsInRoleAsync(
            It.IsAny<ApplicationUser>(),
            It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task AssignRoleAsync_PropagatesIdentityRoleAssignmentFailure()
    {
        var userManager = IdentityTestDoubles.CreateUserManager();
        var userId = Guid.NewGuid();
        var user = new ApplicationUser { Id = userId };
        userManager.Setup(x => x.FindByIdAsync(userId.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(x => x.IsInRoleAsync(user, "UnknownRole"))
            .ReturnsAsync(false);
        userManager.Setup(x => x.AddToRoleAsync(user, "UnknownRole"))
            .ReturnsAsync(IdentityResult.Failed(new IdentityError
            {
                Code = "InvalidRole",
                Description = "Role does not exist."
            }));
        var service = new UserRoleService(userManager.Object);

        var action = () => service.AssignRoleAsync(userId, "UnknownRole");

        await action.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Role does not exist.");
    }
}
