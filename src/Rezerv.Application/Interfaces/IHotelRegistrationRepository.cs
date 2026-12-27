using Rezerv.Domain.Entities;

namespace Rezerv.Application.Interfaces;

public interface IHotelRegistrationRepository
{
    Task AddAsync(
        HotelRegistration registration,
        CancellationToken cancellationToken = default);
    Task<HotelRegistration?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);
    Task<HotelRegistration?> GetByIdForManagerAsync(
        Guid id,
        Guid managerId,
        CancellationToken cancellationToken = default);
    Task<List<HotelRegistration>> GetByManagerIdAsync(
        Guid managerId,
        CancellationToken cancellationToken = default);
    Task<List<HotelRegistration>> GetPendingAsync(
        CancellationToken cancellationToken = default);
    Task UpdateAsync(
        HotelRegistration registration,
        CancellationToken cancellationToken = default);
    Task ApproveAsync(
        HotelRegistration registration,
        Hotel hotel,
        HotelManager manager,
        CancellationToken cancellationToken = default);
}
