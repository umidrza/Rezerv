using Rezerv.Application.DTOs.AccountSettings;

namespace Rezerv.Application.Interfaces;

public interface IAccountSettingsService
{
    Task<AccountSettingsResponse> GetAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<AccountSettingsResponse> UpdatePreferencesAsync(
        Guid userId,
        UpdateAccountPreferencesRequest request,
        CancellationToken cancellationToken = default);

    Task ChangePasswordAsync(
        Guid userId,
        string currentPassword,
        string newPassword,
        CancellationToken cancellationToken = default);

    Task SendPhoneVerificationAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task ConfirmPhoneVerificationAsync(
        Guid userId,
        string code,
        CancellationToken cancellationToken = default);

    Task<AccountSettingsResponse> SetTwoFactorAsync(
        Guid userId,
        bool enabled,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<AccountSessionResponse>> GetSessionsAsync(
        Guid userId,
        Guid currentSessionId,
        CancellationToken cancellationToken = default);

    Task<bool> RevokeSessionAsync(
        Guid userId,
        Guid sessionId,
        CancellationToken cancellationToken = default);

    Task DeactivateAsync(
        Guid userId,
        string password,
        CancellationToken cancellationToken = default);

    Task RegisterSessionAsync(
        Guid userId,
        Guid sessionId,
        string? userAgent,
        CancellationToken cancellationToken = default);

    Task<bool> IsSessionActiveAsync(
        Guid userId,
        Guid sessionId,
        CancellationToken cancellationToken = default);

    Task RevokeOtherSessionsAsync(
        Guid userId,
        Guid exceptSessionId,
        CancellationToken cancellationToken = default);

    Task RevokeAllSessionsAsync(
        Guid userId,
        CancellationToken cancellationToken = default);
}
