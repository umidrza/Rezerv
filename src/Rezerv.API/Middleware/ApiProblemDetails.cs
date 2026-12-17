using Microsoft.AspNetCore.Mvc;

namespace Rezerv.API.Middleware;

internal static class ApiProblemDetails
{
    public static async Task WriteAsync(
        HttpContext httpContext,
        int statusCode,
        string? title = null,
        string? detail = null,
        CancellationToken cancellationToken = default)
    {
        httpContext.Response.StatusCode = statusCode;

        var problem = new ProblemDetails
        {
            Status = statusCode,
            Title = title ?? GetDefaultTitle(statusCode),
            Detail = detail,
            Instance = httpContext.Request.Path
        };

        await httpContext.Response.WriteAsJsonAsync(
            problem,
            cancellationToken);
    }

    private static string GetDefaultTitle(int statusCode) =>
        statusCode switch
        {
            StatusCodes.Status400BadRequest => "Bad Request",
            StatusCodes.Status401Unauthorized => "Unauthorized",
            StatusCodes.Status403Forbidden => "Forbidden",
            StatusCodes.Status404NotFound => "Not Found",
            StatusCodes.Status409Conflict => "Conflict",
            StatusCodes.Status429TooManyRequests => "Too Many Requests",
            StatusCodes.Status500InternalServerError => "An error occurred while processing your request.",
            _ => "Request failed."
        };
}
