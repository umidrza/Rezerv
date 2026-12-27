namespace Rezerv.Domain.Entities;

public sealed class LoginChallenge
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public bool RememberMe { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public DateTimeOffset ExpiresAt { get; set; }

    public DateTimeOffset? LastCodeSentAt { get; set; }

    public int FailedAttempts { get; set; }

    public int Version { get; set; }

    public string? Channel { get; set; }
}
