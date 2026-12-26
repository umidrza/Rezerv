using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Rezerv.Application.DTOs.Auth;
using Rezerv.Application.Interfaces;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Settings;

namespace Rezerv.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly JwtSettings _jwtSettings;
    private readonly IEmailSender? _emailSender;
    private readonly EmailSettings _emailSettings;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager,
        IOptions<JwtSettings> jwtOptions,
        IEmailSender? emailSender = null,
        IOptions<EmailSettings>? emailOptions = null)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _jwtSettings = jwtOptions.Value;
        _emailSender = emailSender;
        _emailSettings = emailOptions?.Value ?? new EmailSettings();
    }

    public async Task<AuthResponseDto> RegisterAsync(
        RegisterDto dto,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var user = new ApplicationUser
        {
            UserName = dto.Email,
            Email = dto.Email,
            FullName = dto.FullName
        };

        var result = await _userManager.CreateAsync(user, dto.Password);

        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                string.Join(", ", result.Errors.Select(e => e.Description)));
        }

        var roleResult = await _userManager.AddToRoleAsync(
            user,
            "Customer");
        cancellationToken.ThrowIfCancellationRequested();

        if (!roleResult.Succeeded)
        {
            var roleErrors = string.Join(
                ", ",
                roleResult.Errors.Select(error => error.Description));

            var deleteResult = await _userManager.DeleteAsync(user);
            cancellationToken.ThrowIfCancellationRequested();

            if (!deleteResult.Succeeded)
            {
                var rollbackErrors = string.Join(
                    ", ",
                    deleteResult.Errors.Select(error => error.Description));

                throw new InvalidOperationException(
                    $"Customer role could not be assigned: {roleErrors}. " +
                    $"Rollback failed: {rollbackErrors}");
            }

            throw new InvalidOperationException(
                $"Customer role could not be assigned: {roleErrors}");
        }

        await SendEmailVerificationAsync(user, cancellationToken);

        var roles = await _userManager.GetRolesAsync(user);
        cancellationToken.ThrowIfCancellationRequested();
        return new AuthResponseDto(
            new AuthUserDto(
                user.Id,
                user.Email ?? string.Empty,
                user.FullName,
                roles.ToArray()),
            string.Empty);
    }

    public async Task<AuthResponseDto> LoginAsync(
        LoginDto dto,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var user = await _userManager.FindByEmailAsync(dto.Email);
        cancellationToken.ThrowIfCancellationRequested();

        if (user == null)
        {
            throw new UnauthorizedAccessException("Invalid email or password.");
        }

        if (!user.EmailConfirmed)
        {
            throw new UnauthorizedAccessException(
                "Please verify your email address before signing in.");
        }

        var result = await _signInManager.CheckPasswordSignInAsync(
            user,
            dto.Password,
            lockoutOnFailure: true);
        cancellationToken.ThrowIfCancellationRequested();

        if (!result.Succeeded)
            throw new UnauthorizedAccessException("Invalid email or password.");

        return await GenerateTokenAsync(
            user,
            dto.RememberMe,
            cancellationToken);
    }

    public async Task<AuthUserDto?> GetCurrentUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var user = await _userManager.FindByIdAsync(userId.ToString());
        cancellationToken.ThrowIfCancellationRequested();
        if (user is null)
            return null;

        var roles = await _userManager.GetRolesAsync(user);
        cancellationToken.ThrowIfCancellationRequested();
        return new AuthUserDto(
            user.Id,
            user.Email ?? string.Empty,
            user.FullName,
            roles.ToArray());
    }

    public async Task VerifyEmailAsync(
        VerifyEmailDto dto,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        cancellationToken.ThrowIfCancellationRequested();
        if (user is null || user.EmailConfirmed)
            throw new InvalidOperationException("Email verification failed.");

        var result = await _userManager.ConfirmEmailAsync(user, dto.Token);
        cancellationToken.ThrowIfCancellationRequested();
        if (!result.Succeeded)
            throw new InvalidOperationException("Email verification failed.");
    }

    public async Task ResendEmailVerificationAsync(
        ResendEmailVerificationDto dto,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        cancellationToken.ThrowIfCancellationRequested();

        if (user is null || user.EmailConfirmed)
            return;

        await SendEmailVerificationAsync(user, cancellationToken);
    }

    public async Task ForgotPasswordAsync(
        ForgotPasswordDto dto,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        cancellationToken.ThrowIfCancellationRequested();
        if (user is null || user.Email is null)
            return;

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        cancellationToken.ThrowIfCancellationRequested();
        var link = BuildFrontendLink(
            "/reset-password",
            ("email", user.Email),
            ("token", token));

        if (_emailSender is not null)
        {
            await _emailSender.SendAsync(
                user.Email,
                "Reset your Rezerv password",
                $"<p>We received a request to reset your Rezerv password.</p>" +
                $"<p><a href=\"{link}\">Reset password</a></p>" +
                "<p>If you did not request this, you can ignore this email.</p>",
                cancellationToken);
        }
    }

    public async Task ResetPasswordAsync(
        ResetPasswordDto dto,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        cancellationToken.ThrowIfCancellationRequested();
        if (user is null)
            throw new InvalidOperationException("Password reset failed.");

        var result = await _userManager.ResetPasswordAsync(
            user,
            dto.Token,
            dto.NewPassword);
        cancellationToken.ThrowIfCancellationRequested();
        if (!result.Succeeded)
        {
            throw new InvalidOperationException("Password reset failed.");
        }

        var stampResult = await _userManager.UpdateSecurityStampAsync(user);
        cancellationToken.ThrowIfCancellationRequested();
        if (!stampResult.Succeeded)
            throw new InvalidOperationException(
                "User security stamp could not be refreshed.");
    }

    private async Task SendEmailVerificationAsync(
        ApplicationUser user,
        CancellationToken cancellationToken)
    {
        if (_emailSender is null ||
            string.IsNullOrWhiteSpace(user.Email))
        {
            return;
        }

        var token = await _userManager.GenerateEmailConfirmationTokenAsync(user);
        cancellationToken.ThrowIfCancellationRequested();
        var link = BuildFrontendLink(
            "/verify-email",
            ("email", user.Email),
            ("token", token));

        await _emailSender.SendAsync(
            user.Email,
            "Verify your Rezerv email",
            $"<p>Welcome to Rezerv, {System.Net.WebUtility.HtmlEncode(user.FullName)}.</p>" +
            $"<p><a href=\"{link}\">Verify email address</a></p>" +
            "<p>If you did not create an account, you can ignore this email.</p>",
            cancellationToken);
    }

    private string BuildFrontendLink(
        string path,
        params (string Key, string Value)[] parameters)
    {
        var baseUrl = _emailSettings.FrontendBaseUrl.TrimEnd('/');
        var query = string.Join(
            "&",
            parameters.Select(parameter =>
                $"{Uri.EscapeDataString(parameter.Key)}={Uri.EscapeDataString(parameter.Value)}"));

        return $"{baseUrl}{path}#{query}";
    }

    private async Task<AuthResponseDto> GenerateTokenAsync(
        ApplicationUser user,
        bool rememberMe,
        CancellationToken cancellationToken)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email!),
            new(JwtRegisteredClaimNames.Name, user.FullName),
            new("security_stamp", user.SecurityStamp ?? string.Empty)
        };

        var roles = await _userManager.GetRolesAsync(user);
        cancellationToken.ThrowIfCancellationRequested();

        foreach (var role in roles)
        {
            claims.Add(new Claim("role", role));
        }

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_jwtSettings.Secret));

        var credentials = new SigningCredentials(
            key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _jwtSettings.Issuer,
            audience: _jwtSettings.Audience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(
                rememberMe
                    ? 60 * 24 * 30
                    : _jwtSettings.ExpirationInMinutes),
            signingCredentials: credentials);

        var userDto = new AuthUserDto(
            user.Id,
            user.Email!,
            user.FullName,
            roles.ToArray());

        return new AuthResponseDto(
            userDto,
            new JwtSecurityTokenHandler().WriteToken(token));
    }
}
