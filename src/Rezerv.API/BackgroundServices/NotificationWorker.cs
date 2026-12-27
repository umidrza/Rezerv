using Rezerv.Application.Interfaces;

namespace Rezerv.API.BackgroundServices;

public sealed class NotificationWorker(
    IServiceScopeFactory scopeFactory,
    ILogger<NotificationWorker> logger) : BackgroundService
{
    private static readonly TimeSpan ProcessInterval = TimeSpan.FromMinutes(15);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await ProcessNotificationsAsync(stoppingToken);

        using var timer = new PeriodicTimer(ProcessInterval);

        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                await ProcessNotificationsAsync(stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
        }
    }

    private async Task ProcessNotificationsAsync(
        CancellationToken cancellationToken)
    {
        try
        {
            await using var scope = scopeFactory.CreateAsyncScope();
            var notificationService = scope.ServiceProvider
                .GetRequiredService<IInAppNotificationService>();

            await notificationService.ProcessScheduledNotificationsAsync(
                DateTimeOffset.UtcNow,
                cancellationToken);
        }
        catch (OperationCanceledException) when (
            cancellationToken.IsCancellationRequested)
        {
        }
        catch (Exception exception)
        {
            logger.LogError(
                exception,
                "Could not process scheduled in-app notifications.");
        }
    }
}
