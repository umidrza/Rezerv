using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Options;
using Rezerv.API.Authentication;
using Rezerv.Application.DTOs.Auth;
using Rezerv.Application.Interfaces;
using Rezerv.Infrastructure.Settings;
using Microsoft.AspNetCore.Identity;
using Rezerv.Infrastructure.Identity;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ApiControllerBase
{
    private static readonly TimeSpan RememberMeLifetime =
        TimeSpan.FromDays(30);

    private readonly IAuthService _authService;
    private readonly JwtSettings _jwtSettings;
    private readonly IHostEnvironment _environment;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IInAppNotificationService? _inAppNotificationService;
    private readonly ILogger<AuthController>? _logger;

    public AuthController(
        IAuthService authService,
        IOptions<JwtSettings> jwtOptions,
        IHostEnvironment environment,
        UserManager<ApplicationUser> userManager,
        IInAppNotificationService? inAppNotificationService = null,
        ILogger<AuthController>? logger = null)
    {
        _authService = authService;
        _jwtSettings = jwtOptions.Value;
        _environment = environment;
        _userManager = userManager;
        _inAppNotificationService = inAppNotificationService;
        _logger = logger;
    }

    [HttpPost("register")]
    [EnableRateLimiting("Auth")]
    public async Task<IActionResult> Register(
        RegisterDto dto,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await _authService.RegisterAsync(dto, cancellationToken);
            return Ok(result.User);
        }
        catch (InvalidOperationException ex)
        {
            ModelState.AddModelError(string.Empty, ex.Message);
            return ValidationProblem(ModelState);
        }
    }

    [HttpPost("login")]
    [EnableRateLimiting("Auth")]
    public async Task<IActionResult> Login(
        LoginDto dto,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await _authService.LoginAsync(dto, cancellationToken);
            SetAuthCookie(result.Token, dto.RememberMe);

            if (_inAppNotificationService is not null)
            {
                try
                {
                    await _inAppNotificationService.NotifySecuritySignInAsync(
                        result.User.Id,
                        cancellationToken);
                }
                catch (OperationCanceledException) when (
                    cancellationToken.IsCancellationRequested)
                {
                }
                catch (Exception exception)
                {
                    _logger?.LogError(
                        exception,
                        "Could not create sign-in notification for user {UserId}.",
                        result.User.Id);
                }
            }

            return Ok(result.User);
        }
        catch (UnauthorizedAccessException)
        {
            return Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "Unauthorized",
                detail: "Invalid email or password.");
        }
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> GetCurrentUser(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var user = await _authService.GetCurrentUserAsync(
            userId,
            cancellationToken);
        return user is null ? Unauthorized() : Ok(user);
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (TryGetUserId(out var userId))
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user is not null)
            {
                var result = await _userManager.UpdateSecurityStampAsync(user);
                if (!result.Succeeded)
                {
                    DeleteAuthCookie();
                    throw new InvalidOperationException(
                        "Logout could not invalidate the current session.");
                }
            }
        }

        DeleteAuthCookie();
        return NoContent();
    }

    private void DeleteAuthCookie()
    {
        Response.Cookies.Delete(AuthCookieDefaults.Name, new CookieOptions
        {
            HttpOnly = true,
            Secure = ShouldUseSecureCookie(),
            SameSite = SameSiteMode.Lax,
            Path = AuthCookieDefaults.Path
        });
    }

    [HttpPost("verify-email")]
    [EnableRateLimiting("Auth")]
    public async Task<IActionResult> VerifyEmail(
        VerifyEmailDto dto,
        CancellationToken cancellationToken)
    {
        try
        {
            await _authService.VerifyEmailAsync(dto, cancellationToken);
            return Ok(new { message = "Email verified successfully." });
        }
        catch (InvalidOperationException)
        {
            ModelState.AddModelError(string.Empty, "Email verification failed. The link may be invalid or expired.");
            return ValidationProblem(ModelState);
        }
    }

    [HttpPost("resend-verification")]
    [EnableRateLimiting("Auth")]
    public async Task<IActionResult> ResendEmailVerification(
        ResendEmailVerificationDto dto,
        CancellationToken cancellationToken)
    {
        await _authService.ResendEmailVerificationAsync(
            dto,
            cancellationToken);
        return Ok(new
        {
            message = "If that account exists and is unverified, a verification email has been sent."
        });
    }

    [HttpPost("forgot-password")]
    [EnableRateLimiting("Auth")]
    public async Task<IActionResult> ForgotPassword(
        ForgotPasswordDto dto,
        CancellationToken cancellationToken)
    {
        await _authService.ForgotPasswordAsync(dto, cancellationToken);
        return Ok(new
        {
            message = "If that account exists, password reset instructions have been sent."
        });
    }

    [HttpPost("reset-password")]
    [EnableRateLimiting("Auth")]
    public async Task<IActionResult> ResetPassword(
        ResetPasswordDto dto,
        CancellationToken cancellationToken)
    {
        try
        {
            await _authService.ResetPasswordAsync(dto, cancellationToken);
            return Ok(new { message = "Password reset successfully." });
        }
        catch (InvalidOperationException)
        {
            ModelState.AddModelError(string.Empty, "Password reset failed. The link may be invalid or expired.");
            return ValidationProblem(ModelState);
        }
    }

    private void SetAuthCookie(string token, bool rememberMe)
    {
        Response.Cookies.Append(AuthCookieDefaults.Name, token, new CookieOptions
        {
            HttpOnly = true,
            Secure = ShouldUseSecureCookie(),
            SameSite = SameSiteMode.Lax,
            Path = AuthCookieDefaults.Path,
            Expires = rememberMe
                ? DateTimeOffset.UtcNow.Add(RememberMeLifetime)
                : null
        });
    }

    private bool ShouldUseSecureCookie() =>
        !_environment.IsDevelopment() || Request.IsHttps;
}
