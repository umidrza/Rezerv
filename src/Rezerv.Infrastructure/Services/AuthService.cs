using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Rezerv.Application.DTOs.Auth;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Entities;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Settings;

namespace Rezerv.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly JwtSettings _jwtSettings;
    private readonly IEmailSender? _emailSender;
    private readonly ISmsSender _smsSender;
    private readonly ApplicationDbContext _context;
    private readonly EmailSettings _emailSettings;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager,
        IOptions<JwtSettings> jwtOptions,
        ApplicationDbContext context,
        ISmsSender smsSender,
        IEmailSender? emailSender = null,
        IOptions<EmailSettings>? emailOptions = null)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _jwtSettings = jwtOptions.Value;
        _context = context;
        _smsSender = smsSender;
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

    public async Task<AuthLoginResult> LoginAsync(
        LoginDto dto,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var user = await _userManager.FindByEmailAsync(dto.Email);
        cancellationToken.ThrowIfCancellationRequested();

        if (user is null || !user.IsActive)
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

        if (user.TwoFactorEnabled)
        {
            var channels = new List<string>();
            if (user.EmailConfirmed)
                channels.Add("email");
            if (user.PhoneNumberConfirmed)
                channels.Add("sms");
            if (channels.Count == 0)
                throw new InvalidOperationException(
                    "No verified two-factor channel is available.");

            await _context.LoginChallenges
                .Where(challenge => challenge.UserId == user.Id)
                .ExecuteDeleteAsync(cancellationToken);
            var challengeId = Guid.NewGuid();
            await _context.LoginChallenges.AddAsync(
                new LoginChallenge
                {
                    Id = challengeId,
                    UserId = user.Id,
                    RememberMe = dto.RememberMe,
                    CreatedAt = DateTimeOffset.UtcNow,
                    ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(5)
                },
                cancellationToken);
            await _context.SaveChangesAsync(cancellationToken);

            return new AuthLoginResult(null, challengeId, channels);
        }

        return new AuthLoginResult(
            await GenerateTokenAsync(
            user,
            dto.RememberMe,
            cancellationToken),
            null,
            []);
    }

    public async Task SendTwoFactorCodeAsync(
        Guid challengeId,
        string channel,
        CancellationToken cancellationToken = default)
    {
        var challenge = await _context.LoginChallenges
            .FirstOrDefaultAsync(
                item => item.Id == challengeId,
                cancellationToken);
        if (challenge is null ||
            challenge.ExpiresAt <= DateTimeOffset.UtcNow ||
            challenge.FailedAttempts >= 5 ||
            (channel != "email" && channel != "sms"))
        {
            throw new UnauthorizedAccessException(
                "The sign-in challenge is invalid or expired.");
        }

        if (challenge.LastCodeSentAt is not null &&
            challenge.LastCodeSentAt > DateTimeOffset.UtcNow.AddSeconds(-30))
        {
            throw new InvalidOperationException(
                "Wait 30 seconds before requesting another verification code.");
        }

        var user = await _userManager.FindByIdAsync(challenge.UserId.ToString());
        cancellationToken.ThrowIfCancellationRequested();
        if (user is null || !user.IsActive || !user.TwoFactorEnabled)
            throw new UnauthorizedAccessException("The sign-in challenge is invalid.");

        string provider;
        if (channel == "email" && user.EmailConfirmed && user.Email is not null)
            provider = TokenOptions.DefaultEmailProvider;
        else if (channel == "sms" && user.PhoneNumberConfirmed &&
                 !string.IsNullOrWhiteSpace(user.PhoneNumber))
            provider = TokenOptions.DefaultPhoneProvider;
        else
            throw new UnauthorizedAccessException(
                "The selected verification channel is not available.");

        var code = await _userManager.GenerateTwoFactorTokenAsync(user, provider);
        cancellationToken.ThrowIfCancellationRequested();
        if (channel == "email")
        {
            if (_emailSender is null || !_emailSettings.Enabled)
                throw new InvalidOperationException(
                    "Email verification delivery is not configured.");

            await _emailSender.SendAsync(
                user.Email!,
                "Your Rezerv sign-in code",
                $"<p>Your Rezerv verification code is <strong>{WebUtility.HtmlEncode(code)}</strong>.</p><p>This sign-in code is valid for five minutes.</p>",
                cancellationToken);
        }
        else
        {
            await _smsSender.SendAsync(
                user.PhoneNumber!,
                $"Your Rezerv sign-in code is {code}. It is valid for five minutes.",
                cancellationToken);
        }

        challenge.Channel = channel;
        challenge.LastCodeSentAt = DateTimeOffset.UtcNow;
        challenge.Version++;
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task<AuthResponseDto> VerifyTwoFactorCodeAsync(
        Guid challengeId,
        string code,
        CancellationToken cancellationToken = default)
    {
        var challenge = await _context.LoginChallenges
            .FirstOrDefaultAsync(
                item => item.Id == challengeId,
                cancellationToken);
        if (challenge is null ||
            challenge.ExpiresAt <= DateTimeOffset.UtcNow ||
            challenge.FailedAttempts >= 5 ||
            challenge.Channel is null ||
            challenge.LastCodeSentAt is null)
        {
            throw new UnauthorizedAccessException(
                "The verification code is invalid or expired.");
        }

        var user = await _userManager.FindByIdAsync(challenge.UserId.ToString());
        cancellationToken.ThrowIfCancellationRequested();
        if (user is null || !user.IsActive || !user.TwoFactorEnabled)
            throw new UnauthorizedAccessException("The sign-in challenge is invalid.");

        var provider = challenge.Channel == "email"
            ? TokenOptions.DefaultEmailProvider
            : TokenOptions.DefaultPhoneProvider;
        var isValid = await _userManager.VerifyTwoFactorTokenAsync(
            user,
            provider,
            code);
        cancellationToken.ThrowIfCancellationRequested();
        if (!isValid)
        {
            challenge.FailedAttempts++;
            challenge.Version++;
            if (challenge.FailedAttempts >= 5)
                _context.LoginChallenges.Remove(challenge);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                throw new UnauthorizedAccessException(
                    "The verification code is invalid or expired.");
            }

            throw new UnauthorizedAccessException(
                "The verification code is invalid or expired.");
        }

        _context.LoginChallenges.Remove(challenge);
        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new UnauthorizedAccessException(
                "The verification code is invalid or expired.");
        }

        return await GenerateTokenAsync(
            user,
            challenge.RememberMe,
            cancellationToken);
    }

    public async Task<AuthUserDto?> GetCurrentUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var user = await _userManager.FindByIdAsync(userId.ToString());
        cancellationToken.ThrowIfCancellationRequested();
        if (user is null || !user.IsActive)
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
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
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
            new JwtSecurityTokenHandler().WriteToken(token),
            rememberMe);
    }
}
