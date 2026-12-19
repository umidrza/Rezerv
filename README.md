# Rezerv

[![.NET](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Npgsql-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/license-TBD-lightgrey)](#license)

Rezerv is a hotel reservation platform for guests, hotel managers, and administrators. It provides hotel discovery and booking, room and hotel management, favorites, reviews, dashboards, and role-based access through a React frontend and ASP.NET Core API.

## Features

- Browse, search, and view hotel details
- Create, approve, reject, and cancel bookings
- Manage room types, rooms, availability, and hotel images
- Save favorite hotels and leave reviews
- Use role-specific dashboards for customers, hotel managers, and administrators
- Register and sign in with ASP.NET Core Identity and cookie-based JWT authentication
- View dedicated booking and hotel-management pages
- Receive validation and error feedback through a shared frontend API layer

## Tech Stack

### Frontend

- React 19 and React Router
- TypeScript
- Vite
- Tailwind CSS
- Radix UI and shadcn-style components
- Vitest and Testing Library

### Backend

- ASP.NET Core 10 Web API
- Entity Framework Core 10
- ASP.NET Core Identity
- JWT authentication
- PostgreSQL and Npgsql
- Clean Architecture-style Domain, Application, Infrastructure, and API projects
- xUnit, NSubstitute, and SQLite test support

## Getting Started

## Run with Docker Compose

Docker Compose starts PostgreSQL, the API, and the production frontend.

### Prerequisites

- Docker Desktop (or Docker Engine) with the Compose plugin

### Configure and start

From the repository root, create a local environment file and edit its passwords:

```bash
cp .env.example .env
```

Set `POSTGRES_PASSWORD` and `JWT_SECRET` in `.env` to private values. The JWT secret must be at least 32 characters. To create an administrator at startup, set `ADMIN_EMAIL` and `ADMIN_PASSWORD`; otherwise the existing admin seeder skips account creation. Email and Stripe settings are optional unless those features are being used.

Build and start all services:

```bash
docker compose up --build
```

Nginx forwards `/api` and `/uploads` requests to the API. The frontend port is bound to loopback, and the API has no published host port. PostgreSQL is reachable by the other containers at `db:5432` and is not published on the host. The Compose API runs in Production; use the HTTPS reverse proxy even for a local Compose deployment because Secure cookies are not sent over plain HTTP. For direct HTTP development, run the API using its Development profile instead.

### Production HTTPS and authentication cookies

The production topology uses an external reverse proxy as the TLS edge. Configure it to terminate TLS, redirect HTTP to HTTPS, and proxy requests to `http://127.0.0.1:8080`. It must overwrite `X-Forwarded-Proto` with `https` for TLS requests and forward the original `Host`. Do not expose the frontend's port publicly without this TLS proxy. Compose binds it to loopback for this reason.

The frontend Nginx forwards the edge protocol to the API. The API trusts forwarded headers only from the frontend container at `172.30.0.20` on the private Compose network; the API itself is not published to the host. Keep this network and address aligned if you change the Compose network configuration. The API accepts one forwarded hop.

Set `FRONTEND_ORIGIN` to the public HTTPS origin in the production environment file so CORS, origin protection, and email links match the site. Production refuses non-HTTPS origins. Set `ALLOWED_HOSTS` to the corresponding semicolon-separated host names (without scheme or port); Production refuses wildcard or missing host allowlists. Authentication cookies remain `HttpOnly`, use `SameSite=Lax`, and are always `Secure` outside Development. Keep the frontend and API same-site so Lax cookies are sent. Local Development uses the request's HTTPS state, so local HTTP remains functional.

Production enables HSTS. The API honors forwarded client IP and protocol only from the configured trusted proxy address; it does not process forwarded host headers. The external proxy must set `X-Forwarded-Proto` itself, and the API's `ForwardedHeaders:KnownProxies` value must match the immediate proxy on the private network.

The API waits for PostgreSQL's health check, then applies the existing EF Core migrations and seeds roles plus the optional administrator. This Compose setup uses the Production environment, so the development-only sample data seeder does not run.

### Manage the containers

```bash
# Stop and remove containers (named data volumes remain)
docker compose down

# Follow service logs
docker compose logs -f
docker compose logs -f backend

# Rebuild images after changing application code or Docker configuration
docker compose up --build
```

PostgreSQL data persists in the `postgres_data` named volume. Uploaded hotel images persist in `hotel_uploads`, mounted at the API's existing `wwwroot/uploads` directory and served through the `/uploads` Nginx route. `docker compose down -v` removes these volumes and their data.

To add a schema change, create a migration from the repository root using the installed .NET 10 SDK and EF tool:

```bash
dotnet ef migrations add MigrationName --project src/Rezerv.Infrastructure --startup-project src/Rezerv.API
docker compose up --build
```

The API applies the new migration on startup. Keep existing migration files; do not reset the PostgreSQL volume to apply schema updates.

Compose environment variable names and descriptions are documented in `.env.example`. Do not commit `.env`.

### Prerequisites

- .NET SDK 10
- Node.js 20 or newer
- npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/umidrza/Rezerv.git
cd Rezerv
```

### 2. Configure the API

The API requires PostgreSQL, a JWT secret, an allowed frontend origin, and optionally a seeded administrator account.

For local development, configure these values with .NET user secrets so credentials are not written to source control:

```bash
dotnet user-secrets init --project src/Rezerv.API

dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=rezerv;Username=YOUR_USERNAME;Password=YOUR_PASSWORD" --project src/Rezerv.API

dotnet user-secrets set "JwtSettings:Secret" "replace-with-a-secret-of-at-least-32-characters" --project src/Rezerv.API

dotnet user-secrets set "Cors:AllowedOrigins:0" "http://localhost:5173" --project src/Rezerv.API

dotnet user-secrets set "DevelopmentSeed:Password" "replace-with-a-development-seed-password" --project src/Rezerv.API
```

Optional administrator seed values:

```bash
dotnet user-secrets set "Admin:Email" "admin@example.com" --project src/Rezerv.API
dotnet user-secrets set "Admin:Password" "replace-with-a-strong-password" --project src/Rezerv.API
dotnet user-secrets set "Admin:FullName" "Rezerv Admin" --project src/Rezerv.API
```

At startup, the API applies Entity Framework migrations and seeds roles and the optional administrator account. Development also seeds sample data.

### 3. Configure the frontend

Create `src/frontend/.env` if it does not already exist:

```env
VITE_API_BASE_URL=http://localhost:5218/api
```

### 4. Install dependencies

```bash
cd src/frontend
npm install
cd ../..
```

### 5. Run the application

Start the API:

```bash
dotnet run --project src/Rezerv.API
```

The API is available at `http://localhost:5218` with HTTPS available through the launch profile when configured.

In a second terminal, start the frontend:

```bash
cd src/frontend
npm run dev
```

Vite uses `http://localhost:5173` by default.

### Useful Commands

```bash
# Frontend
cd src/frontend
npm run build
npm run lint
npm run test
npm run preview

# Backend and solution tests
cd ../..
dotnet build
dotnet test

# Run only the API
dotnet run --project src/Rezerv.API

# Create a new Entity Framework migration
dotnet ef migrations add MigrationName --project src/Rezerv.Infrastructure --startup-project src/Rezerv.API
```
