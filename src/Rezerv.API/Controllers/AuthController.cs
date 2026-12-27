using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Rezerv.API.Authentication;
using Rezerv.Application.DTOs.Auth;
using Rezerv.Application.Interfaces;
using Rezerv.Application.DTOs.AccountSettings;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ApiControllerBase
{
    private static readonly TimeSpan RememberMeLifetime =
        TimeSpan.FromDays(30);

    private readonly IAuthService _authService;
    private readonly IAccountSettingsService _accountSettingsService;
    private readonly IHostEnvironment _environment;
    private readonly IInAppNotificationService? _inAppNotificationService;
    private readonly ILogger<AuthController>? _logger;

    public AuthController(
        IAuthService authService,
        IAccountSettingsService accountSettingsService,
        IHostEnvironment environment,
        IInAppNotificationService? inAppNotificationService = null,
        ILogger<AuthController>? logger = null)
    {
        _authService = authService;
        _accountSettingsService = accountSettingsService;
        _environment = environment;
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
            if (result.ChallengeId is Guid challengeId)
            {
                return Accepted(new TwoFactorChallengeResponse(
                    challengeId,
                    result.AvailableChannels));
            }

            if (result.Authentication is null)
                throw new InvalidOperationException("The login result is incomplete.");

            await CompleteLoginAsync(result.Authentication, dto.RememberMe, cancellationToken);
            return Ok(result.Authentication.User);
        }
        catch (UnauthorizedAccessException)
        {
            return Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "Unauthorized",
                detail: "Invalid email or password.");
        }
    }

    [HttpPost("two-factor/send")]
    [EnableRateLimiting("Auth")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> SendTwoFactorCode(
        SendTwoFactorCodeRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            await _authService.SendTwoFactorCodeAsync(
                request.ChallengeId,
                request.Channel,
                cancellationToken);
            return NoContent();
        }
        catch (UnauthorizedAccessException)
        {
            return Unauthorized();
        }
        catch (InvalidOperationException exception)
        {
            ModelState.AddModelError(string.Empty, exception.Message);
            return ValidationProblem(ModelState);
        }
    }

    [HttpPost("two-factor/verify")]
    [EnableRateLimiting("Auth")]
    [ProducesResponseType<AuthUserDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> VerifyTwoFactorCode(
        VerifyTwoFactorCodeRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var authentication = await _authService.VerifyTwoFactorCodeAsync(
                request.ChallengeId,
                request.Code,
                cancellationToken);
            await CompleteLoginAsync(
                authentication,
                authentication.RememberMe,
                cancellationToken);
            return Ok(authentication.User);
        }
        catch (UnauthorizedAccessException)
        {
            return Unauthorized();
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
        if (TryGetUserId(out var userId) &&
            Guid.TryParse(
                User.FindFirst(JwtRegisteredClaimNames.Jti)?.Value,
                out var sessionId))
        {
            await _accountSettingsService.RevokeSessionAsync(
                userId,
                sessionId,
                cancellationToken);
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

    private async Task CompleteLoginAsync(
        AuthResponseDto authentication,
        bool rememberMe,
        CancellationToken cancellationToken)
    {
        var token = new JwtSecurityTokenHandler().ReadJwtToken(authentication.Token);
        if (!Guid.TryParse(
                token.Claims.FirstOrDefault(
                    claim => claim.Type == JwtRegisteredClaimNames.Jti)?.Value,
                out var sessionId))
        {
            throw new InvalidOperationException("The generated login session is invalid.");
        }

        await _accountSettingsService.RegisterSessionAsync(
            authentication.User.Id,
            sessionId,
            Request.Headers.UserAgent.ToString(),
            cancellationToken);
        SetAuthCookie(authentication.Token, rememberMe);

        if (_inAppNotificationService is null)
            return;

        try
        {
            await _inAppNotificationService.NotifySecuritySignInAsync(
                authentication.User.Id,
                cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
        }
        catch (Exception exception)
        {
            _logger?.LogError(
                exception,
                "Could not create sign-in notification for user {UserId}.",
                authentication.User.Id);
        }
    }

    private bool ShouldUseSecureCookie() =>
        !_environment.IsDevelopment() || Request.IsHttps;
}
