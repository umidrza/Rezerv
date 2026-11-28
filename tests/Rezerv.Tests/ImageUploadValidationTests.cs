using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;
using Rezerv.Application.Constants;
using Rezerv.Infrastructure.Services;

namespace Rezerv.Tests;

public sealed class ImageUploadValidationTests
{
    [Fact]
    public async Task SaveImageAsync_RejectsInvalidImageSignature()
    {
        var service = CreateService();
        await using var imageStream = new MemoryStream(new byte[] { 1, 2, 3, 4 });

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.SaveImageAsync(
                imageStream,
                "photo.jpg",
                "image/jpeg"));
    }

    [Fact]
    public async Task SaveImageAsync_RejectsImageDisguisedWithAnotherExtension()
    {
        var service = CreateService();
        await using var imageStream = new MemoryStream(
            new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A });

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.SaveImageAsync(
                imageStream,
                "photo.jpg",
                "image/jpeg"));
    }

    [Fact]
    public async Task SaveImageAsync_RejectsFilesAboveConfiguredLimit()
    {
        var service = CreateService();
        await using var imageStream = new MemoryStream(
            new byte[(int)ImageUploadLimits.MaxFileSizeBytes + 1]);

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.SaveImageAsync(
                imageStream,
                "photo.png",
                "image/png"));
    }

    private static LocalFileStorageService CreateService()
    {
        var environment = Substitute.For<IWebHostEnvironment>();
        environment.ContentRootPath.Returns(Path.GetTempPath());

        return new LocalFileStorageService(
            environment,
            NullLogger<LocalFileStorageService>.Instance);
    }
}
