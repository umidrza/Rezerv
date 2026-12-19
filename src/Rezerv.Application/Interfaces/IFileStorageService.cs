namespace Rezerv.Application.Interfaces;

public interface IFileStorageService
{
    Task<string> SaveImageAsync(
        Stream fileStream,
        string fileName,
        string contentType,
        CancellationToken cancellationToken = default,
        string storageFolder = "hotels"
    );

    Task DeleteImageAsync(
        string imageUrl,
        CancellationToken cancellationToken = default);
}