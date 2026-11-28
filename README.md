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
