# Sweety - REST API Documentation

Base URL: `/api/v1`

All responses return JSON with a consistent envelope:

- Success: `{ "success": true, "message"?: "...", "data": ..., "pagination"?: ... }`
- Error: `{ "success": false, "message": "...", "code": "...", "details"?: [...] }`

Authentication uses an `HttpOnly` cookie named `sweety_token` set by `/auth/register` and `/auth/login`. Axios/fetch clients must send credentials (`withCredentials: true`).

---

## Health

### `GET /api/v1/health`

Checks API and PostgreSQL database connectivity without exposing sensitive configuration.

**Response `200 OK`**

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "sweety-api",
    "database": "connected",
    "timezone": "Asia/Kolkata",
    "today": "2026-12-24"
  }
}
```

---

## Authentication

### `POST /api/v1/auth/register`

Creates a new user account, hashes the password with bcrypt, sets the `HttpOnly` authentication cookie, and returns safe user fields.

**Request Body**

```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "password": "StrongPassword@123"
}
```

**Response `201 Created`**

```json
{
  "success": true,
  "message": "Account created successfully.",
  "data": {
    "user": {
      "id": "b6d9f94e-4b3e-468d-8e51-20a9cf4b10b2",
      "name": "Aarav Sharma",
      "email": "aarav@example.com",
      "createdAt": "2026-12-24T07:30:00.000Z",
      "updatedAt": "2026-12-24T07:30:00.000Z"
    }
  }
}
```

**Error Codes**: `400 VALIDATION_ERROR`, `409 EMAIL_ALREADY_EXISTS`, `429 RATE_LIMIT_EXCEEDED`

---

### `POST /api/v1/auth/login`

Authenticates an existing user and sets the `HttpOnly` JWT cookie.

**Request Body**

```json
{
  "email": "demo@sweety.example",
  "password": "SweetyDemo@123"
}
```

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Logged in successfully.",
  "data": {
    "user": {
      "id": "a1b2c3d4-0000-4000-8000-000000000001",
      "name": "Demo Patient",
      "email": "demo@sweety.example",
      "createdAt": "2026-12-24T07:30:00.000Z",
      "updatedAt": "2026-12-24T07:30:00.000Z"
    }
  }
}
```

**Error Codes**: `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `429 RATE_LIMIT_EXCEEDED`

---

### `POST /api/v1/auth/logout`

Clears the authentication cookie using matching cookie attributes.

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Logged out successfully."
}
```

---

### `GET /api/v1/auth/me` (Protected)

Returns the currently authenticated user's profile.

**Response `200 OK`**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "a1b2c3d4-0000-4000-8000-000000000001",
      "name": "Demo Patient",
      "email": "demo@sweety.example",
      "createdAt": "2026-12-24T07:30:00.000Z",
      "updatedAt": "2026-12-24T07:30:00.000Z"
    }
  }
}
```

**Error Codes**: `401 AUTHENTICATION_REQUIRED`, `401 INVALID_TOKEN`, `401 TOKEN_EXPIRED`

---

## Readings (All Protected)

Permitted `slot` enum values:

- `MORNING_FASTING` (display label: `Morning (fasting)`)
- `AFTER_BREAKFAST` (display label: `After breakfast`)
- `AFTER_LUNCH` (display label: `After lunch`)
- `AFTER_DINNER` (display label: `After dinner`)

### `POST /api/v1/readings`

Creates a glucose reading for the authenticated user.

**Request Body**

```json
{
  "date": "2026-10-15",
  "slot": "AFTER_LUNCH",
  "value": 135
}
```

**Response `201 Created`**

```json
{
  "success": true,
  "message": "Reading added successfully.",
  "data": {
    "id": "7b65d918-174f-4688-8b2f-df520e3748a1",
    "date": "2026-10-15",
    "slot": "AFTER_LUNCH",
    "slotLabel": "After lunch",
    "value": 135,
    "createdAt": "2026-10-15T08:00:00.000Z",
    "updatedAt": "2026-10-15T08:00:00.000Z"
  }
}
```

**Validation Errors**

- `400 VALUE_REQUIRED`: `"Please enter a glucose value."`
- `400 INVALID_GLUCOSE_VALUE`: `"Value must be between 40 and 600 mg/dl."`
- `400 FUTURE_DATE`: `"Date cannot be in the future."`
- `400 INVALID_DATE`: `"Please enter a valid date in YYYY-MM-DD format."`
- `400 SLOT_REQUIRED` / `INVALID_SLOT`
- `409 DAILY_LIMIT_REACHED`: `"You can add only 4 readings per day."` (checked before duplicate-slot)
- `409 DUPLICATE_SLOT`: `"You already have an After lunch reading for this date."`

---

### `GET /api/v1/readings`

Lists readings belonging to the authenticated user with filtering and pagination. Sorted deterministically by most recent date first, then natural slot order (`MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`).

**Query Parameters (all optional)**

- `date`: Exact `YYYY-MM-DD` date filter
- `startDate`: Inclusive start date (`YYYY-MM-DD`)
- `endDate`: Inclusive end date (`YYYY-MM-DD`)
- `slot`: One of the 4 permitted slot enum values
- `page`: Positive integer (default: `1`)
- `limit`: Positive integer (default: `20`, max: `100`)

**Response `200 OK`**

```json
{
  "success": true,
  "data": [
    {
      "id": "7b65d918-174f-4688-8b2f-df520e3748a1",
      "date": "2026-10-15",
      "slot": "AFTER_LUNCH",
      "slotLabel": "After lunch",
      "value": 135,
      "createdAt": "2026-10-15T08:00:00.000Z",
      "updatedAt": "2026-10-15T08:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3
  }
}
```

---

### `GET /api/v1/readings/:id`

Returns a single reading owned by the authenticated user. Returns `404` if not found or owned by another user.

---

### `PATCH /api/v1/readings/:id`

Updates any subset of `date`, `slot`, or `value` on an owned reading. Excludes the current reading from duplicate-slot and daily-limit checks.

**Request Body**

```json
{
  "value": 142
}
```

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Reading updated successfully.",
  "data": {
    "id": "7b65d918-174f-4688-8b2f-df520e3748a1",
    "date": "2026-10-15",
    "slot": "AFTER_LUNCH",
    "slotLabel": "After lunch",
    "value": 142,
    "createdAt": "2026-10-15T08:00:00.000Z",
    "updatedAt": "2026-10-15T08:15:00.000Z"
  }
}
```

**Error Codes**: `400`, `401`, `404 READING_NOT_FOUND`, `409 DAILY_LIMIT_REACHED`, `409 DUPLICATE_SLOT`

---

### `DELETE /api/v1/readings/:id`

Deletes a reading owned by the authenticated user. Returns `404` if not found or owned by another user.

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Reading deleted successfully."
}
```

---

## Reports (All Protected)

All reports calculate `highest`, `lowest`, `average` (rounded to 1 decimal place), and `count` using PostgreSQL aggregation across all matching records (never a paginated subset). When `count` is `0`, `highest`, `lowest`, and `average` are returned as `null`.

### `GET /api/v1/reports/daily?date=YYYY-MM-DD`

Statistics and ordered readings for the selected date only.

```json
{
  "success": true,
  "data": {
    "type": "daily",
    "selectedDate": "2026-10-15",
    "startDate": "2026-10-15",
    "endDate": "2026-10-15",
    "highest": 150,
    "lowest": 100,
    "average": 126.5,
    "count": 4,
    "readings": []
  }
}
```

---

### `GET /api/v1/reports/month-to-date?date=YYYY-MM-DD`

Statistics from the 1st of the selected date's month through the selected date, inclusive.

Example for `date=2026-10-15`: `startDate=2026-10-01`, `endDate=2026-10-15`.

---

### `GET /api/v1/reports/monthly?date=YYYY-MM-DD`

Statistics for the complete **previous calendar month** relative to the selected date.

Example for `date=2026-10-15`: `startDate=2026-09-01`, `endDate=2026-09-30`.

Handles January-to-December year transitions and leap-year February (28 vs 29 days).

---

### `GET /api/v1/reports/trends?date=YYYY-MM-DD&range=month-to-date`

Returns chronologically sorted actual readings for chart visualization (no missing-day interpolation).

Supported `range` values: `daily`, `month-to-date` (default), `monthly`.

---

## HTTP Status Codes

- `200` OK
- `201` Created
- `400` Validation / malformed input
- `401` Unauthenticated / invalid or expired token
- `403` Forbidden (e.g. rejected cross-origin CSRF header)
- `404` Resource or route not found (also returned for another user's reading ID)
- `409` Conflict (duplicate email, duplicate slot, daily limit reached)
- `429` Too many requests
- `500` Unexpected server error
