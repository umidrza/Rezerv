using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using NSubstitute;
using Rezerv.API.Controllers;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Security;

namespace Rezerv.Tests;

public sealed class AuthorizationTests
{
    [Fact]
    public void EnsureCanManageHotel_AllowsAssignedManager()
    {
        HotelManagerAuthorization.EnsureCanManageHotel(
            isAdmin: false,
            isAssignedManager: true);
    }

    [Fact]
    public void EnsureCanManageHotel_AllowsAdminWithoutAssignment()
    {
        HotelManagerAuthorization.EnsureCanManageHotel(
            isAdmin: true,
            isAssignedManager: false);
    }

    [Fact]
    public void EnsureCanManageHotel_RejectsUnassignedNonAdmin()
    {
        Assert.Throws<UnauthorizedAccessException>(
            () => HotelManagerAuthorization.EnsureCanManageHotel(
                isAdmin: false,
                isAssignedManager: false));
    }

    [Fact]
    public async Task DashboardController_ReturnsUnauthorizedForMalformedUserIdClaim()
    {
        var dashboardService = Substitute.For<IDashboardService>();
        var controller = new DashboardController(dashboardService)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(
                        new ClaimsIdentity(
                            new[]
                            {
                                new Claim(
                                    JwtRegisteredClaimNames.Sub,
                                    "not-a-guid")
                            },
                            "test"))
                }
            }
        };

        var result = await controller.GetManagerDashboard(
            CancellationToken.None);

        Assert.IsType<UnauthorizedResult>(result);
        await dashboardService.DidNotReceive().GetManagerDashboardAsync(
            Arg.Any<Guid>(),
            Arg.Any<CancellationToken>());
    }
}
