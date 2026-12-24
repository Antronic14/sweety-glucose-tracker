# Sweety - Architecture Overview

## 1. System Architecture

Sweety is structured as a clean npm-workspaces monorepo with clear separation between the frontend client, REST API backend, and PostgreSQL database:

```text
+----------------------------------+
|   React + Vite Frontend (5173)   |
|   Tailwind CSS, Recharts, Axios  |
|   (withCredentials: true)        |
+----------------+-----------------+
                 | HTTP / JSON + HttpOnly Cookie
                 v
+----------------+-----------------+
|  Node.js + Express API (5000)    |
|  Helmet, CORS, CSRF Origin Check |
|  Rate Limit, Zod, JWT, bcrypt    |
+----------------+-----------------+
                 | Parameterized Queries (Prisma ORM)
                 v
+----------------+-----------------+
|         PostgreSQL (5432)        |
|  users & readings tables         |
|  UNIQUE(user_id, date, slot)     |
|  CHECK(value BETWEEN 40 AND 600) |
+----------------------------------+
```

## 2. Backend Layering

The Express API (`server/src/`) follows a pragmatic layered architecture without unnecessary abstraction:

- `config/`: Environment validation (`env.js`), Prisma singleton (`prisma.js`), and domain constants (`constants.js`).
- `routes/`: Endpoint registration and middleware binding (`/api/v1/auth`, `/api/v1/readings`, `/api/v1/reports`, `/api/v1/health`).
- `controllers/`: HTTP request parsing, validator invocation, cookie handling, and standardized JSON responses.
- `validators/`: Strict request and query validation using Zod and explicit helper validators producing exact domain error messages and codes.
- `services/`: Business logic, database access, validation precedence, concurrency conflict handling, and PostgreSQL aggregation queries.
- `middleware/`: JWT cookie verification (`auth.js`), trusted-origin CSRF check (`csrf.js`), rate limiting (`rateLimiter.js`), and centralized error handling (`errorHandler.js`).
- `utils/`: Date-only timezone helpers (`dateUtils.js`), cookie option builders (`cookies.js`), `AppError.js`, and `asyncHandler.js`.

## 3. Database Design & Integrity

### Tables

#### `users`

- `id` (`UUID`, primary key)
- `name` (`VARCHAR(100)`, not null)
- `email` (`VARCHAR(254)`, unique, not null; trimmed and lowercased before storage/lookup)
- `password_hash` (`VARCHAR(255)`, not null; bcrypt hash)
- `created_at`, `updated_at` (`TIMESTAMPTZ`)

#### `readings`

- `id` (`UUID`, primary key)
- `user_id` (`UUID`, foreign key -> `users.id` with `ON DELETE CASCADE`)
- `date` (`DATE`, not null; calendar date only, zero timezone drift)
- `slot` (`ReadingSlot` enum: `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`)
- `value` (`INTEGER`, not null)
- `created_at`, `updated_at` (`TIMESTAMPTZ`)

### Enforced Constraints

1. `UNIQUE (email)` on `users`.
2. `UNIQUE (user_id, date, slot)` on `readings` guarantees at most one reading per slot per day and, combined with the 4-value enum, strictly enforces the 4-readings-per-day cap even under concurrent requests.
3. `CHECK (value >= 40 AND value <= 600)` applied directly via SQL migration prevents out-of-range inserts even outside the application layer.
4. `INDEX (user_id, date)` accelerates user-scoped filtering and report aggregation queries.
5. `ON DELETE CASCADE` removes all readings when a user account is deleted.

## 4. Date Handling Strategy

Reading dates are stored as PostgreSQL `DATE` values (strict `YYYY-MM-DD`), never as timestamps. On the server:

- Current date is resolved in the configurable `APP_TIMEZONE` (default: `Asia/Kolkata`) via `Intl.DateTimeFormat`.
- Dates sent to Prisma are constructed at UTC midnight (`${dateStr}T00:00:00.000Z`) and serialized back via `.toISOString().slice(0, 10)`, eliminating timezone-shift bugs.
- Month-to-date ranges span `YYYY-MM-01` through `selectedDate` inclusive.
- Monthly report ranges represent the complete previous calendar month (handling January-to-December year rollovers, 28/29-day February, and 30/31-day months).

## 5. Security Architecture

- **Authentication**: Signed HS256 JWT stored strictly in an `HttpOnly` cookie (`SameSite=Lax`, `Secure` in production). No tokens are stored in `localStorage`.
- **Password Storage**: bcrypt with configurable salt rounds (default: `12`). Passwords exceeding bcrypt's 72-byte limit are explicitly rejected.
- **Authorization / IDOR Prevention**: Every reading and report query filters strictly by `req.userId` derived from the verified JWT. Spoofed `userId` values in request bodies are ignored. Reading lookups, updates, and deletions for nonexistent or foreign IDs return HTTP `404`.
- **CSRF Protection**: State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) carrying an `Origin` or `Referer` header must match an explicitly configured origin in `CLIENT_URL`; mismatches are rejected with HTTP `403`.
- **Hardening**: Helmet security headers, restricted credentialed CORS, rate limiting on authentication and API routes, `16kb` request body limits, strict startup env validation, parameterized Prisma queries, and safe production error messages.

## 6. Frontend Architecture

The React + Vite frontend (`client/src/`) is organized around reusable components and service modules:

- `context/AuthContext.jsx`: Restores session state via `GET /api/v1/auth/me` on mount; prevents flashing protected routes before auth resolves.
- `services/`: Axios client configured with `withCredentials: true` plus domain services (`authService`, `readingService`, `reportService`).
- `layouts/AppLayout.jsx`: Responsive dashboard shell with persistent desktop sidebar, mobile drawer, sticky header, and footer disclaimer.
- `components/readings/`: Reusable `ReadingForm` (validated with `react-hook-form`), `ReadingFormModal`, `SlotCards`, and `RecentReadingsTable`.
- `components/charts/GlucoseTrendChart.jsx`: Recharts line chart displaying actual recorded points without interpolating missing days.
- `pages/`: `LoginPage`, `RegisterPage`, `DashboardPage`, `ReadingsPage`, `ReportsPage`, `ProfilePage`, and `NotFoundPage`.
