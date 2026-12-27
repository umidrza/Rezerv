using Rezerv.Application.DTOs.Dashboard;

namespace Rezerv.Application.Interfaces;

public interface IManagerDashboardRepository
{
    Task<ManagerDashboardAnalyticsDto> GetAnalyticsAsync(
        Guid managerId,
        DateTimeOffset utcNow,
        CancellationToken cancellationToken = default);
}
