using Microsoft.EntityFrameworkCore;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Infrastructure.Repositories;
using Microsoft.AspNetCore.Identity;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Data;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Rezerv.Infrastructure.Settings;
using Rezerv.Infrastructure.Services;
using Rezerv.Infrastructure.Data.Seed;
using Rezerv.API.Middleware;
using Microsoft.Extensions.Options;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Rezerv.API.Authentication;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.HttpOverrides;
using Rezerv.API.Health;
using Rezerv.API.BackgroundServices;
using Rezerv.API.Settings;

var builder = WebApplication.CreateBuilder(args);

if (builder.Environment.IsProduction())
{
    HostConfiguration.ValidateProductionAllowedHosts(builder.Configuration);
}

builder.Services.Configure<OriginProtectionOptions>(options =>
{
    options.AllowedOrigins = GetAllowedOrigins(builder.Configuration);
});

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    ForwardedHeadersConfiguration.Configure(options, builder.Configuration);
});

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services
    .AddIdentityCore<ApplicationUser>(options =>
    {
        options.Password.RequiredLength = 8;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.AllowedForNewUsers = true;
        options.SignIn.RequireConfirmedEmail = true;
    })
    .AddRoles<IdentityRole<Guid>>()
    .AddEntityFrameworkStores<ApplicationDbContext>()
    .AddSignInManager()
    .AddDefaultTokenProviders();

builder.Services
    .AddOptions<JwtSettings>()
    .Bind(builder.Configuration.GetSection(JwtSettings.SectionName))
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services
    .AddOptions<EmailSettings>()
    .Bind(builder.Configuration.GetSection(EmailSettings.SectionName))
    .ValidateOnStart();
builder.Services
    .AddOptions<PaymentSettings>()
    .Bind(builder.Configuration.GetSection(PaymentSettings.SectionName))
    .ValidateOnStart();
builder.Services
    .AddOptions<TwilioSettings>()
    .Bind(builder.Configuration.GetSection(TwilioSettings.SectionName));

builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme =
            JwtBearerDefaults.AuthenticationScheme;

        options.DefaultChallengeScheme =
            JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer();

builder.Services
    .AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<IOptions<JwtSettings>>((options, jwtOptions) =>
    {
        var jwtSettings = jwtOptions.Value;
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = jwtSettings.Issuer,
            ValidAudience = jwtSettings.Audience,
            NameClaimType = JwtRegisteredClaimNames.Name,
            RoleClaimType = "role",

            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSettings.Secret))
        };
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                if (context.Request.Cookies.TryGetValue(
                    AuthCookieDefaults.Name, out var token))
                {
                    context.Token = token;
                }

                return Task.CompletedTask;
            },
            OnTokenValidated = async context =>
            {
                var subject = context.Principal?.FindFirst(
                    JwtRegisteredClaimNames.Sub)?.Value;
                var sessionIds = context.Principal?.FindAll(
                    JwtRegisteredClaimNames.Jti).ToArray() ?? [];
                var securityStamps = context.Principal?.FindAll(
                    "security_stamp").ToArray() ?? [];
                if (!Guid.TryParse(subject, out var userId) ||
                    sessionIds.Length != 1 ||
                    !Guid.TryParse(sessionIds[0].Value, out var sessionId) ||
                    securityStamps.Length != 1 ||
                    string.IsNullOrWhiteSpace(securityStamps[0].Value))
                {
                    context.Fail("Invalid session.");
                    return;
                }
                var securityStamp = securityStamps[0].Value;

                var userManager = context.HttpContext.RequestServices
                    .GetRequiredService<UserManager<ApplicationUser>>();
                var accountSettingsService = context.HttpContext.RequestServices
                    .GetRequiredService<IAccountSettingsService>();
                var user = await userManager.FindByIdAsync(userId.ToString());
                if (user is null ||
                    !user.IsActive ||
                    !user.EmailConfirmed ||
                    !string.Equals(
                        user.SecurityStamp,
                        securityStamp,
                        StringComparison.Ordinal))
                {
                    context.Fail("Session is no longer valid.");
                    return;
                }

                if (!await accountSettingsService.IsSessionActiveAsync(
                        userId,
                        sessionId,
                        context.HttpContext.RequestAborted))
                {
                    context.Fail("Session is no longer valid.");
                    return;
                }

                var roles = await userManager.GetRolesAsync(user);
                var claims = context.Principal!.Claims
                    .Where(claim =>
                        claim.Type != "role" &&
                        claim.Type != ClaimTypes.Role)
                    .ToList();
                var identity = new ClaimsIdentity(
                    claims,
                    JwtBearerDefaults.AuthenticationScheme,
                    JwtRegisteredClaimNames.Name,
                    "role");
                foreach (var role in roles)
                    identity.AddClaim(new Claim("role", role));

                context.Principal = new ClaimsPrincipal(identity);
            }
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("PaymentCustomer", policy =>
        policy.RequireAuthenticatedUser().RequireRole("Customer"));
    options.AddPolicy("PaymentAdmin", policy =>
        policy.RequireAuthenticatedUser().RequireRole("Admin"));
    options.AddPolicy("PaymentOwnerOrAdmin", policy =>
        policy.RequireAuthenticatedUser().RequireRole("Customer", "Admin"));
});
builder.Services.AddExceptionHandler<ApiExceptionHandler>();
builder.Services.AddProblemDetails();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("Auth", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString()
                ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }));
    options.AddPolicy("StripeWebhook", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: $"stripe-webhook:{httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown"}",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 300,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }));
});

builder.Services.AddMemoryCache();
builder.Services.AddControllers();
builder.Services.AddHsts(HstsConfiguration.Configure);
builder.Services.AddHealthChecks()
    .AddCheck<PostgresHealthCheck>(
        "postgresql",
        tags: ["ready"]);

builder.Services.AddCors();

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IAccountSettingsService, AccountSettingsService>();
builder.Services.AddScoped<IUserProfileService, UserProfileService>();
builder.Services.AddScoped<IBookingRepository, BookingRepository>();
builder.Services.AddScoped<IRoomRepository, RoomRepository>();
builder.Services.AddScoped<IBookingService, BookingService>();
builder.Services.AddScoped<IHotelRepository, HotelRepository>();
builder.Services.AddScoped<IHotelService, HotelService>();
builder.Services.AddScoped<IHotelRegistrationRepository, HotelRegistrationRepository>();
builder.Services.AddScoped<IHotelRegistrationService, HotelRegistrationService>();
builder.Services.AddScoped<IRoomTypeRepository, RoomTypeRepository>();
builder.Services.AddScoped<IRoomTypeService, RoomTypeService>();
builder.Services.AddScoped<IRoomTypeAvailabilityRepository, RoomTypeAvailabilityRepository>();
builder.Services.AddScoped<IRoomTypeAvailabilityService, RoomTypeAvailabilityService>();
builder.Services.AddScoped<IRoomManagementRepository, RoomManagementRepository>();
builder.Services.AddScoped<IRoomManagementService, RoomManagementService>();
builder.Services.AddScoped<IHotelManagerRepository, HotelManagerRepository>();
builder.Services.AddScoped<IHotelManagerService, HotelManagerService>();
builder.Services.AddScoped<IUserRoleService, UserRoleService>();
builder.Services.AddScoped<IHotelImageRepository, HotelImageRepository>();
builder.Services.AddScoped<IHotelImageService, HotelImageService>();
builder.Services.AddScoped<IRoomImageRepository, RoomImageRepository>();
builder.Services.AddScoped<IRoomImageService, RoomImageService>();
builder.Services.AddScoped<IFileStorageService, LocalFileStorageService>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<IManagerDashboardRepository, ManagerDashboardRepository>();
builder.Services.AddScoped<IHotelReviewRepository, HotelReviewRepository>();
builder.Services.AddScoped<IHotelReviewService, HotelReviewService>();
builder.Services.AddScoped<IHotelFavoriteRepository, HotelFavoriteRepository>();
builder.Services.AddScoped<IHotelFavoriteService, HotelFavoriteService>();
builder.Services.AddScoped<INotificationRepository, NotificationRepository>();
builder.Services.AddScoped<IInAppNotificationService, InAppNotificationService>();
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();
builder.Services.AddScoped<ISmsSender, TwilioSmsSender>();
builder.Services.AddScoped<IBookingNotificationService, BookingNotificationService>();
builder.Services.AddHttpClient("Stripe");
builder.Services.AddHttpClient("Twilio");
builder.Services.AddScoped<IPaymentGateway, StripePaymentGateway>();
builder.Services.AddScoped<IPaymentService, PaymentService>();

builder.Services.AddHostedService<BookingCompletionWorker>();
builder.Services.AddHostedService<NotificationWorker>();

var app = builder.Build();
var allowedOrigins = GetAllowedOrigins(app.Configuration);
if (app.Environment.IsProduction() && allowedOrigins.Any(origin =>
        !Uri.TryCreate(origin, UriKind.Absolute, out var parsedOrigin) ||
        parsedOrigin?.Scheme != Uri.UriSchemeHttps))
{
    throw new InvalidOperationException(
        "Cors:AllowedOrigins must use HTTPS origins in production.");
}

_ = app.Services.GetRequiredService<IOptions<JwtSettings>>().Value;

app.UseForwardedHeaders();
if (HstsConfiguration.ShouldUseHsts(app.Environment))
    app.UseHsts();
app.UseExceptionHandler();
app.UseStatusCodePages(async statusCodeContext =>
{
    await ApiProblemDetails.WriteAsync(
        statusCodeContext.HttpContext,
        statusCodeContext.HttpContext.Response.StatusCode,
        cancellationToken: statusCodeContext.HttpContext.RequestAborted);
});
app.UseHttpsRedirection();
app.UseRouting();
app.UseCors(policy =>
{
    policy
        .WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials();
});
app.UseRateLimiter();
app.UseMiddleware<OriginProtectionMiddleware>();

app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapGet("/", () =>
{
    return "Welcome to Rezerv API!";
});

app.MapHealthChecks("/health", new HealthCheckOptions
{
    Predicate = _ => false
});

app.MapHealthChecks("/health/live", new HealthCheckOptions
{
    Predicate = _ => false
});

app.MapHealthChecks("/health/ready", new HealthCheckOptions
{
    Predicate = registration =>
        registration.Tags.Contains("ready")
});


using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider
        .GetRequiredService<ApplicationDbContext>();

    await dbContext.Database.MigrateAsync();

    var roleManager = scope.ServiceProvider
        .GetRequiredService<RoleManager<IdentityRole<Guid>>>();

    await RoleSeeder.SeedRolesAsync(roleManager);

    var userManager = scope.ServiceProvider
        .GetRequiredService<UserManager<ApplicationUser>>();

    // Admin account is seeded in every environment
    await AdminSeeder.SeedAdminAsync(
        userManager,
        app.Configuration);

    if (app.Environment.IsDevelopment())
    {
        await DevelopmentDataSeeder.SeedAsync(
            dbContext,
            userManager,
            app.Configuration);
    }
}


app.Run();

static string[] GetAllowedOrigins(IConfiguration configuration)
{
    var allowedOrigins = configuration
        .GetSection("Cors:AllowedOrigins")
        .Get<string[]>()?
        .Select(origin => origin?.Trim() ?? string.Empty)
        .ToArray() ?? [];

    if (allowedOrigins.Length == 0 ||
        allowedOrigins.Any(string.IsNullOrWhiteSpace))
    {
        throw new InvalidOperationException(
            "Cors:AllowedOrigins must contain at least one non-empty origin.");
    }

    if (allowedOrigins.Contains("*", StringComparer.Ordinal))
    {
        throw new InvalidOperationException(
            "Cors:AllowedOrigins cannot contain '*' when credentialed cookie authentication is enabled.");
    }

    foreach (var origin in allowedOrigins)
    {
        if (!Uri.TryCreate(origin, UriKind.Absolute, out var parsedOrigin) ||
            parsedOrigin is null ||
            (parsedOrigin.Scheme != Uri.UriSchemeHttp &&
             parsedOrigin.Scheme != Uri.UriSchemeHttps) ||
            parsedOrigin.AbsolutePath != "/" ||
            !string.IsNullOrEmpty(parsedOrigin.Query) ||
            !string.IsNullOrEmpty(parsedOrigin.Fragment) ||
            !string.IsNullOrEmpty(parsedOrigin.UserInfo))
        {
            throw new InvalidOperationException(
                $"Cors:AllowedOrigins contains an invalid origin: '{origin}'.");
        }
    }

    return allowedOrigins;
}

public partial class Program { }
