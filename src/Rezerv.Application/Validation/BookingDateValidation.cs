namespace Rezerv.Application.Validation;

internal static class BookingDateValidation
{
    public static void ValidateCheckInNotInPast(DateTime checkIn)
    {
        if (checkIn.Date < DateTime.UtcNow.Date)
            throw new ArgumentException("Check-in date cannot be in the past.");
    }

    public static void ValidateCheckOutAfterCheckIn(
        DateTime checkIn,
        DateTime checkOut)
    {
        if (checkOut <= checkIn)
            throw new ArgumentException("Check-out must be after check-in.");
    }
}
