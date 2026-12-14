
# AGENTS.md — Rezerv Project Instructions

## 1. Project Overview

Rezerv is a hotel booking web application.

The application allows customers to:
- Browse and search hotels.
- View hotel details, images, and reviews.
- Browse available room types and rooms.
- Make hotel room reservations.
- View and manage their bookings.
- Submit hotel reviews.

The application allows hotel managers to:
- Manage their assigned hotels.
- Manage rooms and room types.
- Manage hotel images.
- View and manage customer bookings.

Administrators can manage the overall platform.

## 2. Technology Stack

### Backend
- C#
- ASP.NET Core Web API
- Entity Framework Core
- PostgreSQL
- ASP.NET Core Identity
- JWT Authentication
- RESTful API architecture

### Frontend
- React
- TypeScript
- Vite
- React Router
- Tailwind CSS
- shadcn/ui
- Lucide React

## 3. Architecture

### Backend Architecture

Follow the existing Clean Architecture structure:

- Rezerv.Domain
  - Entities
  - Enums
  - Domain-level logic

- Rezerv.Application
  - DTOs
  - Interfaces
  - Services
  - Application-level logic

- Rezerv.Infrastructure
  - Entity Framework Core
  - Repositories
  - Database configuration
  - Identity implementation
  - External service implementations

- Rezerv.API
  - Controllers
  - Middleware
  - Dependency injection
  - Application configuration

Architecture rules:
- Domain must not depend on other layers.
- Application must not depend on Infrastructure or API.
- Infrastructure implements Application interfaces.
- API handles HTTP requests and delegates business logic to services.
- Keep controllers thin.
- Avoid putting business logic inside controllers.
- Follow existing repository and service patterns.

### Frontend Architecture

Use the existing feature-based folder structure.

Organize code into:
- components
- hooks
- services
- types
- utils

Keep feature-specific code inside its corresponding feature folder.

Shared components and utilities belong in shared locations.

Follow the existing import aliases and routing conventions.

## 4. Coding Standards

### General
- Follow DRY principles.
- Avoid unnecessary code duplication.
- Prefer simple and readable implementations.
- Write reusable components and functions.
- Use meaningful variable and function names.
- Avoid unnecessary abstractions.
- Avoid overengineering.
- Keep files focused on a single responsibility.
- Follow existing naming conventions.
- Do not refactor unrelated code.

### C#
- Use asynchronous methods where appropriate.
- Use dependency injection.
- Use DTOs for API communication.
- Keep entity properties simple with public getters and setters.
- Avoid exposing EF Core entities directly through API responses.
- Use proper validation and error handling.
- Follow existing service and repository patterns.
- Use CancellationToken when appropriate.

### TypeScript / React
- Use functional components and hooks.
- Use TypeScript types and interfaces.
- Avoid `any`.
- Keep components small and reusable.
- Extract reusable logic into custom hooks.
- Keep API requests inside service functions.
- Avoid duplicating API URL handling.
- Avoid unnecessary useEffect calls.
- Use existing shared components before creating new ones.
- Follow existing Tailwind CSS conventions.

## 5. Authentication and Authorization

The application uses JWT authentication and ASP.NET Core Identity.

Supported roles:
- Admin
- HotelManager
- Customer

Rules:
- Respect existing role-based authorization.
- Never expose protected functionality to unauthorized users.
- Validate permissions on the backend.
- Do not rely only on frontend route protection.
- Follow existing authentication and token-handling patterns.

## 6. Booking Rules

Important business rules:

- A customer books one room per booking.
- Check-out must be after check-in.
- Check-in cannot be in the past.
- Number of guests must be greater than zero.
- The selected room must be active.
- The selected room must belong to the specified hotel.
- Guest count cannot exceed room capacity.
- A room cannot have overlapping active bookings.
- Customers can cancel only Submitted or Approved bookings.
- Hotel managers and administrators can approve or reject bookings.

Always preserve existing booking business logic when making changes.

Do not introduce additional booking statuses or seed scenarios without explicit approval.

## 7. Database and Entity Framework

- Use PostgreSQL.
- Follow existing EF Core configurations.
- Use migrations for schema changes.
- Avoid unnecessary database schema changes.
- Use appropriate relationships and delete behaviors.
- Prevent N+1 query problems.
- Use AsNoTracking for read-only queries where appropriate.
- Avoid loading unnecessary related entities.
- Handle DateTime values consistently with UTC.

Never modify existing migrations or database data unnecessarily.

## 8. API Development

- Follow REST conventions.
- Use appropriate HTTP status codes.
- Validate incoming DTOs.
- Keep response structures consistent.
- Handle errors consistently.
- Protect endpoints with appropriate authorization.
- Avoid breaking existing API contracts without approval.

## 9. Frontend UI/UX

- Follow the existing application design.
- Use orange as the primary accent color.
- Use Tailwind CSS for styling.
- Prefer shadcn/ui components where appropriate.
- Use Lucide icons.
- Ensure responsive layouts.
- Provide loading, error, and empty states.
- Maintain consistent spacing, typography, and component styles.
- Avoid unnecessary visual complexity.

## 10. File and Code Changes

Before implementing a feature:

1. Inspect the existing implementation.
2. Understand the current architecture.
3. Identify reusable components and services.
4. Check related types, DTOs, and API endpoints.
5. Plan the smallest reasonable implementation.

While implementing:

- Modify only relevant files.
- Reuse existing functionality.
- Avoid duplicate services, hooks, and utilities.
- Do not create unnecessary files.
- Do not rename existing files without a good reason.
- Preserve existing functionality.

After implementing:

1. Check for compilation errors.
2. Run the relevant frontend or backend build.
3. Fix errors introduced by your changes.
4. Summarize what changed.
5. Mention any remaining issues.

## 11. Development Workflow

Work incrementally.

- Follow step-by-step implementation.
- Do not skip important steps.
- Do not implement multiple unrelated features at once.
- Do not refactor the entire application when implementing a small feature.
- Explain important architectural decisions briefly.
- Ask before making significant architectural changes.
- Ask before adding new dependencies.
- Do not commit or push changes without explicit permission.

When a feature is complete, provide a concise suggested Git commit message and the corresponding Git commands.

Do not push after every small change.

## 12. Important Instructions

- Always inspect existing code before changing it.
- Treat the existing implementation as the source of truth.
- Do not assume functionality exists without checking.
- Do not invent API endpoints, DTO properties, or entity relationships.
- Do not silently change business rules.
- Do not remove existing functionality without permission.
- Prefer consistency with the current codebase over introducing new patterns.
- Keep explanations concise and practical.

## 13. Priority

When instructions conflict, follow this priority:

1. Explicit user instructions.
2. Existing project architecture and conventions.
3. These project instructions.
4. General programming best practices.

# Security Rules

- NEVER read, open, inspect, or modify `.env` files.
- NEVER access `.env.local`, `.env.production`, or other environment files.
- NEVER read files containing credentials, API keys, passwords, tokens, or secrets.
- NEVER print, expose, or include secrets in terminal output.
- If configuration is required, ask the user to provide sanitized values.
- Use `.env.example` for configuration structure.
