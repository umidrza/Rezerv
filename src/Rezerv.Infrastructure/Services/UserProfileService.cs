using Microsoft.AspNetCore.Identity;
using Rezerv.Application.DTOs.Profile;
using Rezerv.Application.Interfaces;
using Rezerv.Infrastructure.Identity;

namespace Rezerv.Infrastructure.Services;

public sealed class UserProfileService(
    UserManager<ApplicationUser> userManager) : IUserProfileService
{
    public async Task<UserProfileResponse?> GetProfileAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var user = await userManager.FindByIdAsync(userId.ToString());
        cancellationToken.ThrowIfCancellationRequested();
        return user is null ? null : ToResponse(user);
    }

    public async Task<UserProfileResponse?> UpdatePersonalInformationAsync(
        Guid userId,
        UpdatePersonalInformationRequest request,
        CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var user = await userManager.FindByIdAsync(userId.ToString());
        cancellationToken.ThrowIfCancellationRequested();
        if (user is null)
            return null;

        var phoneNumber = NormalizeOptional(request.PhoneNumber);
        if (!string.Equals(
                user.PhoneNumber,
                phoneNumber,
                StringComparison.Ordinal))
        {
            user.PhoneNumberConfirmed = false;
        }

        user.FullName =
            $"{request.FirstName.Trim()} {request.LastName.Trim()}";
        user.PhoneNumber = phoneNumber;
        user.DateOfBirth = request.DateOfBirth;
        user.CountryOrRegion = NormalizeOptional(request.CountryOrRegion);

        var result = await userManager.UpdateAsync(user);
        cancellationToken.ThrowIfCancellationRequested();
        EnsureSucceeded(result);
        return ToResponse(user);
    }

    public async Task<UserProfileResponse?> UpdateStayPreferencesAsync(
        Guid userId,
        UpdateStayPreferencesRequest request,
        CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var user = await userManager.FindByIdAsync(userId.ToString());
        cancellationToken.ThrowIfCancellationRequested();
        if (user is null)
            return null;

        user.PreferredBedType = NormalizeOptional(request.PreferredBedType);
        user.FloorPreference = NormalizeOptional(request.FloorPreference);
        user.SpecialRequests = NormalizeOptional(request.SpecialRequests);

        var result = await userManager.UpdateAsync(user);
        cancellationToken.ThrowIfCancellationRequested();
        EnsureSucceeded(result);
        return ToResponse(user);
    }

    private static UserProfileResponse ToResponse(ApplicationUser user)
    {
        var nameParts = user.FullName
            .Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);

        return new UserProfileResponse(
            nameParts.FirstOrDefault() ?? string.Empty,
            nameParts.Length > 1 ? nameParts[1] : string.Empty,
            user.Email ?? string.Empty,
            user.PhoneNumber,
            user.DateOfBirth,
            user.CountryOrRegion,
            user.PreferredBedType,
            user.FloorPreference,
            user.SpecialRequests);
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static void EnsureSucceeded(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                string.Join(", ", result.Errors.Select(error => error.Description)));
        }
    }
}
