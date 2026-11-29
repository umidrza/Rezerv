using Microsoft.AspNetCore.Identity;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Identity;
using Microsoft.Extensions.Logging;

namespace Rezerv.Infrastructure.Services;

public sealed class BookingNotificationService(
    UserManager<ApplicationUser> userManager,
    IEmailSender emailSender,
    ILogger<BookingNotificationService> logger) : IBookingNotificationService
{
    public async Task SendStatusChangedAsync(
        Guid userId,
        Guid bookingId,
        string hotelName,
        BookingStatus status,
        CancellationToken cancellationToken = default)
    {
        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user?.Email is null)
            return;

        var subject = $"Your Rezerv booking was {status.ToString().ToLowerInvariant()}";
        var body =
            $"<p>Hello {System.Net.WebUtility.HtmlEncode(user.FullName)},</p>" +
            $"<p>Your booking #{System.Net.WebUtility.HtmlEncode(bookingId.ToString())} " +
            $"for <strong>{System.Net.WebUtility.HtmlEncode(hotelName)}</strong> " +
            $"is now <strong>{System.Net.WebUtility.HtmlEncode(status.ToString())}</strong>.</p>" +
            "<p>Sign in to Rezerv to view booking details.</p>";

        try
        {
            await emailSender.SendAsync(
                user.Email,
                subject,
                body,
                cancellationToken);
        }
        catch (Exception exception)
        {
            logger.LogError(
                exception,
                "Could not send booking status notification for booking {BookingId}.",
                bookingId);
        }
    }
}
