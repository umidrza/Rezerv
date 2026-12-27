using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Rezerv.Application.DTOs.AccountSettings;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Entities;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Identity;

namespace Rezerv.Infrastructure.Services;

public sealed class AccountSettingsService(
    ApplicationDbContext context,
    UserManager<ApplicationUser> userManager,
    ISmsSender smsSender) : IAccountSettingsService
{
    private static readonly HashSet<string> SupportedLanguages =
        ["en", "az", "tr", "ru"];

    public async Task<AccountSettingsResponse> GetAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var user = await GetUserAsync(userId, cancellationToken);
        return Map(user);
    }

    public async Task<AccountSettingsResponse> UpdatePreferencesAsync(
        Guid userId,
        UpdateAccountPreferencesRequest request,
        CancellationToken cancellationToken = default)
    {
        if (!SupportedLanguages.Contains(request.Language) ||
            request.Currency != "USD")
        {
            throw new ArgumentException("The selected preferences are not supported.");
        }

        var user = await GetUserAsync(userId, cancellationToken);
        user.Language = request.Language;
        user.Currency = request.Currency;
        await UpdateUserAsync(user, cancellationToken);
        return Map(user);
    }

    public async Task ChangePasswordAsync(
        Guid userId,
        string currentPassword,
        string newPassword,
        CancellationToken cancellationToken = default)
    {
        var user = await GetUserAsync(userId, cancellationToken);
        var result = await userManager.ChangePasswordAsync(
            user,
            currentPassword,
            newPassword);
        cancellationToken.ThrowIfCancellationRequested();

        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                string.Join(", ", result.Errors.Select(error => error.Description)));
        }

        await RevokeAllSessionsAsync(userId, cancellationToken);
    }

    public async Task SendPhoneVerificationAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var user = await GetUserAsync(userId, cancellationToken);
        if (string.IsNullOrWhiteSpace(user.PhoneNumber))
            throw new InvalidOperationException("Add a phone number to your profile first.");
        if (user.PhoneNumberConfirmed)
            throw new InvalidOperationException("This phone number is already verified.");

        var code = await userManager.GenerateChangePhoneNumberTokenAsync(
            user,
            user.PhoneNumber);
        cancellationToken.ThrowIfCancellationRequested();

        await smsSender.SendAsync(
            user.PhoneNumber,
            $"Your Rezerv verification code is {code}. It expires shortly.",
            cancellationToken);
    }

    public async Task ConfirmPhoneVerificationAsync(
        Guid userId,
        string code,
        CancellationToken cancellationToken = default)
    {
        var user = await GetUserAsync(userId, cancellationToken);
        if (string.IsNullOrWhiteSpace(user.PhoneNumber))
            throw new InvalidOperationException("Add a phone number to your profile first.");

        var result = await userManager.ChangePhoneNumberAsync(
            user,
            user.PhoneNumber,
            code);
        cancellationToken.ThrowIfCancellationRequested();

        if (!result.Succeeded)
            throw new InvalidOperationException("The phone verification code is invalid or expired.");
    }

    public async Task<AccountSettingsResponse> SetTwoFactorAsync(
        Guid userId,
        bool enabled,
        CancellationToken cancellationToken = default)
    {
        var user = await GetUserAsync(userId, cancellationToken);
        if (enabled && (!user.EmailConfirmed || !user.PhoneNumberConfirmed))
        {
            throw new InvalidOperationException(
                "Verify your email address and phone number before enabling two-factor authentication.");
        }

        var result = await userManager.SetTwoFactorEnabledAsync(user, enabled);
        cancellationToken.ThrowIfCancellationRequested();
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                string.Join(", ", result.Errors.Select(error => error.Description)));
        }

        return Map(user);
    }

    public async Task<IReadOnlyList<AccountSessionResponse>> GetSessionsAsync(
        Guid userId,
        Guid currentSessionId,
        CancellationToken cancellationToken = default)
    {
        return await context.UserSessions
            .AsNoTracking()
            .Where(session => session.UserId == userId && session.RevokedAt == null)
            .OrderByDescending(session => session.CreatedAt)
            .Select(session => new AccountSessionResponse(
                session.Id,
                session.UserAgent,
                session.CreatedAt,
                session.Id == currentSessionId))
            .ToListAsync(cancellationToken);
    }

    public async Task<bool> RevokeSessionAsync(
        Guid userId,
        Guid sessionId,
        CancellationToken cancellationToken = default)
    {
        var session = await context.UserSessions
            .FirstOrDefaultAsync(
                item => item.Id == sessionId &&
                    item.UserId == userId &&
                    item.RevokedAt == null,
                cancellationToken);
        if (session is null)
            return false;

        session.RevokedAt = DateTimeOffset.UtcNow;
        await context.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task DeactivateAsync(
        Guid userId,
        string password,
        CancellationToken cancellationToken = default)
    {
        var user = await GetUserAsync(userId, cancellationToken);
        if (!await userManager.CheckPasswordAsync(user, password))
            throw new UnauthorizedAccessException("The password is incorrect.");
        cancellationToken.ThrowIfCancellationRequested();

        user.IsActive = false;
        user.SecurityStamp = Guid.NewGuid().ToString();
        await UpdateUserAsync(user, cancellationToken);
        await RevokeAllSessionsAsync(userId, cancellationToken);
    }

    public async Task RegisterSessionAsync(
        Guid userId,
        Guid sessionId,
        string? userAgent,
        CancellationToken cancellationToken = default)
    {
        await context.UserSessions.AddAsync(
            new UserSession
            {
                Id = sessionId,
                UserId = userId,
                UserAgent = userAgent is null
                    ? string.Empty
                    : userAgent[..Math.Min(userAgent.Length, 512)],
                CreatedAt = DateTimeOffset.UtcNow
            },
            cancellationToken);
        await context.SaveChangesAsync(cancellationToken);
    }

    public Task<bool> IsSessionActiveAsync(
        Guid userId,
        Guid sessionId,
        CancellationToken cancellationToken = default) =>
        context.UserSessions
            .AsNoTracking()
            .AnyAsync(
                session => session.Id == sessionId &&
                    session.UserId == userId &&
                    session.RevokedAt == null,
                cancellationToken);

    public async Task RevokeOtherSessionsAsync(
        Guid userId,
        Guid exceptSessionId,
        CancellationToken cancellationToken = default)
    {
        await context.UserSessions
            .Where(session =>
                session.UserId == userId &&
                session.Id != exceptSessionId &&
                session.RevokedAt == null)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(
                    session => session.RevokedAt,
                    DateTimeOffset.UtcNow),
                cancellationToken);
    }

    public async Task RevokeAllSessionsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await context.UserSessions
            .Where(session => session.UserId == userId && session.RevokedAt == null)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(
                    session => session.RevokedAt,
                    DateTimeOffset.UtcNow),
                cancellationToken);
    }

    private async Task<ApplicationUser> GetUserAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var user = await userManager.FindByIdAsync(userId.ToString());
        cancellationToken.ThrowIfCancellationRequested();
        return user ?? throw new KeyNotFoundException("Account was not found.");
    }

    private async Task UpdateUserAsync(
        ApplicationUser user,
        CancellationToken cancellationToken)
    {
        var result = await userManager.UpdateAsync(user);
        cancellationToken.ThrowIfCancellationRequested();
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                string.Join(", ", result.Errors.Select(error => error.Description)));
        }
    }

    private static AccountSettingsResponse Map(ApplicationUser user) =>
        new(
            user.Language,
            user.Currency,
            user.TwoFactorEnabled,
            user.Email ?? string.Empty,
            user.EmailConfirmed,
            user.PhoneNumber,
            user.PhoneNumberConfirmed);
}
