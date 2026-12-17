using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Rezerv.API.Middleware;

namespace Rezerv.Tests;

public sealed class ApiExceptionHandlerTests
{
    [Theory]
    [InlineData(typeof(KeyNotFoundException), 404)]
    [InlineData(typeof(UnauthorizedAccessException), 403)]
    [InlineData(typeof(InvalidOperationException), 409)]
    [InlineData(typeof(ArgumentException), 400)]
    public async Task HandledExceptions_MapToExpectedProblemDetails(
        Type exceptionType,
        int expectedStatusCode)
    {
        var exception = (Exception)Activator.CreateInstance(exceptionType)!;
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        context.Request.Path = "/api/test";
        var handler = new ApiExceptionHandler(NullLogger<ApiExceptionHandler>.Instance);

        var handled = await handler.TryHandleAsync(
            context,
            exception,
            CancellationToken.None);

        Assert.True(handled);
        Assert.Equal(expectedStatusCode, context.Response.StatusCode);

        context.Response.Body.Position = 0;
        using var document = await JsonDocument.ParseAsync(context.Response.Body);
        var root = document.RootElement;
        Assert.Equal(expectedStatusCode, root.GetProperty("status").GetInt32());
        Assert.Equal("/api/test", root.GetProperty("instance").GetString());
    }
}
