using Microsoft.AspNetCore.Http;
using Rezerv.Application.DTOs.HotelRegistration;

namespace Rezerv.Application.Interfaces;

public interface IHotelRegistrationService
{
    Task<HotelRegistrationDto> SaveDraftAsync(
        Guid managerId,
        Guid? registrationId,
        HotelRegistrationDataDto data,
        CancellationToken cancellationToken = default);
    Task<IReadOnlyList<HotelRegistrationDto>> GetMineAsync(
        Guid managerId,
        CancellationToken cancellationToken = default);
    Task<HotelRegistrationDto> GetMineByIdAsync(
        Guid managerId,
        Guid registrationId,
        CancellationToken cancellationToken = default);
    Task<HotelRegistrationImageDto> UploadImageAsync(
        Guid managerId,
        Guid registrationId,
        IFormFile file,
        CancellationToken cancellationToken = default);
    Task<HotelRegistrationDto> SubmitForReviewAsync(
        Guid managerId,
        Guid registrationId,
        CancellationToken cancellationToken = default);
    Task<IReadOnlyList<HotelRegistrationDto>> GetPendingAsync(
        CancellationToken cancellationToken = default);
    Task<HotelRegistrationDto> ApproveAsync(
        Guid registrationId,
        CancellationToken cancellationToken = default);
    Task<HotelRegistrationDto> RejectAsync(
        Guid registrationId,
        string reason,
        CancellationToken cancellationToken = default);
}
