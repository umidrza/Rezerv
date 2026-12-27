using Rezerv.Application.DTOs.Profile;

namespace Rezerv.Application.Interfaces;

public interface IUserProfileService
{
    Task<UserProfileResponse?> GetProfileAsync(
        Guid userId,
        CancellationToken cancellationToken);

    Task<UserProfileResponse?> UpdatePersonalInformationAsync(
        Guid userId,
        UpdatePersonalInformationRequest request,
        CancellationToken cancellationToken);

    Task<UserProfileResponse?> UpdateStayPreferencesAsync(
        Guid userId,
        UpdateStayPreferencesRequest request,
        CancellationToken cancellationToken);
}
