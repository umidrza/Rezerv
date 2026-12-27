using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rezerv.API.Authentication;
using Rezerv.Application.DTOs.AccountSettings;
using Rezerv.Application.Interfaces;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/account-settings")]
[Authorize]
public sealed class AccountSettingsController(
    IAccountSettingsService accountSettingsService,
    IHostEnvironment environment) : ApiControllerBase
{
    [HttpGet]
    [ProducesResponseType<AccountSettingsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        return Ok(await accountSettingsService.GetAsync(userId, cancellationToken));
    }

    [HttpPut("preferences")]
    [ProducesResponseType<AccountSettingsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdatePreferences(
        UpdateAccountPreferencesRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        try
        {
            return Ok(await accountSettingsService.UpdatePreferencesAsync(
                userId,
                request,
                cancellationToken));
        }
        catch (ArgumentException exception)
        {
            ModelState.AddModelError(string.Empty, exception.Message);
            return ValidationProblem(ModelState);
        }
    }

    [HttpPut("password")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ChangePassword(
        ChangePasswordRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        try
        {
            await accountSettingsService.ChangePasswordAsync(
                userId,
                request.CurrentPassword,
                request.NewPassword,
                cancellationToken);
            DeleteAuthCookie();
            return NoContent();
        }
        catch (InvalidOperationException exception)
        {
            ModelState.AddModelError(string.Empty, exception.Message);
            return ValidationProblem(ModelState);
        }
    }

    [HttpPost("phone/send-verification")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SendPhoneVerification(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        try
        {
            await accountSettingsService.SendPhoneVerificationAsync(
                userId,
                cancellationToken);
            return NoContent();
        }
        catch (InvalidOperationException exception)
        {
            ModelState.AddModelError(string.Empty, exception.Message);
            return ValidationProblem(ModelState);
        }
    }

    [HttpPost("phone/verify")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ConfirmPhoneVerification(
        ConfirmPhoneVerificationRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        try
        {
            await accountSettingsService.ConfirmPhoneVerificationAsync(
                userId,
                request.Code,
                cancellationToken);
            return NoContent();
        }
        catch (InvalidOperationException exception)
        {
            ModelState.AddModelError(string.Empty, exception.Message);
            return ValidationProblem(ModelState);
        }
    }

    [HttpPut("two-factor")]
    [ProducesResponseType<AccountSettingsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SetTwoFactor(
        SetTwoFactorRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        try
        {
            return Ok(await accountSettingsService.SetTwoFactorAsync(
                userId,
                request.Enabled,
                cancellationToken));
        }
        catch (InvalidOperationException exception)
        {
            ModelState.AddModelError(string.Empty, exception.Message);
            return ValidationProblem(ModelState);
        }
    }

    [HttpGet("sessions")]
    [ProducesResponseType<IReadOnlyList<AccountSessionResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSessions(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId) ||
            !Guid.TryParse(
                User.FindFirst(JwtRegisteredClaimNames.Jti)?.Value,
                out var currentSessionId))
        {
            return Unauthorized();
        }

        return Ok(await accountSettingsService.GetSessionsAsync(
            userId,
            currentSessionId,
            cancellationToken));
    }

    [HttpDelete("sessions/{sessionId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RevokeSession(
        Guid sessionId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        if (!await accountSettingsService.RevokeSessionAsync(
                userId,
                sessionId,
                cancellationToken))
        {
            return NotFound();
        }

        if (User.FindFirst(JwtRegisteredClaimNames.Jti)?.Value ==
            sessionId.ToString())
        {
            DeleteAuthCookie();
        }

        return NoContent();
    }

    [HttpPost("deactivate")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Deactivate(
        DeactivateAccountRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        try
        {
            await accountSettingsService.DeactivateAsync(
                userId,
                request.Password,
                cancellationToken);
            DeleteAuthCookie();
            return NoContent();
        }
        catch (UnauthorizedAccessException)
        {
            ModelState.AddModelError("password", "The password is incorrect.");
            return ValidationProblem(ModelState);
        }
    }

    private void DeleteAuthCookie()
    {
        Response.Cookies.Delete(AuthCookieDefaults.Name, new CookieOptions
        {
            HttpOnly = true,
            Secure = !environment.IsDevelopment() || Request.IsHttps,
            SameSite = SameSiteMode.Lax,
            Path = AuthCookieDefaults.Path
        });
    }
}
