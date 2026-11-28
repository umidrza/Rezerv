namespace Rezerv.Application.Validation;

internal static class RoomValidation
{
    public static void ValidateRoomDetails(string? roomNumber, int floor)
    {
        if (string.IsNullOrWhiteSpace(roomNumber))
            throw new ArgumentException("Room number is required.");

        if (floor < 0)
            throw new ArgumentException("Floor cannot be negative.");
    }
}
