namespace Rezerv.Application.Validation;

internal static class HotelValidation
{
    public static void ValidateName(string? name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Hotel name is required.");
    }

    public static void ValidateStarRating(int starRating)
    {
        if (starRating < 1 || starRating > 5)
            throw new ArgumentException("Star rating must be between 1 and 5.");
    }

    public static string? GetPrimaryImageUrlError(string? url)
    {
        if (string.IsNullOrWhiteSpace(url))
            return null;

        if (!Uri.TryCreate(url, UriKind.Absolute, out var imageUri))
            return "Invalid primary image URL.";

        if (imageUri.Scheme != Uri.UriSchemeHttp &&
            imageUri.Scheme != Uri.UriSchemeHttps)
        {
            return "Image URL must use HTTP or HTTPS.";
        }

        return null;
    }
}
