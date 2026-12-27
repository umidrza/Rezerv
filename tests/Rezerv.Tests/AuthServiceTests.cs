using System.IdentityModel.Tokens.Jwt;
using System.Text;
using FluentAssertions;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Moq;
using Rezerv.Application.DTOs.Auth;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Services;
using Rezerv.Infrastructure.Settings;
using Rezerv.Application.Interfaces;

namespace Rezerv.Tests;

public sealed class AuthServiceTests
{
    private const string TestSecret =
        "this-is-a-test-secret-key-that-is-at-least-32-characters";
    private const string TestIssuer = "rezerv-test";
    private const string TestAudience = "rezerv-users";
    private const int TestExpirationMinutes = 15;

    [Fact]
    public async Task RegisterAsync_CreatesCustomerWithoutIssuingToken()
    {
        var (service, userManager, _) = CreateService();
        var userId = Guid.NewGuid();
        ApplicationUser? createdUser = null;
        userManager.Setup(x => x.CreateAsync(
                It.IsAny<ApplicationUser>(),
                "secure-password"))
            .Callback<ApplicationUser, string>((user, _) =>
            {
                user.Id = userId;
                createdUser = user;
            })
            .ReturnsAsync(IdentityResult.Success);
        userManager.Setup(x => x.AddToRoleAsync(
                It.IsAny<ApplicationUser>(),
                "Customer"))
            .ReturnsAsync(IdentityResult.Success);
        userManager.Setup(x => x.GetRolesAsync(It.IsAny<ApplicationUser>()))
            .ReturnsAsync(new List<string> { "Customer" });

        var response = await service.RegisterAsync(new RegisterDto
        {
            Email = "guest@example.com",
            Password = "secure-password",
            FullName = "Guest User"
        });

        createdUser.Should().NotBeNull();
        createdUser!.UserName.Should().Be("guest@example.com");
        createdUser.Email.Should().Be("guest@example.com");
        createdUser.FullName.Should().Be("Guest User");
        response.Token.Should().BeEmpty();
        response.User.Id.Should().Be(userId);
        response.User.Email.Should().Be("guest@example.com");
        response.User.Roles.Should().Contain("Customer");
        userManager.Verify(x => x.AddToRoleAsync(
            createdUser,
            "Customer"), Times.Once);

    }

    [Fact]
    public async Task RegisterAsync_RejectsExistingEmail()
    {
        var (service, userManager, _) = CreateService();
        userManager.Setup(x => x.CreateAsync(
                It.IsAny<ApplicationUser>(),
                It.IsAny<string>()))
            .ReturnsAsync(IdentityResult.Failed(new IdentityError
            {
                Code = "DuplicateEmail",
                Description = "Email already registered."
            }));

        var action = () => service.RegisterAsync(new RegisterDto
        {
            Email = "existing@example.com",
            Password = "secure-password",
            FullName = "Existing User"
        });

        await action.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Email already registered*");
        userManager.Verify(x => x.AddToRoleAsync(
            It.IsAny<ApplicationUser>(),
            It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task VerifyEmailAsync_ConfirmsUserWithIdentityToken()
    {
        var (service, userManager, _) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "guest@example.com",
            FullName = "Guest User",
            EmailConfirmed = false
        };
        userManager.Setup(x => x.FindByEmailAsync(user.Email))
            .ReturnsAsync(user);
        userManager.Setup(x => x.ConfirmEmailAsync(user, "verification-token"))
            .ReturnsAsync(IdentityResult.Success);

        await service.VerifyEmailAsync(new VerifyEmailDto
        {
            Email = user.Email,
            Token = "verification-token"
        });

        userManager.Verify(x => x.ConfirmEmailAsync(
            user,
            "verification-token"), Times.Once);
    }

    [Fact]
    public async Task VerifyEmailAsync_RejectsAlreadyConfirmedUserWithoutCallingIdentity()
    {
        var (service, userManager, _) = CreateService();
        var user = new ApplicationUser
        {
            Email = "guest@example.com",
            EmailConfirmed = true
        };
        userManager.Setup(x => x.FindByEmailAsync(user.Email))
            .ReturnsAsync(user);

        var action = () => service.VerifyEmailAsync(new VerifyEmailDto
        {
            Email = user.Email!,
            Token = "reused-token"
        });

        await action.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Email verification failed.");
        userManager.Verify(x => x.ConfirmEmailAsync(
            It.IsAny<ApplicationUser>(), It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task ResetPasswordAsync_UsesIdentityPasswordReset()
    {
        var (service, userManager, _) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "guest@example.com",
            FullName = "Guest User"
        };
        userManager.Setup(x => x.FindByEmailAsync(user.Email))
            .ReturnsAsync(user);
        userManager.Setup(x => x.ResetPasswordAsync(
                user,
                "reset-token",
                "NewSecurePassword123!"))
            .ReturnsAsync(IdentityResult.Success);
        userManager.Setup(x => x.UpdateSecurityStampAsync(user))
            .ReturnsAsync(IdentityResult.Success);

        await service.ResetPasswordAsync(new ResetPasswordDto
        {
            Email = user.Email,
            Token = "reset-token",
            NewPassword = "NewSecurePassword123!"
        });

        userManager.Verify(x => x.ResetPasswordAsync(
            user,
            "reset-token",
            "NewSecurePassword123!"), Times.Once);
    }

    [Fact]
    public async Task ResetPasswordAsync_HidesIdentityValidationDetails()
    {
        var (service, userManager, _) = CreateService();
        var user = new ApplicationUser { Email = "guest@example.com" };
        userManager.Setup(x => x.FindByEmailAsync(user.Email)).ReturnsAsync(user);
        userManager.Setup(x => x.ResetPasswordAsync(user, "bad-token", "bad-password"))
            .ReturnsAsync(IdentityResult.Failed(new IdentityError
            {
                Code = "InvalidToken",
                Description = "Sensitive provider detail"
            }));

        var action = () => service.ResetPasswordAsync(new ResetPasswordDto
        {
            Email = user.Email!, Token = "bad-token", NewPassword = "bad-password"
        });

        await action.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Password reset failed.");
    }

    [Fact]
    public async Task ForgotPasswordAsync_DoesNotRevealUnknownAccount()
    {
        var (service, userManager, _) = CreateService();
        userManager.Setup(x => x.FindByEmailAsync("missing@example.com"))
            .ReturnsAsync((ApplicationUser?)null);

        await service.ForgotPasswordAsync(new ForgotPasswordDto
        {
            Email = "missing@example.com"
        });

        userManager.Verify(x => x.GeneratePasswordResetTokenAsync(
            It.IsAny<ApplicationUser>()), Times.Never);
    }

    [Fact]
    public async Task RegisterAsync_RollsBackUserWhenCustomerRoleAssignmentFails()
    {
        var (service, userManager, _) = CreateService();
        var userId = Guid.NewGuid();
        ApplicationUser? createdUser = null;

        userManager.Setup(x => x.CreateAsync(
                It.IsAny<ApplicationUser>(),
                "secure-password"))
            .Callback<ApplicationUser, string>((user, _) =>
            {
                user.Id = userId;
                createdUser = user;
            })
            .ReturnsAsync(IdentityResult.Success);
        userManager.Setup(x => x.AddToRoleAsync(
                It.IsAny<ApplicationUser>(),
                "Customer"))
            .ReturnsAsync(IdentityResult.Failed(new IdentityError
            {
                Code = "RoleAssignmentFailed",
                Description = "Customer role assignment failed."
            }));
        userManager.Setup(x => x.DeleteAsync(It.IsAny<ApplicationUser>()))
            .ReturnsAsync(IdentityResult.Success);

        var action = () => service.RegisterAsync(new RegisterDto
        {
            Email = "guest@example.com",
            Password = "secure-password",
            FullName = "Guest User"
        });

        await action.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Customer role could not be assigned*");

        createdUser.Should().NotBeNull();
        userManager.Verify(x => x.DeleteAsync(createdUser!), Times.Once);
        userManager.Verify(x => x.GetRolesAsync(
            It.IsAny<ApplicationUser>()), Times.Never);
    }

    [Fact]
    public async Task RegisterAsync_ReportsRollbackFailureWhenRoleAssignmentFails()
    {
        var (service, userManager, _) = CreateService();
        var createdUser = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "guest@example.com",
            UserName = "guest@example.com",
            FullName = "Guest User"
        };

        userManager.Setup(x => x.CreateAsync(
                It.IsAny<ApplicationUser>(),
                "secure-password"))
            .Callback<ApplicationUser, string>((user, _) =>
            {
                user.Id = createdUser.Id;
            })
            .ReturnsAsync(IdentityResult.Success);
        userManager.Setup(x => x.AddToRoleAsync(
                It.IsAny<ApplicationUser>(),
                "Customer"))
            .ReturnsAsync(IdentityResult.Failed(new IdentityError
            {
                Code = "RoleAssignmentFailed",
                Description = "Customer role assignment failed."
            }));
        userManager.Setup(x => x.DeleteAsync(It.IsAny<ApplicationUser>()))
            .ReturnsAsync(IdentityResult.Failed(new IdentityError
            {
                Code = "RollbackFailed",
                Description = "User deletion failed."
            }));

        var action = () => service.RegisterAsync(new RegisterDto
        {
            Email = createdUser.Email,
            Password = "secure-password",
            FullName = createdUser.FullName
        });

        await action.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Customer role could not be assigned*")
            .WithMessage("*Rollback failed*");

        userManager.Verify(x => x.DeleteAsync(
            It.IsAny<ApplicationUser>()), Times.Once);
        userManager.Verify(x => x.GetRolesAsync(
            It.IsAny<ApplicationUser>()), Times.Never);
    }

    [Theory]
    [InlineData("not-an-email", "strong-password", "Invalid email address.")]
    [InlineData("guest@example.com", "weak", "Password is too short.")]
    public async Task RegisterAsync_PropagatesIdentityValidationFailures(
        string email,
        string password,
        string identityError)
    {
        var (service, userManager, _) = CreateService();
        userManager.Setup(x => x.CreateAsync(
                It.IsAny<ApplicationUser>(),
                password))
            .ReturnsAsync(IdentityResult.Failed(new IdentityError
            {
                Code = "ValidationFailed",
                Description = identityError
            }));

        var action = () => service.RegisterAsync(new RegisterDto
        {
            Email = email,
            Password = password,
            FullName = "Guest User"
        });

        await action.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage(identityError);
        userManager.Verify(x => x.CreateAsync(
            It.Is<ApplicationUser>(user =>
                user.Email == email && user.UserName == email),
            password), Times.Once);
        userManager.Verify(x => x.AddToRoleAsync(
            It.IsAny<ApplicationUser>(),
            It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task LoginAsync_ReturnsTokenForValidCredentials()
    {
        var (service, userManager, signInManager) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "guest@example.com",
            UserName = "guest@example.com",
            FullName = "Guest User",
            EmailConfirmed = true
        };
        userManager.Setup(x => x.FindByEmailAsync(user.Email))
            .ReturnsAsync(user);
        userManager.Setup(x => x.GetRolesAsync(user))
            .ReturnsAsync(new List<string> { "HotelManager" });
        signInManager.Setup(x => x.CheckPasswordSignInAsync(
                user,
                "correct-password",
                true))
            .ReturnsAsync(SignInResult.Success);

        var response = await service.LoginAsync(new LoginDto
        {
            Email = user.Email,
            Password = "correct-password"
        });

        response.Authentication.Should().NotBeNull();
        response.Authentication!.User.Id.Should().Be(user.Id);
        response.Authentication.User.Email.Should().Be(user.Email);
        response.Authentication.User.Roles.Should().Contain("HotelManager");
        var token = new JwtSecurityTokenHandler().ReadJwtToken(response.Authentication.Token);
        token.Subject.Should().Be(user.Id.ToString());
        token.Claims.Should().Contain(claim =>
            claim.Type == JwtRegisteredClaimNames.Email &&
            claim.Value == user.Email);
        token.Claims.Should().Contain(claim =>
            claim.Type == "role" && claim.Value == "HotelManager");
        ValidateTokenSignatureAndClaims(response.Authentication.Token);
    }

    [Fact]
    public async Task LoginAsync_RejectsUnverifiedEmail()
    {
        var (service, userManager, signInManager) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "guest@example.com",
            UserName = "guest@example.com",
            FullName = "Guest User",
            EmailConfirmed = false
        };
        userManager.Setup(x => x.FindByEmailAsync(user.Email))
            .ReturnsAsync(user);

        var action = () => service.LoginAsync(new LoginDto
        {
            Email = user.Email,
            Password = "correct-password"
        });

        await action.Should().ThrowAsync<UnauthorizedAccessException>()
            .WithMessage("*verify*");
        signInManager.Verify(x => x.CheckPasswordSignInAsync(
            It.IsAny<ApplicationUser>(),
            It.IsAny<string>(),
            It.IsAny<bool>()), Times.Never);
    }

    [Fact]
    public async Task LoginAsync_RejectsIncorrectPassword()
    {
        var (service, userManager, signInManager) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "guest@example.com",
            UserName = "guest@example.com",
            EmailConfirmed = true
        };
        userManager.Setup(x => x.FindByEmailAsync(user.Email))
            .ReturnsAsync(user);
        signInManager.Setup(x => x.CheckPasswordSignInAsync(
                user,
                "wrong-password",
                true))
            .ReturnsAsync(SignInResult.Failed);

        var action = () => service.LoginAsync(new LoginDto
        {
            Email = user.Email,
            Password = "wrong-password"
        });

        await action.Should().ThrowAsync<UnauthorizedAccessException>()
            .WithMessage("Invalid email or password.");
    }

    [Fact]
    public async Task LoginAsync_RejectsLockedOutUser()
    {
        var (service, userManager, signInManager) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "guest@example.com",
            UserName = "guest@example.com",
            EmailConfirmed = true
        };
        userManager.Setup(x => x.FindByEmailAsync(user.Email))
            .ReturnsAsync(user);
        signInManager.Setup(x => x.CheckPasswordSignInAsync(
                user,
                "correct-password",
                true))
            .ReturnsAsync(SignInResult.LockedOut);

        var action = () => service.LoginAsync(new LoginDto
        {
            Email = user.Email,
            Password = "correct-password"
        });

        await action.Should().ThrowAsync<UnauthorizedAccessException>()
            .WithMessage("Invalid email or password.");
        userManager.Verify(x => x.GetRolesAsync(
            It.IsAny<ApplicationUser>()), Times.Never);
    }

    [Fact]
    public async Task LoginAsync_RejectsUnknownEmail()
    {
        var (service, userManager, signInManager) = CreateService();
        userManager.Setup(x => x.FindByEmailAsync("missing@example.com"))
            .ReturnsAsync((ApplicationUser?)null);

        var action = () => service.LoginAsync(new LoginDto
        {
            Email = "missing@example.com",
            Password = "password"
        });

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
        signInManager.Verify(x => x.CheckPasswordSignInAsync(
            It.IsAny<ApplicationUser>(),
            It.IsAny<string>(),
            It.IsAny<bool>()), Times.Never);
    }

    [Fact]
    public async Task GetCurrentUserAsync_ReturnsProfileAndAllAssignedRoles()
    {
        var (service, userManager, _) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "manager@example.com",
            FullName = "Hotel Manager"
        };
        userManager.Setup(x => x.FindByIdAsync(user.Id.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(x => x.GetRolesAsync(user))
            .ReturnsAsync(new List<string> { "HotelManager", "Customer" });

        var result = await service.GetCurrentUserAsync(user.Id);

        result.Should().NotBeNull();
        result!.Id.Should().Be(user.Id);
        result.Email.Should().Be(user.Email);
        result.Name.Should().Be(user.FullName);
        result.Roles.Should().Contain("HotelManager").And.Contain("Customer");
    }

    [Fact]
    public async Task GetCurrentUserAsync_ReturnsEmptyRolesWhenUserHasNoRoles()
    {
        var (service, userManager, _) = CreateService();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "guest@example.com",
            FullName = "Guest User"
        };
        userManager.Setup(x => x.FindByIdAsync(user.Id.ToString()))
            .ReturnsAsync(user);
        userManager.Setup(x => x.GetRolesAsync(user))
            .ReturnsAsync(new List<string>());

        var result = await service.GetCurrentUserAsync(user.Id);

        result.Should().NotBeNull();
        result!.Roles.Should().BeEmpty();
    }

    [Fact]
    public async Task GetCurrentUserAsync_ReturnsNullForUnknownUser()
    {
        var (service, userManager, _) = CreateService();
        var userId = Guid.NewGuid();
        userManager.Setup(x => x.FindByIdAsync(userId.ToString()))
            .ReturnsAsync((ApplicationUser?)null);

        var result = await service.GetCurrentUserAsync(userId);

        result.Should().BeNull();
        userManager.Verify(x => x.GetRolesAsync(
            It.IsAny<ApplicationUser>()), Times.Never);
    }

    private static (
        AuthService Service,
        Mock<UserManager<ApplicationUser>> UserManager,
        Mock<SignInManager<ApplicationUser>> SignInManager) CreateService()
    {
        var userManager = IdentityTestDoubles.CreateUserManager();
        var signInManager = IdentityTestDoubles.CreateSignInManager(userManager);
        var settings = Options.Create(new JwtSettings
        {
            Secret = TestSecret,
            Issuer = TestIssuer,
            Audience = TestAudience,
            ExpirationInMinutes = TestExpirationMinutes
        });

        return (
            new AuthService(
                userManager.Object,
                signInManager.Object,
                settings,
                new Rezerv.Infrastructure.Data.ApplicationDbContext(
                    new DbContextOptionsBuilder<Rezerv.Infrastructure.Data.ApplicationDbContext>()
                        .UseSqlite("Data Source=:memory:")
                        .Options),
                Mock.Of<Rezerv.Application.Interfaces.ISmsSender>()),
            userManager,
            signInManager);
    }

    private static void ValidateTokenSignatureAndClaims(string encodedToken)
    {
        var handler = new JwtSecurityTokenHandler();
        var validationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = TestIssuer,
            ValidateAudience = true,
            ValidAudience = TestAudience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(TestSecret)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };

        _ = handler.ValidateToken(
            encodedToken,
            validationParameters,
            out var validatedToken);

        validatedToken.Should().BeOfType<JwtSecurityToken>();
    }
}
