using Rezerv.Application.DTOs.Auth;

namespace Rezerv.Application.Interfaces;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(
        RegisterDto dto,
        CancellationToken cancellationToken = default);

    Task<AuthLoginResult> LoginAsync(
        LoginDto dto,
        CancellationToken cancellationToken = default);

    Task SendTwoFactorCodeAsync(
        Guid challengeId,
        string channel,
        CancellationToken cancellationToken = default);

    Task<AuthResponseDto> VerifyTwoFactorCodeAsync(
        Guid challengeId,
        string code,
        CancellationToken cancellationToken = default);

    Task<AuthUserDto?> GetCurrentUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task VerifyEmailAsync(
        VerifyEmailDto dto,
        CancellationToken cancellationToken = default);

    Task ResendEmailVerificationAsync(
        ResendEmailVerificationDto dto,
        CancellationToken cancellationToken = default);

    Task ForgotPasswordAsync(
        ForgotPasswordDto dto,
        CancellationToken cancellationToken = default);

    Task ResetPasswordAsync(
        ResetPasswordDto dto,
        CancellationToken cancellationToken = default);
}