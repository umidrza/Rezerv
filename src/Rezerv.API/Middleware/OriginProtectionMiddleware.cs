using Microsoft.AspNetCore.Mvc;
using Rezerv.API.Settings;
using Microsoft.Extensions.Options;

namespace Rezerv.API.Middleware;

public sealed class OriginProtectionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly Uri[] _allowedOrigins;

    public OriginProtectionMiddleware(
       RequestDelegate next,
       IOptions<OriginProtectionOptions> options)
    {
        _next = next;

        _allowedOrigins = options.Value.AllowedOrigins
            .Select(origin => new Uri(origin, UriKind.Absolute))
            .ToArray();
    }

    public async Task InvokeAsync(HttpContext context)
    {
        if (HttpMethods.IsPost(context.Request.Method) &&
            context.Request.Path.Equals(
                "/api/payments/webhook",
                StringComparison.OrdinalIgnoreCase))
        {
            await _next(context);
            return;
        }

        if (IsStateChangingMethod(context.Request.Method))
        {
            var sourceOrigin = GetSourceOrigin(context.Request);

            if (sourceOrigin is null ||
                !IsAllowedOrigin(sourceOrigin, context.Request))
            {
                context.Response.StatusCode =
                    StatusCodes.Status403Forbidden;
                await context.Response.WriteAsJsonAsync(new ProblemDetails
                {
                    Status = StatusCodes.Status403Forbidden,
                    Title = "Forbidden",
                    Detail = "The request origin is not allowed.",
                    Instance = context.Request.Path
                });
                return;
            }
        }

        await _next(context);
    }

    private static bool IsStateChangingMethod(string method)
    {
        return HttpMethods.IsPost(method) ||
               HttpMethods.IsPut(method) ||
               HttpMethods.IsPatch(method) ||
               HttpMethods.IsDelete(method);
    }

    private static Uri? GetSourceOrigin(HttpRequest request)
    {
        if (request.Headers.TryGetValue("Origin", out var originValues))
        {
            var origin = originValues.FirstOrDefault();

            if (string.IsNullOrWhiteSpace(origin) ||
                !Uri.TryCreate(origin, UriKind.Absolute, out var originUri) ||
                originUri.Scheme is not ("http" or "https"))
            {
                return null;
            }

            return NormalizeOrigin(originUri);
        }

        if (!request.Headers.TryGetValue("Referer", out var refererValues))
            return null;

        var referer = refererValues.FirstOrDefault();

        if (string.IsNullOrWhiteSpace(referer) ||
            !Uri.TryCreate(referer, UriKind.Absolute, out var refererUri) ||
            refererUri.Scheme is not ("http" or "https"))
        {
            return null;
        }

        return NormalizeOrigin(refererUri);
    }

    private bool IsAllowedOrigin(Uri sourceOrigin, HttpRequest request)
    {
        foreach (var allowedOrigin in _allowedOrigins)
        {
            if (OriginsEqual(sourceOrigin, allowedOrigin))
                return true;
        }

        if (Uri.TryCreate(
                $"{request.Scheme}://{request.Host}",
                UriKind.Absolute,
                out var sameOrigin))
        {
            return OriginsEqual(sourceOrigin, NormalizeOrigin(sameOrigin));
        }

        return false;
    }

    private static Uri NormalizeOrigin(Uri uri)
    {
        return new Uri(
            uri.GetLeftPart(UriPartial.Authority),
            UriKind.Absolute);
    }

    private static bool OriginsEqual(Uri left, Uri right)
    {
        return Uri.Compare(
                   left,
                   right,
                   UriComponents.SchemeAndServer,
                   UriFormat.SafeUnescaped,
                   StringComparison.OrdinalIgnoreCase) == 0;
    }
}
