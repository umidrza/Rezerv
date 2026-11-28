namespace Rezerv.Application.Validation;

internal static class HotelReviewValidation
{
    public static void Validate(int rating, string? comment)
    {
        if (rating < 1 || rating > 5)
            throw new ArgumentException("Rating must be between 1 and 5.");

        if (string.IsNullOrWhiteSpace(comment))
            throw new ArgumentException("Review comment is required.");

        if (comment.Length > 1000)
            throw new ArgumentException("Review cannot exceed 1000 characters.");
    }
}
