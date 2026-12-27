using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Repositories;

namespace Rezerv.Tests;

public sealed class NotificationRepositoryTests
{
    [Fact]
    public async Task ReadAndCountOperationsAreScopedToTheNotificationOwner()
    {
        await using var database = await TestDatabase.CreateAsync();
        var firstUserId = await database.AddUserAsync();
        var secondUserId = await database.AddUserAsync();
        var firstUnread = CreateNotification(
            firstUserId,
            NotificationCategory.Bookings,
            DateTimeOffset.UtcNow);
        var firstRead = CreateNotification(
            firstUserId,
            NotificationCategory.Security,
            DateTimeOffset.UtcNow.AddMinutes(-1),
            isRead: true);
        var otherUserUnread = CreateNotification(
            secondUserId,
            NotificationCategory.PriceAlerts,
            DateTimeOffset.UtcNow);
        database.Context.UserNotifications.AddRange(
            firstUnread,
            firstRead,
            otherUserUnread);
        await database.Context.SaveChangesAsync();
        var repository = new NotificationRepository(database.Context);

        var counts = await repository.GetCountsByUserIdAsync(firstUserId);
        Assert.Equal(2, counts.TotalCount);
        Assert.Equal(1, counts.UnreadCount);
        Assert.Equal(1, counts.BookingCount);
        Assert.Equal(0, counts.PriceAlertCount);
        Assert.Equal(1, counts.SecurityCount);

        Assert.True(await repository.MarkReadAsync(
            firstUserId,
            firstUnread.Id));
        Assert.False(await repository.MarkReadAsync(
            firstUserId,
            otherUserUnread.Id));

        await repository.MarkAllReadAsync(firstUserId);
        Assert.Equal(0, await repository.GetUnreadCountByUserIdAsync(firstUserId));
        Assert.Equal(1, await repository.GetUnreadCountByUserIdAsync(secondUserId));
    }

    [Fact]
    public async Task AddIfNotExistsAsyncPersistsOnlyOneDeduplicatedNotification()
    {
        await using var database = await TestDatabase.CreateAsync();
        var userId = await database.AddUserAsync();
        var repository = new NotificationRepository(database.Context);
        var notification = CreateNotification(
            userId,
            NotificationCategory.Bookings,
            DateTimeOffset.UtcNow);
        notification.DeduplicationKey = "booking-reminder:one";

        await repository.AddIfNotExistsAsync(notification);
        var duplicate = CreateNotification(
            userId,
            NotificationCategory.Bookings,
            DateTimeOffset.UtcNow);
        duplicate.DeduplicationKey = notification.DeduplicationKey;
        await repository.AddIfNotExistsAsync(duplicate);

        Assert.Equal(
            1,
            await database.Context.UserNotifications.CountAsync(
                item => item.UserId == userId));
    }

    [Fact]
    public async Task SavePreferencesAsyncCreatesAndUpdatesUserPreferences()
    {
        await using var database = await TestDatabase.CreateAsync();
        var userId = await database.AddUserAsync();
        var repository = new NotificationRepository(database.Context);

        await repository.SavePreferencesAsync(new UserNotificationPreferences
        {
            UserId = userId,
            BookingNotificationsEnabled = false,
            PriceAlertsEnabled = true,
            SecurityNotificationsEnabled = true
        });
        await repository.SavePreferencesAsync(new UserNotificationPreferences
        {
            UserId = userId,
            BookingNotificationsEnabled = false,
            PriceAlertsEnabled = false,
            SecurityNotificationsEnabled = true
        });

        var preferences = await repository.GetPreferencesAsync(userId);
        Assert.NotNull(preferences);
        Assert.False(preferences.BookingNotificationsEnabled);
        Assert.False(preferences.PriceAlertsEnabled);
        Assert.True(preferences.SecurityNotificationsEnabled);
    }

    private static UserNotification CreateNotification(
        Guid userId,
        NotificationCategory category,
        DateTimeOffset createdAt,
        bool isRead = false) =>
        new()
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Category = category,
            Title = "Test notification",
            Message = "Test message",
            IsRead = isRead,
            CreatedAt = createdAt
        };

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly SqliteConnection _connection;

        private TestDatabase(
            SqliteConnection connection,
            ApplicationDbContext context)
        {
            _connection = connection;
            Context = context;
        }

        public ApplicationDbContext Context { get; }

        public static async Task<TestDatabase> CreateAsync()
        {
            var connection = new SqliteConnection("Data Source=:memory:");
            await connection.OpenAsync();
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseSqlite(connection)
                .Options;
            var context = new ApplicationDbContext(options);
            await context.Database.EnsureCreatedAsync();
            return new TestDatabase(connection, context);
        }

        public async Task<Guid> AddUserAsync()
        {
            var userId = Guid.NewGuid();
            var user = new ApplicationUser
            {
                Id = userId,
                UserName = $"{userId:N}@test.local",
                NormalizedUserName = $"{userId:N}@TEST.LOCAL",
                Email = $"{userId:N}@test.local",
                NormalizedEmail = $"{userId:N}@TEST.LOCAL",
                SecurityStamp = Guid.NewGuid().ToString()
            };
            Context.Users.Add(user);
            await Context.SaveChangesAsync();
            return userId;
        }

        public async ValueTask DisposeAsync()
        {
            await Context.DisposeAsync();
            await _connection.DisposeAsync();
        }
    }
}
