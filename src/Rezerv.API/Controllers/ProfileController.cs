using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rezerv.Application.DTOs.Profile;
using Rezerv.Application.Interfaces;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/profile")]
[Authorize]
public sealed class ProfileController(
    IUserProfileService userProfileService) : ApiControllerBase
{
    [HttpGet]
    [ProducesResponseType<UserProfileResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfile(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var profile = await userProfileService.GetProfileAsync(
            userId,
            cancellationToken);
        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpPut("personal-information")]
    [ProducesResponseType<UserProfileResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdatePersonalInformation(
        UpdatePersonalInformationRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        if (request.DateOfBirth is { } dateOfBirth &&
            dateOfBirth > DateOnly.FromDateTime(DateTime.UtcNow))
        {
            ModelState.AddModelError(
                nameof(request.DateOfBirth),
                "Date of birth cannot be in the future.");
            return ValidationProblem(ModelState);
        }

        var profile = await userProfileService.UpdatePersonalInformationAsync(
            userId,
            request,
            cancellationToken);
        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpPut("stay-preferences")]
    [ProducesResponseType<UserProfileResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateStayPreferences(
        UpdateStayPreferencesRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var profile = await userProfileService.UpdateStayPreferencesAsync(
            userId,
            request,
            cancellationToken);
        return profile is null ? NotFound() : Ok(profile);
    }
}
