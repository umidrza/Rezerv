namespace Rezerv.Application.DTOs.Notifications;

/// <summary>Contains the number of unread notifications for the current user.</summary>
public sealed record UnreadNotificationCountResponse(int UnreadCount);
