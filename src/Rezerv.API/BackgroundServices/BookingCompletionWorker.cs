using Rezerv.Application.Interfaces;

namespace Rezerv.API.BackgroundServices;

public sealed class BookingCompletionWorker(
    IServiceScopeFactory scopeFactory,
    ILogger<BookingCompletionWorker> logger) : BackgroundService
{
    private static readonly TimeSpan CompletionInterval =
        TimeSpan.FromMinutes(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await CompleteExpiredBookingsAsync(stoppingToken);

        using var timer = new PeriodicTimer(CompletionInterval);

        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                await CompleteExpiredBookingsAsync(stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
        }
    }

    private async Task CompleteExpiredBookingsAsync(
        CancellationToken cancellationToken)
    {
        try
        {
            await using var scope = scopeFactory.CreateAsyncScope();
            var bookingService = scope.ServiceProvider
                .GetRequiredService<IBookingService>();

            await bookingService.CompleteExpiredApprovedBookingsAsync(
                DateTime.UtcNow,
                cancellationToken);
            await bookingService.ExpireUnpaidBookingsAsync(
                DateTime.UtcNow,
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
                "Could not complete expired approved bookings.");
        }
    }
}
