# Sweety - Blood Glucose Tracker

Sweety is a personal blood glucose tracking web application built as a full-stack technical assignment. It enables authenticated users to record up to four structured blood glucose readings per day, manage historical entries with filtering and pagination, and review accurate daily, month-to-date, and previous-calendar-month statistical reports backed by PostgreSQL.

> **Medical Disclaimer**: Sweety is a personal tracking tool only and does not provide medical diagnosis, treatment recommendations, or replace professional medical advice.

---

## 1. Problem Statement

People managing blood glucose need a focused, reliable log that prevents accidental duplicate entries, enforces sane data bounds, avoids timezone-related date drift, and reports accurate summary statistics across daily and monthly windows. Sweety solves this with strict frontend, backend, and database-level constraints paired with a clean, responsive dashboard.

---

## 2. Main Features

- **Account-Isolated Authentication**: Registration, login, logout, and persistent sessions via signed `HttpOnly` JWT cookies and bcrypt password hashing (default 12 salt rounds).
- **Structured Daily Reading Slots**: Up to four readings per calendar day (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`) with visual daily completion progress.
- **Full CRUD & Validation**: Add, view, edit, and delete readings with strict validation enforced on the frontend, backend, and PostgreSQL database.
- **Accurate Reports (PostgreSQL Aggregation)**:
  - **Daily**: Selected date only, including ordered slot readings.
  - **Month-to-Date**: First day of the selected date's month through the selected date, inclusive.
  - **Monthly**: Complete **previous calendar month** relative to the selected date (handles January-to-December transitions and leap-year February).
- **Filtering & Server-Side Pagination**: Filter reading history by exact date, date range, or time slot with deterministic sorting (newest date first, natural slot order within each date).
- **Interactive Trend Charts**: Recharts line visualizations plotting real database readings without interpolating missing measurements.
- **Responsive Accessible UI**: Designed for mobile (`375px+`), tablet (`768px+`), and desktop (`1024px+`) viewports with keyboard-accessible modals, Escape-key dismissal, proper form labels, and ARIA attributes.
- **Docker Support & Idempotent Seed Script**: Ready-to-run `docker-compose.yml` and deterministic demo seed script.

---

## 3. Technology Stack

### Frontend

- React 18 with Vite
- JavaScript ES6+
- Tailwind CSS
- React Router DOM
- Axios (`withCredentials: true`)
- React Context API (authentication)
- React Hook Form
- Recharts
- Lucide React icons
- React Hot Toast
- Vitest & React Testing Library

### Backend

- Node.js (v20+) & Express.js (ES modules)
- PostgreSQL 16
- Prisma ORM (migrations + parameterized queries)
- bcrypt
- JSON Web Token (`jsonwebtoken`)
- Zod validation
- Helmet, CORS, Express Rate Limit, Cookie Parser
- Jest & Supertest

### Tooling

- npm workspaces monorepo
- Docker & Docker Compose
- ESLint & Prettier
- Git

---

## 4. Screenshots

Screenshots captured from the running application are stored in [`docs/screenshots/`](docs/screenshots/):

| View | File |
| --- | --- |
| Login | [`01-login.png`](docs/screenshots/01-login.png) |
| Registration | [`02-registration.png`](docs/screenshots/02-registration.png) |
| Dashboard | [`03-dashboard.png`](docs/screenshots/03-dashboard.png) |
| Add Reading Modal | [`04-add-reading.png`](docs/screenshots/04-add-reading.png) |
| Validation Error State | [`05-validation-error.png`](docs/screenshots/05-validation-error.png) |
| My Readings (Filters & Pagination) | [`06-my-readings.png`](docs/screenshots/06-my-readings.png) |
| Daily Report | [`07-daily-report.png`](docs/screenshots/07-daily-report.png) |
| Month-to-Date Report | [`08-month-to-date-report.png`](docs/screenshots/08-month-to-date-report.png) |
| Monthly Report (Previous Month) | [`09-monthly-report.png`](docs/screenshots/09-monthly-report.png) |
| Mobile Dashboard (375px) | [`10-mobile-dashboard.png`](docs/screenshots/10-mobile-dashboard.png) |

---

## 5. Architecture Overview

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the complete architecture guide.

- Frontend communicates exclusively with `/api/v1` over credentialed Axios requests.
- Backend validates environment variables at startup, enforces JWT cookie authentication and trusted-origin CSRF checks, and derives `userId` strictly from the verified token.
- PostgreSQL stores reading dates as `DATE` values (no timestamps/timezone shift) and enforces uniqueness and glucose value bounds at the schema level.

---

## 6. Project Folder Structure

```text
sweety/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── charts/
│   │   │   ├── common/
│   │   │   ├── readings/
│   │   │   └── reports/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── tests/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── server/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   ├── .env.test.example
│   ├── Dockerfile
│   ├── docker-entrypoint.sh
│   └── package.json
├── docs/
│   ├── screenshots/
│   ├── API.md
│   └── ARCHITECTURE.md
├── docker-compose.yml
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 7. Database Schema Summary

- **`users`**: `id` (UUID PK), `name` (VARCHAR 100), `email` (VARCHAR 254, UNIQUE, normalized lowercase/trimmed), `password_hash` (VARCHAR 255), `created_at`, `updated_at`.
- **`readings`**: `id` (UUID PK), `user_id` (UUID FK -> `users.id` ON DELETE CASCADE), `date` (`DATE`), `slot` (`ReadingSlot` enum), `value` (`INTEGER`), `created_at`, `updated_at`.
- **`ReadingSlot` enum**: `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`.
- **Constraints**:
  - `UNIQUE (user_id, date, slot)` (prevents duplicate slots and >4 readings/day, including concurrent requests).
  - `CHECK (value >= 40 AND value <= 600)` (enforced via committed SQL migration).
  - `INDEX (user_id, date)` (accelerates user-scoped filtering and aggregations).

---

## 8. Prerequisites

- Node.js `>= 20.0.0`
- npm `>= 10.0.0`
- PostgreSQL `>= 14` (for manual local setup)
- Docker & Docker Compose (optional, for containerized setup)

---

## 9. Manual Local Setup

### 1. Install dependencies

From the repository root:

```bash
npm install
```

### 2. Configure environment variables

**macOS / Linux:**

```bash
cp server/.env.example server/.env
cp server/.env.test.example server/.env.test
cp client/.env.example client/.env
```

**Windows PowerShell:**

```powershell
Copy-Item server\.env.example server\.env
Copy-Item server\.env.test.example server\.env.test
Copy-Item client\.env.example client\.env
```

Edit `server/.env` and `server/.env.test` to set your PostgreSQL `DATABASE_URL` and a strong `JWT_SECRET` (minimum 32 characters).

### 3. Create PostgreSQL databases

Create both development and test databases:

```sql
CREATE DATABASE sweety;
CREATE DATABASE sweety_test;
```

### 4. Apply migrations and generate Prisma Client

Run from inside `server/`:

```bash
cd server
npx prisma migrate deploy
npx prisma generate
```

### 5. Seed demo data (optional, idempotent)

```bash
node prisma/seed.js
```

Running the seed script multiple times does not create duplicate readings. The seed script skips execution automatically when `NODE_ENV=production`.

### 6. Start the backend server

From the repository root:

```bash
npm run dev:server
```

API health check: `http://localhost:5000/api/v1/health`

### 7. Start the frontend development server

In a separate terminal, from the repository root:

```bash
npm run dev:client
```

Application URL: `http://localhost:5173`

---

## 10. Docker Setup

> **Verification Note**: Docker and Docker Compose are not installed in the development environment where this submission was built, so `docker compose up --build` has been reviewed statically but **has not been executed locally**. Manual PostgreSQL local setup, migrations, seeding, tests, and browser flows have all been executed and verified.

1. Copy the root environment template:

   ```bash
   cp .env.example .env
   ```

   Update `JWT_SECRET` in `.env` with a strong random secret (32+ characters).

2. Start PostgreSQL, the Express API (auto-applies Prisma migrations on startup via `docker-entrypoint.sh`), and the Nginx-served React frontend:

   ```bash
   docker compose up --build
   ```

3. Optional: seed the demo user inside the running server container:

   ```bash
   docker compose exec server node prisma/seed.js
   ```

4. Access the app at `http://localhost:5173` and API at `http://localhost:5000/api/v1/health`.

---

## 11. Running Automated Tests & Checks

### Backend Integration Tests (Jest + Supertest)

Requires a running PostgreSQL test database matching `DATABASE_URL` in `server/.env.test` with migrations applied:

```bash
cd server
# PowerShell:
$env:DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/sweety_test"; npx prisma migrate deploy
# macOS / Linux:
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/sweety_test" npx prisma migrate deploy

cd ..
npm run test:server
```

### Frontend Unit Tests (Vitest + React Testing Library)

```bash
npm run test:client
```

### Lint and Production Build

```bash
npm run lint
npm run build
```

---

## 12. Demo Login Credentials

After running `server/prisma/seed.js`:

- **Email**: `demo@sweety.example`
- **Password**: `SweetyDemo@123`

These credentials are for local demonstration only.

---

## 13. API Endpoint Overview

See [`docs/API.md`](docs/API.md) for full request/response examples and error codes.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | API and database health check |
| `POST` | `/api/v1/auth/register` | Public | Register a new account |
| `POST` | `/api/v1/auth/login` | Public | Authenticate and set `HttpOnly` cookie |
| `POST` | `/api/v1/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/v1/auth/me` | Required | Get current authenticated user |
| `POST` | `/api/v1/readings` | Required | Create a glucose reading |
| `GET` | `/api/v1/readings` | Required | List readings with filters and pagination |
| `GET` | `/api/v1/readings/:id` | Required | Fetch a single owned reading |
| `PATCH` | `/api/v1/readings/:id` | Required | Update an owned reading |
| `DELETE` | `/api/v1/readings/:id` | Required | Delete an owned reading |
| `GET` | `/api/v1/reports/daily?date=YYYY-MM-DD` | Required | Daily stats and ordered slot readings |
| `GET` | `/api/v1/reports/month-to-date?date=YYYY-MM-DD` | Required | Month-to-date stats (inclusive) |
| `GET` | `/api/v1/reports/monthly?date=YYYY-MM-DD` | Required | Previous calendar month stats |
| `GET` | `/api/v1/reports/trends?date=YYYY-MM-DD&range=...` | Required | Chronological reading points for charts |

---

## 14. Report Calculations

All reports compute `highest`, `lowest`, `average`, and `count` using PostgreSQL aggregate functions over the entire matching date range (never a paginated subset).

- Averages are calculated across individual readings (not averages of daily averages) and rounded to **one decimal place** (displayed as e.g. `126.5` or `120.0`).
- Example for readings `100, 121, 135, 150`:
  - Highest: `150`
  - Lowest: `100`
  - Average: `126.5`
  - Count: `4`
- When no readings exist for a period, `count` is `0` and `highest`, `lowest`, and `average` are `null`.

---

## 15. Validation Rules & Precedence

Enforced on both frontend and backend:

1. **Required glucose value**: Missing, null, or empty values return `"Please enter a glucose value."`.
2. **Whole number range (40-600 mg/dL)**: Rejects decimals (no silent rounding), negatives, non-numeric input, `< 40`, and `> 600` with `"Value must be between 40 and 600 mg/dl."`. Boundaries `40` and `600` are valid.
3. **Maximum four readings per day (precedence)**: Checked before duplicate-slot validation when creating a reading. If all 4 slots are occupied for a date, returns `"You can add only 4 readings per day."` (`409`).
4. **One reading per slot per day**: If fewer than 4 readings exist and the chosen slot is already occupied, returns e.g. `"You already have an After lunch reading for this date."` (`409`). Also enforced at the PostgreSQL level via composite unique constraint, including concurrent requests.
5. **No future dates**: Strict `YYYY-MM-DD` calendar validation (rejects invalid dates like `2026-02-30`). Future dates relative to `APP_TIMEZONE` (default `Asia/Kolkata`) return `"Date cannot be in the future."`.
6. **Valid slot required**: Only the four enum values are accepted.

When editing a reading, the reading being edited is excluded from daily-limit and duplicate-slot checks.

---

## 16. Security Considerations

- Passwords hashed with bcrypt (`BCRYPT_SALT_ROUNDS`, default `12`); passwords > 72 bytes rejected.
- Signed HS256 JWTs stored strictly in `HttpOnly` cookies (`SameSite=Lax`, `Secure` in production); never stored in `localStorage`.
- Every reading/report query scopes strictly to `req.userId` derived from the verified JWT; foreign or missing reading IDs return `404`.
- Trusted-origin CSRF protection rejects cross-origin state-changing requests (`403`).
- Helmet security headers, restricted CORS, authentication/API rate limiters, `16kb` JSON body limit, startup env validation, parameterized Prisma queries, and safe production error messages.

---

## 17. Implemented Bonus Features

1. **Server-side Pagination**: `page` and `limit` query params (default `20`, max `100`) integrated with frontend filters and controls.
2. **Glucose Trend Charts**: Interactive Recharts line charts for month-to-date and previous calendar month reports using real database records without interpolation.
3. **Docker Configuration**: `docker-compose.yml`, multi-stage frontend Dockerfile with Nginx, backend Dockerfile with automatic `prisma migrate deploy` entrypoint, and `.dockerignore` files.
4. **Frontend Automated Tests**: Vitest + React Testing Library tests covering `ReadingForm` rendering, validation rules, valid submission, backend error display, and loading states.

---

## 18. Notes and Assumptions

- PostgreSQL is used as the sole persistent application database.
- Reading dates are calendar dates (`DATE`), not timestamps.
- The default application timezone is `Asia/Kolkata` and can be changed via `APP_TIMEZONE`.
- **Monthly** report explicitly means the complete **previous calendar month**, not the current month or rolling last 30 days.
- Averages are computed across individual readings, not averages of daily averages.
- Daily maximum validation (4 readings) takes precedence over duplicate-slot validation when all 4 slots are occupied.
- Glucose values are recorded in `mg/dL`.
- The application is strictly a personal tracking tool and makes no medical diagnosis or treatment recommendations.

---

## 19. Future Improvements

- Redis caching for frequently requested historical reports.
- BullMQ background jobs for optional tracking reminders.
- Role-based access (e.g., read-only clinician sharing).
- Email verification and password reset flows.
- Exportable CSV and PDF reports.
- Per-user timezone preferences.
- Production observability and structured request logging.
