using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.IdentityModel.Tokens;
using Npgsql;
using Rezerv.Application.DTOs.Auth;
using Rezerv.Application.DTOs.Booking;
using Rezerv.Application.DTOs.Hotel;
using Rezerv.Application.DTOs.Room;
using Rezerv.Application.DTOs.RoomType;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Testcontainers.PostgreSql;
using DotNet.Testcontainers.Builders;

namespace Rezerv.IntegrationTests.Infrastructure;

[CollectionDefinition(Name, DisableParallelization = true)]
public sealed class PostgreSqlCollection : ICollectionFixture<PostgreSqlFixture>
{
    public const string Name = "Rezerv PostgreSQL integration tests";
}

public sealed class PostgreSqlFixture : IAsyncLifetime
{
    private PostgreSqlContainer? _container;

    public async Task InitializeAsync()
    {
        try
        {
            _container = new PostgreSqlBuilder("postgres:16-alpine")
                .WithDatabase("rezerv_integration")
                .WithUsername("postgres")
                .WithPassword("rezerv_integration_password")
                .Build();
            await _container.StartAsync();
        }
        catch (Exception exception) when (HasDockerUnavailableException(exception))
        {
            throw new InvalidOperationException(
                "Docker is required to run Rezerv integration tests. Start Docker Engine/Desktop and verify that the Docker endpoint is available.",
                exception);
        }
    }

    public Task DisposeAsync() =>
        _container is null
            ? Task.CompletedTask
            : _container.DisposeAsync().AsTask();

    public string GetConnectionString(string databaseName)
    {
        var builder = new NpgsqlConnectionStringBuilder(
            GetContainer().GetConnectionString())
        {
            Database = databaseName
        };

        return builder.ConnectionString;
    }

    public async Task CreateDatabaseAsync(string databaseName)
    {
        await using var connection = await OpenAdminConnectionAsync();
        await using var command = new NpgsqlCommand(
            $"CREATE DATABASE {QuoteIdentifier(databaseName)}",
            connection);
        await command.ExecuteNonQueryAsync();
    }

    public async Task DropDatabaseAsync(string databaseName)
    {
        await using var connection = await OpenAdminConnectionAsync();
        await using (var terminate = new NpgsqlCommand(
            "SELECT pg_terminate_backend(pid) FROM pg_stat_activity " +
            "WHERE datname = @databaseName AND pid <> pg_backend_pid();",
            connection))
        {
            terminate.Parameters.AddWithValue("databaseName", databaseName);
            await terminate.ExecuteNonQueryAsync();
        }

        await using var drop = new NpgsqlCommand(
            $"DROP DATABASE IF EXISTS {QuoteIdentifier(databaseName)}",
            connection);
        await drop.ExecuteNonQueryAsync();
    }

    private async Task<NpgsqlConnection> OpenAdminConnectionAsync()
    {
        var builder = new NpgsqlConnectionStringBuilder(
            GetContainer().GetConnectionString())
        {
            Database = "postgres"
        };
        var connection = new NpgsqlConnection(builder.ConnectionString);
        await connection.OpenAsync();
        return connection;
    }

    private PostgreSqlContainer GetContainer() =>
        _container ?? throw new InvalidOperationException(
            "The PostgreSQL Testcontainer has not been initialized.");

    private static bool HasDockerUnavailableException(Exception exception)
    {
        if (exception is DockerUnavailableException)
            return true;

        if (exception is AggregateException aggregateException)
            return aggregateException.Flatten().InnerExceptions
                .Any(HasDockerUnavailableException);

        return exception.InnerException is not null &&
            HasDockerUnavailableException(exception.InnerException);
    }

    private static string QuoteIdentifier(string identifier) =>
        $"\"{identifier.Replace("\"", "\"\"")}\"";
}

internal sealed class RezervApiFactory(
    string connectionString,
    string environment = "Testing",
    string? developmentSeedPassword = null)
    : WebApplicationFactory<Program>
{
    internal const string JwtSecret =
        "Rezerv-integration-test-signing-secret-with-adequate-length";
    internal const string JwtIssuer = "Rezerv.IntegrationTests";
    internal const string JwtAudience = "Rezerv.IntegrationTests.Client";
    internal const string AdminEmail = "integration-admin@rezerv.test";
    internal const string AdminPassword = "Admin!Integration123";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment(environment);
        builder.ConfigureAppConfiguration((_, configuration) =>
            configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = connectionString,
                ["JwtSettings:Secret"] = JwtSecret,
                ["JwtSettings:Issuer"] = JwtIssuer,
                ["JwtSettings:Audience"] = JwtAudience,
                ["JwtSettings:ExpirationInMinutes"] = "60",
                ["Cors:AllowedOrigins:0"] = "https://localhost",
                ["Admin:Email"] = AdminEmail,
                ["Admin:Password"] = AdminPassword,
                ["Admin:FullName"] = "Integration Admin",
                ["DevelopmentSeed:Password"] = developmentSeedPassword
            }));
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IPaymentGateway>();
            services.AddSingleton<IPaymentGateway, IntegrationTestPaymentGateway>();
        });
    }
}

public abstract class ApiIntegrationTestBase : IAsyncLifetime
{
    private const string CustomerPassword = "Customer!Test123";

    private static readonly JsonSerializerOptions JsonOptions =
        new(JsonSerializerDefaults.Web);

    private readonly PostgreSqlFixture _postgres;
    private readonly string _databaseName = $"rezerv_it_{Guid.NewGuid():N}";
    private readonly List<HttpClient> _clients = [];
    private RezervApiFactory? _factory;

    protected ApiIntegrationTestBase(PostgreSqlFixture postgres)
    {
        _postgres = postgres;
    }

    protected HttpClient Client { get; private set; } = null!;

    protected IServiceProvider Services => _factory!.Services;

    public async Task InitializeAsync()
    {
        await _postgres.CreateDatabaseAsync(_databaseName);

        try
        {
            _factory = new RezervApiFactory(
                _postgres.GetConnectionString(_databaseName));
            Client = CreateClient();
        }
        catch
        {
            _factory?.Dispose();
            await _postgres.DropDatabaseAsync(_databaseName);
            throw;
        }
    }

    public async Task DisposeAsync()
    {
        try
        {
            foreach (var client in _clients)
                client.Dispose();

            _factory?.Dispose();
        }
        finally
        {
            await _postgres.DropDatabaseAsync(_databaseName);
        }
    }

    protected HttpClient CreateClient(string? cookie = null)
    {
        var client = _factory!.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false
        });

        client.DefaultRequestHeaders.TryAddWithoutValidation(
            "Origin",
            "https://localhost");

        if (cookie is not null)
            client.DefaultRequestHeaders.Add("Cookie", cookie);

        _clients.Add(client);
        return client;
    }

    protected async Task<TestSession> RegisterCustomerAsync(string? email = null)
    {
        email ??= $"customer-{Guid.NewGuid():N}@rezerv.test";
        var registrationResponse = await CreateClient().PostAsJsonAsync("/api/auth/register", new
        {
            FullName = "Integration Customer",
            Email = email,
            Password = CustomerPassword
        });

        registrationResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        await MarkEmailConfirmedAsync(email);
        return await LoginAsync(email, CustomerPassword);
    }

    private async Task MarkEmailConfirmedAsync(string email)
    {
        await using var scope = Services.CreateAsyncScope();
        var userManager = scope.ServiceProvider
            .GetRequiredService<Microsoft.AspNetCore.Identity.UserManager<
                Rezerv.Infrastructure.Identity.ApplicationUser>>();
        var user = await userManager.FindByEmailAsync(email);
        user.Should().NotBeNull();
        user!.EmailConfirmed = true;
        (await userManager.UpdateAsync(user)).Succeeded.Should().BeTrue();
    }

    protected async Task<TestSession> LoginAsync(string email, string password)
    {
        await using var scope = Services.CreateAsyncScope();
        var userManager = scope.ServiceProvider
            .GetRequiredService<Microsoft.AspNetCore.Identity.UserManager<
                Rezerv.Infrastructure.Identity.ApplicationUser>>();
        var user = await userManager.FindByEmailAsync(email);
        if (user is not null && !user.EmailConfirmed)
        {
            user.EmailConfirmed = true;
            await userManager.UpdateAsync(user);
        }

        var response = await CreateClient().PostAsJsonAsync("/api/auth/login", new
        {
            Email = email,
            Password = password
        });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        return await CreateSessionAsync(response);
    }

    protected async Task MarkBookingAsPaidAsync(Guid bookingId)
    {
        await using var scope = Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var booking = await context.Bookings.FindAsync(bookingId);
        booking.Should().NotBeNull();
        booking!.PaymentStatus = PaymentStatus.Paid;
        booking.PaymentIntentId = $"pi_integration_{Guid.NewGuid():N}";
        await context.SaveChangesAsync();
    }

    protected Task<TestSession> LoginAdminAsync() =>
        LoginAsync(RezervApiFactory.AdminEmail, RezervApiFactory.AdminPassword);

    protected ClaimsPrincipal ValidateToken(TestSession session)
    {
        var token = session.Cookie[(session.Cookie.IndexOf('=') + 1)..];
        var handler = new JwtSecurityTokenHandler { MapInboundClaims = false };
        var principal = handler.ValidateToken(
            token,
            new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = RezervApiFactory.JwtIssuer,
                ValidateAudience = true,
                ValidAudience = RezervApiFactory.JwtAudience,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(
                    Encoding.UTF8.GetBytes(RezervApiFactory.JwtSecret)),
                RoleClaimType = "role",
                ValidateLifetime = true,
                ClockSkew = TimeSpan.Zero
            },
            out var validatedToken);

        validatedToken.Should().BeOfType<JwtSecurityToken>();
        return principal;
    }

    protected async Task<HotelDto> CreateHotelAsync(
        HttpClient client,
        string? name = null)
    {
        var response = await client.PostAsJsonAsync("/api/hotels", new CreateHotelDto
        {
            Name = name ?? $"Hotel {Guid.NewGuid():N}",
            Description = "Integration test hotel.",
            Address = "1 Test Road",
            City = "Test City",
            Country = "Test Country",
            StarRating = 4
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        return await ReadJsonAsync<HotelDto>(response);
    }

    protected async Task<RoomTypeDto> CreateRoomTypeAsync(
        HttpClient client,
        Guid hotelId)
    {
        var response = await client.PostAsJsonAsync("/api/roomtypes", new CreateRoomTypeDto
        {
            HotelId = hotelId,
            Name = "Integration Standard",
            Description = "Room type for API tests.",
            Capacity = 2,
            PricePerNight = 120
        });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        return await ReadJsonAsync<RoomTypeDto>(response);
    }

    protected async Task<RoomDto> CreateRoomAsync(
        HttpClient client,
        Guid roomTypeId,
        string? roomNumber = null)
    {
        var response = await client.PostAsJsonAsync("/api/rooms", new CreateRoomDto
        {
            RoomTypeId = roomTypeId,
            RoomNumber = roomNumber ?? $"R-{Guid.NewGuid():N}"[..10],
            Floor = 1
        });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        return await ReadJsonAsync<RoomDto>(response);
    }

    protected async Task<TestSession> CreateHotelManagerAsync(
        HttpClient adminClient,
        Guid hotelId)
    {
        var manager = await RegisterCustomerAsync();
        var response = await adminClient.PostAsJsonAsync(
            "/api/hotelmanagers/assign",
            new { UserId = manager.User.Id, HotelId = hotelId });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        return await LoginAsync(manager.User.Email, CustomerPassword);
    }

    protected async Task<BookingDto> CreateBookingAsync(
        HttpClient customerClient,
        Guid hotelId,
        Guid roomId,
        DateTime? checkIn = null,
        DateTime? checkOut = null)
    {
        var startDate = checkIn ?? DateTime.UtcNow.Date.AddDays(10);
        var response = await customerClient.PostAsJsonAsync(
            "/api/bookings",
            new CreateBookingDto
            {
                HotelId = hotelId,
                RoomId = roomId,
                CheckIn = startDate,
                CheckOut = checkOut ?? startDate.AddDays(2),
                NumberOfGuests = 2
            });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        return await ReadJsonAsync<BookingDto>(response);
    }

    protected async Task SeedCompletedApprovedBookingAsync(
        Guid userId,
        Guid hotelId,
        Guid roomId)
    {
        await using var scope = Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var checkOut = DateTime.UtcNow.Date.AddDays(-1);
        context.Bookings.Add(new Booking
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            HotelId = hotelId,
            RoomId = roomId,
            CheckIn = checkOut.AddDays(-2),
            CheckOut = checkOut,
            NumberOfGuests = 1,
            PricePerNight = 120,
            TotalPrice = 240,
            Status = BookingStatus.Approved,
            CreatedAt = DateTime.UtcNow.AddDays(-3)
        });
        await context.SaveChangesAsync();
    }

    protected async Task SeedBookingAsync(
        Guid userId,
        Guid hotelId,
        Guid roomId,
        BookingStatus status,
        DateTime checkIn,
        DateTime checkOut)
    {
        await using var scope = Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        context.Bookings.Add(new Booking
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            HotelId = hotelId,
            RoomId = roomId,
            CheckIn = checkIn,
            CheckOut = checkOut,
            NumberOfGuests = 1,
            PricePerNight = 120,
            TotalPrice = 240,
            Status = status,
            CreatedAt = DateTime.UtcNow
        });
        await context.SaveChangesAsync();
    }

    protected static async Task<T> ReadJsonAsync<T>(HttpResponseMessage response)
    {
        var value = await response.Content.ReadFromJsonAsync<T>(JsonOptions);
        value.Should().NotBeNull();
        return value!;
    }

    private async Task<TestSession> CreateSessionAsync(HttpResponseMessage response)
    {
        var user = await ReadJsonAsync<AuthUserDto>(response);
        var setCookieHeader = response.Headers.GetValues("Set-Cookie")
            .Single(value => value.StartsWith("rezerv.auth=", StringComparison.Ordinal));
        var cookie = setCookieHeader.Split(';', 2)[0];

        return new TestSession(user, cookie, CreateClient(cookie), setCookieHeader);
    }
}

internal sealed class IntegrationTestPaymentGateway : IPaymentGateway
{
    public Task<PaymentCheckoutResult> CreateCheckoutAsync(
        PaymentCheckoutRequest request,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        return Task.FromResult(new PaymentCheckoutResult(
            $"cs_integration_{request.BookingId:N}",
            $"pi_integration_{request.BookingId:N}",
            "https://checkout.example.test/session"));
    }

    public Task<PaymentRefundResult> RefundAsync(
        string paymentIntentId,
        decimal amount,
        string currency,
        CancellationToken cancellationToken = default,
        string? idempotencyKey = null)
    {
        cancellationToken.ThrowIfCancellationRequested();
        return Task.FromResult(new PaymentRefundResult(
            $"re_integration_{Guid.NewGuid():N}",
            amount));
    }

    public bool VerifyWebhook(string payload, string? signature) => true;
}

public sealed record TestSession(
    AuthUserDto User,
    string Cookie,
    HttpClient Client,
    string SetCookieHeader);
