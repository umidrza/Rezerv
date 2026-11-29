using Rezerv.Application.DTOs.Auth;

namespace Rezerv.Application.Interfaces;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(
        RegisterDto dto,
        CancellationToken cancellationToken = default);

    Task<AuthResponseDto> LoginAsync(
        LoginDto dto,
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