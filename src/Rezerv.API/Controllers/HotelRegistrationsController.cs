using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rezerv.Application.Constants;
using Rezerv.Application.DTOs.HotelRegistration;
using Rezerv.Application.Interfaces;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/hotel-registrations")]
public sealed class HotelRegistrationsController : ApiControllerBase
{
    private readonly IHotelRegistrationService _registrationService;

    public HotelRegistrationsController(
        IHotelRegistrationService registrationService)
    {
        _registrationService = registrationService;
    }

    [HttpPost("drafts")]
    [Authorize(Roles = "HotelManager")]
    [EndpointSummary("Create a hotel registration draft")]
    [ProducesResponseType(typeof(HotelRegistrationDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateDraft(
        [FromBody] SaveHotelRegistrationDraftDto request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var managerId))
            return Unauthorized();

        var registration = await _registrationService.SaveDraftAsync(
            managerId,
            null,
            request.Data,
            cancellationToken);
        return CreatedAtAction(
            nameof(GetMineById),
            new { id = registration.Id },
            registration);
    }

    [HttpPut("{id:guid}/draft")]
    [Authorize(Roles = "HotelManager")]
    [EndpointSummary("Update a hotel registration draft")]
    [ProducesResponseType(typeof(HotelRegistrationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateDraft(
        Guid id,
        [FromBody] SaveHotelRegistrationDraftDto request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var managerId))
            return Unauthorized();

        var registration = await _registrationService.SaveDraftAsync(
            managerId,
            id,
            request.Data,
            cancellationToken);
        return Ok(registration);
    }

    [HttpGet("mine")]
    [Authorize(Roles = "HotelManager")]
    [EndpointSummary("List the current manager's hotel registrations")]
    [ProducesResponseType(typeof(IReadOnlyList<HotelRegistrationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMine(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var managerId))
            return Unauthorized();

        var registrations = await _registrationService.GetMineAsync(
            managerId,
            cancellationToken);
        return Ok(registrations);
    }

    [HttpGet("mine/{id:guid}")]
    [Authorize(Roles = "HotelManager")]
    [EndpointSummary("Get one of the current manager's hotel registrations")]
    [ProducesResponseType(typeof(HotelRegistrationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetMineById(
        Guid id,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var managerId))
            return Unauthorized();

        var registration = await _registrationService.GetMineByIdAsync(
            managerId,
            id,
            cancellationToken);
        return Ok(registration);
    }

    [HttpPost("{id:guid}/images")]
    [Authorize(Roles = "HotelManager")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(ImageUploadLimits.MaxMultipartRequestSizeBytes)]
    [RequestFormLimits(
        MultipartBodyLengthLimit = ImageUploadLimits.MaxMultipartRequestSizeBytes)]
    [EndpointSummary("Upload an image for a hotel registration draft")]
    [ProducesResponseType(
        typeof(HotelRegistrationImageDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UploadImage(
        Guid id,
        [FromForm] IFormFile file,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var managerId))
            return Unauthorized();

        var image = await _registrationService.UploadImageAsync(
            managerId,
            id,
            file,
            cancellationToken);
        return Ok(image);
    }

    [HttpPost("{id:guid}/submit")]
    [Authorize(Roles = "HotelManager")]
    [EndpointSummary("Submit a completed hotel registration for review")]
    [ProducesResponseType(typeof(HotelRegistrationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> SubmitForReview(
        Guid id,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var managerId))
            return Unauthorized();

        var registration = await _registrationService.SubmitForReviewAsync(
            managerId,
            id,
            cancellationToken);
        return Ok(registration);
    }

    [HttpGet("pending")]
    [Authorize(Roles = "Admin")]
    [EndpointSummary("List hotel registrations awaiting administrator review")]
    [ProducesResponseType(typeof(IReadOnlyList<HotelRegistrationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPending(
        CancellationToken cancellationToken)
    {
        var registrations = await _registrationService.GetPendingAsync(
            cancellationToken);
        return Ok(registrations);
    }

    [HttpPost("{id:guid}/approve")]
    [Authorize(Roles = "Admin")]
    [EndpointSummary("Approve a pending hotel registration")]
    [ProducesResponseType(typeof(HotelRegistrationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Approve(
        Guid id,
        CancellationToken cancellationToken)
    {
        var registration = await _registrationService.ApproveAsync(
            id,
            cancellationToken);
        return Ok(registration);
    }

    [HttpPost("{id:guid}/reject")]
    [Authorize(Roles = "Admin")]
    [EndpointSummary("Reject a pending hotel registration")]
    [ProducesResponseType(typeof(HotelRegistrationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Reject(
        Guid id,
        [FromBody] RejectHotelRegistrationDto request,
        CancellationToken cancellationToken)
    {
        var registration = await _registrationService.RejectAsync(
            id,
            request.Reason,
            cancellationToken);
        return Ok(registration);
    }
}
