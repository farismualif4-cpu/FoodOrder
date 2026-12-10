# FoodOrder Architecture

## Monorepo Layout

```text
FoodOrder/
  frontend/
    src/
      components/   # Reusable UI and layout components
      config/       # Frontend environment configuration
      hooks/        # Custom React hooks
      pages/        # Route-level page views
      services/     # Axios client & API service modules
      tests/        # Vitest + React Testing Library specs
  backend/
    prisma/         # Prisma schema and migrations
    src/
      config/       # Env validation, Prisma singleton, Cloudinary setup
      controllers/  # HTTP request/response orchestration
      middlewares/  # Rate limiting, Zod validation, 404, error handler
      routes/       # Versioned API route definitions (/api/v1)
      services/     # Business logic and database access
      utils/        # AppError, asyncHandler, response envelope
      validators/   # Zod schemas
    tests/          # Jest + Supertest API specs
  docs/             # Setup, architecture, and schema documentation
```

## Design Principles

1. **Separation of Concerns**: Routes forward to controllers; controllers delegate business logic to services; middlewares handle cross-cutting validation, rate limiting, and error formatting.
2. **Consistent API Envelope**:
   - Success: `{ success: true, message, data, meta? }`
   - Error: `{ success: false, error: { code, message, details? } }`
3. **Security Defaults**: Helmet headers, CORS origin whitelist, API rate limiting, Zod schema validation, and server-side monetary calculations.
