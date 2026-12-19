using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rezerv.Application.Constants;
using Rezerv.Application.DTOs.Room;
using Rezerv.Application.Interfaces;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/room-images")]
public class RoomImagesController : ApiControllerBase
{
    private readonly IRoomImageService _roomImageService;

    public RoomImagesController(IRoomImageService roomImageService)
    {
        _roomImageService = roomImageService;
    }

    [HttpPost]
    [Authorize(Roles = "Admin,HotelManager")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(ImageUploadLimits.MaxMultipartRequestSizeBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = ImageUploadLimits.MaxMultipartRequestSizeBytes)]
    public async Task<IActionResult> AddImages(
        [FromForm] Guid roomId,
        [FromForm] IFormFileCollection files,
        [FromForm] string? altText,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();
        if (files.Count == 0)
            return BadRequest("At least one image file is required.");

        var results = new List<RoomImageDto>();
        foreach (var file in files)
        {
            results.Add(await _roomImageService.AddImageAsync(
                new CreateRoomImageDto { RoomId = roomId, File = file, AltText = altText },
                userId,
                User.IsInRole("Admin"),
                cancellationToken));
        }

        return Ok(results);
    }

    [HttpGet("room/{roomId:guid}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetImages(Guid roomId, CancellationToken cancellationToken) =>
        Ok(await _roomImageService.GetImagesAsync(roomId, cancellationToken));

    [HttpPut("{roomId:guid}/{imageId:guid}/primary")]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> SetPrimary(Guid roomId, Guid imageId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();
        await _roomImageService.SetPrimaryAsync(roomId, imageId, userId, User.IsInRole("Admin"), cancellationToken);
        return NoContent();
    }

    [HttpPut("{roomId:guid}/reorder")]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> Reorder(Guid roomId, ReorderRoomImagesDto dto, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();
        await _roomImageService.ReorderAsync(roomId, dto, userId, User.IsInRole("Admin"), cancellationToken);
        return NoContent();
    }

    [HttpDelete("{roomId:guid}/{imageId:guid}")]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> Delete(Guid roomId, Guid imageId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();
        await _roomImageService.DeleteAsync(roomId, imageId, userId, User.IsInRole("Admin"), cancellationToken);
        return NoContent();
    }
}
