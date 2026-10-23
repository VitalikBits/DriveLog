# DriveLog — API Contract

**Version:** 0.1.0 (DRAFT — for Frontend, Backend and QA approval)  
**Status:** Proposed, not implemented.  
**Machine-readable specification:** [`openapi.yaml`](./openapi.yaml)

## 1. Purpose and ownership

This contract defines HTTP requests from Frontend to Backend, and responses returned by Backend. It covers all six DriveLog modules, even though implementation is scheduled across three sprints.

| Role | Responsibility |
|---|---|
| Backend | Implement routes, authentication, authorization, validation, persistence, calculations, error format |
| Frontend | Send specified JSON and auth credentials; handle response codes; display UI and PDF; obtain browser geolocation |
| QA | Test positive and negative scenarios against the same contract and project test cases |

**Base URL (local, proposed):** `http://localhost:3000`  
**Request/response format:** JSON, except PDF download and empty `204` responses.  
**Date/time:** ISO 8601, UTC, e.g. `2026-10-22T10:00:00Z`.  
**Distance:** km; odometer: integer km; fuel: liters; consumption: L/100 km.  
**Money:** UAH, JSON numeric amounts, database DECIMAL; no floating-point arithmetic for financial totals.  
**Naming:** `snake_case` for JSON keys. IDs are UUIDs.  
**Authorization:** `Authorization: Bearer <access_token>` on protected routes. A user may access only their own vehicles and dependent records; use `404` for another user's resource to avoid revealing its existence.

## 2. Authentication flow (proposed)

- `POST /api/auth/register`: creates user; returns user and short-lived access token; sets refresh token as an `HttpOnly`, `Secure` cookie (for local HTTP development, cookie security must be configured appropriately).
- `POST /api/auth/login`: same response shape; returns `401` for invalid credentials.
- `POST /api/auth/refresh`: sends refresh cookie (`credentials: 'include'`); rotates refresh token and returns new access token.
- `POST /api/auth/logout`: revokes refresh session, clears cookie; `204`.
- `GET /api/auth/me`: returns current user; requires access token.

**Browser integration:** for cross-origin cookie requests, Backend must configure an explicit CORS origin and credentials; Frontend must send `credentials: 'include'`. CSRF protections for cookie-based refresh/logout must be decided before implementation. Access tokens should not be stored in localStorage by default.

### Example: register

`POST /api/auth/register`

```json
{
  "email": "driver@example.com",
  "password": "StrongPass123"
}
```

`201 Created` (plus refresh cookie):

```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "driver@example.com",
    "created_at": "2026-10-22T10:00:00Z"
  },
  "tokens": {
    "access_token": "<jwt>",
    "token_type": "Bearer",
    "expires_in": 900
  }
}
```

## 3. Endpoint inventory

| Sprint | Method | Endpoint | Purpose | Successful status |
|---|---|---|---|---|
| 1 | POST | `/api/auth/register` | Register | 201 |
| 1 | POST | `/api/auth/login` | Log in | 200 |
| 1 | POST | `/api/auth/refresh` | Rotate refresh token | 200 |
| 1 | POST | `/api/auth/logout` | Log out | 204 |
| 1 | GET | `/api/auth/me` | Current user | 200 |
| 1 | GET | `/api/vehicles` | Own vehicles | 200 |
| 1 | POST | `/api/vehicles` | Create vehicle | 201 |
| 1 | GET | `/api/vehicles/{id}` | Vehicle details | 200 |
| 1 | PATCH | `/api/vehicles/{id}` | Edit vehicle | 200 |
| 1 | DELETE | `/api/vehicles/{id}` | Delete vehicle and dependent logs | 204 |
| 1 | GET | `/api/vehicles/{id}/fuel-logs` | List fuel logs | 200 |
| 1 | POST | `/api/vehicles/{id}/fuel-logs` | Add fuel log | 201 |
| 2 | GET | `/api/vehicles/{id}/service-logs` | List service history | 200 |
| 2 | POST | `/api/vehicles/{id}/service-logs` | Add service record | 201 |
| 2 | PATCH | `/api/vehicles/{id}/service-logs/{logId}` | Edit service details | 200 |
| 2 | DELETE | `/api/vehicles/{id}/service-logs/{logId}` | Delete service record | 204 |
| 2 | GET | `/api/vehicles/{id}/maintenance` | Maintenance status | 200 |
| 2 | GET | `/api/vehicles/{id}/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD` | Aggregate costs | 200 |
| 2 | GET | `/api/vehicles/{id}/report?from=YYYY-MM-DD&to=YYYY-MM-DD` | Download PDF | 200 |
| 3 | GET | `/api/places?lat=...&lon=...&radius_km=...` | Search nearby places | 200 |

**No PATCH or DELETE for individual fuel logs:** fuel history is append-only; deleting the parent vehicle cascades to logs.

## 4. Vehicle contract

`POST /api/vehicles`

```json
{
  "brand": "Volkswagen",
  "model": "Golf IV",
  "year": 2000,
  "fuel_type": "PETROL",
  "engine_volume": 1.6,
  "initial_mileage": 234000
}
```

`201 Created`:

```json
{
  "id": "7c99bce3-6c48-4a67-84c5-5a9b50e48211",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "brand": "Volkswagen",
  "model": "Golf IV",
  "year": 2000,
  "fuel_type": "PETROL",
  "engine_volume": 1.6,
  "initial_mileage": 234000,
  "current_mileage": 234000,
  "created_at": "2026-10-22T10:00:00Z",
  "updated_at": "2026-10-22T10:00:00Z"
}
```

- `GET /api/vehicles` returns an array (empty `[]` when no vehicles).
- `PATCH /api/vehicles/{id}` accepts editable vehicle characteristics; `initial_mileage` and `current_mileage` are **not editable** through this route to protect history.
- `DELETE /api/vehicles/{id}` returns `204` and deletes fuel/service logs via cascade. Frontend should confirm this destructive action.

## 5. Fuel contract

`POST /api/vehicles/{id}/fuel-logs`

```json
{
  "date": "2026-10-22T10:00:00Z",
  "mileage": 234500,
  "liters": 35.5,
  "cost": 2100,
  "is_full_tank": true
}
```

`201 Created`:

```json
{
  "id": "5bcfe69e-b8db-443d-bdcc-8c5707f7bd91",
  "vehicle_id": "7c99bce3-6c48-4a67-84c5-5a9b50e48211",
  "date": "2026-10-22T10:00:00Z",
  "mileage": 234500,
  "liters": 35.5,
  "cost": 2100,
  "is_full_tank": true,
  "consumption_l_per_100km": null,
  "created_at": "2026-10-22T10:00:00Z"
}
```

**Rules:** mileage >= vehicle current mileage (equal is allowed); liters > 0; cost >= 0; `is_full_tank` must be explicitly sent as true or false. On creation, `current_mileage` becomes the maximum of its previous value and new mileage, within one database transaction. `consumption_l_per_100km` is `null` when calculation is not possible (e.g. first refueling, zero odometer delta). Exact partial-fill algorithm remains **TBD**; no false numerical result should be returned. List responses are arrays sorted chronologically (oldest first; tie-break by ID).

## 6. Service and maintenance contract

`POST /api/vehicles/{id}/service-logs`

```json
{
  "date": "2026-10-22T10:00:00Z",
  "mileage": 235000,
  "category": "BRAKES",
  "description": "Replace brake pads",
  "service_location": "Local garage",
  "parts_cost": 1500,
  "labor_cost": 600,
  "resets_maintenance_interval": false
}
```

`201 Created` returns these fields plus `id`, `vehicle_id`, `total_cost: 2100`, `created_at`, `updated_at`.

- `mileage` is **required**. This is explicitly tested in TC-036, although the earlier database draft incorrectly marked it nullable.
- `mileage` must be >= vehicle current mileage when creating the record; creating a record may increase the odometer atomically.
- Category enum (proposed): `OIL`, `BRAKES`, `SUSPENSION`, `PARTS`, `LABOR`, `OTHER`.
- `parts_cost` and `labor_cost` are both required and nonnegative; `total_cost` is calculated, not stored.
- `PATCH` allows description, date, location, category, costs and maintenance-reset flag. Editing mileage is excluded pending an agreed historical correction policy.
- `DELETE` is proposed; reminder calculation must be recomputed if the deleted record was qualifying maintenance.
- `GET /api/vehicles/{id}/maintenance` returns `current_mileage`, `last_maintenance_mileage`, `interval_km: 10000`, `km_until_next_service`, `needs_service`. If no qualifying maintenance baseline exists, the last three values other than interval are nullable as appropriate; **baseline policy TBD**.
- A reminder becomes due at exactly 10,000 km since last qualifying maintenance (TC-039); a new qualifying service resets the interval (TC-041).

## 7. Analytics contract

`GET /api/vehicles/{id}/analytics?from=2026-10-01&to=2026-10-31`

`200 OK`:

```json
{
  "period": {"from": "2026-10-01", "to": "2026-10-31"},
  "total_cost": 4200,
  "fuel_cost": 2100,
  "service_cost": 600,
  "parts_cost": 1500,
  "average_consumption_l_per_100km": null,
  "current_mileage": 235000,
  "cost_per_km": 4.2
}
```

The example assumes 1,000 km driven since initial mileage and a total of 4,200 UAH. Period bounds are inclusive calendar dates (UTC interpretation proposed). Cost per km = total expenses divided by distance driven, if distance > 0; otherwise `null`. Fuel, parts and labor/service buckets must not double-count the same amount. Average consumption follows the agreed fuel algorithm. Empty periods return zeros and `null` for unavailable ratios.

## 8. PDF report contract

`GET /api/vehicles/{id}/report?from=2026-10-01&to=2026-10-31`

Returns `200 OK` with `Content-Type: application/pdf` and `Content-Disposition: attachment; filename="drivelog-report.pdf"`. PDF contains vehicle information, fuel and service tables, and total expenses. Frontend handles this as a binary Blob, **not JSON**.

## 9. Nearby places contract (Sprint 3; provider TBD)

`GET /api/places?lat=49.84&lon=24.03&radius_km=10&category=SERVICE&min_rating=4&q=repair`

Returns a JSON array of places. Each place includes `id`, `name`, `category`, `latitude`, `longitude`, and may include `address`, `distance_km`, `rating`, `phone` when provided by the external service. Browser location permission is a **Frontend responsibility**. The selected provider, rate limits, available ratings, and geocoding fallback must be agreed before implementation.

## 10. Error format

All JSON errors use the same structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": [
      {"field": "mileage", "message": "Must be at least current_mileage"}
    ]
  }
}
```

| Status | Meaning |
|---|---|
| `400` | Malformed JSON, invalid query syntax |
| `401` | Missing/invalid/expired authentication |
| `403` | Authenticated but action forbidden (if applicable) |
| `404` | Resource not found or not owned by requester |
| `409` | Conflict, e.g. duplicate email |
| `422` | Valid JSON but invalid business values |
| `500` | Unexpected server failure |
| `502` | External map provider failed |

For `204 No Content`, response body is empty. Passwords, password hashes, refresh tokens, and stack traces must never appear in JSON responses.

## 11. QA acceptance mapping

| Feature | Related tests |
|---|---|
| Auth | TC-001–TC-007 |
| Vehicles | TC-008–TC-014 |
| Fuel | TC-015–TC-030 |
| Service & reminders | TC-031–TC-042 |
| Analytics | TC-043–TC-055 |
| PDF | TC-056–TC-060 |
| Places / map | TC-061–TC-068 |

## 12. Decisions to approve before implementation

1. **Service mileage conflict:** change `docs/database-design.md` and Prisma schema to `service_logs.mileage NOT NULL` to match TC-036.
2. **Maintenance record:** confirm what qualifies as a reset and how initial mileage is treated before first maintenance.
3. **Fuel:** approve formula for partial refuels, consecutive full tanks, and chronological ordering.
4. **Auth:** approve HttpOnly refresh cookie, CORS/CSRF policy, expiry, logout behavior.
5. **Service history:** approve whether edit/delete are supported and the immutable-mileage rule.
6. **Costs:** confirm UAH-only assumption and how fuel/service/parts are categorized.
7. **Maps:** choose external provider and decide whether `/api/places` is a Backend proxy.
8. **Data model:** `service_location` is needed for the stated service-history requirement but was missing from the earlier ERD; add it if approved.
9. **Vehicle fields:** confirm `fuel_type` enum and how electric cars without engine displacement should be represented; current draft requires positive `engine_volume` and therefore needs adjustment if EV support is in scope.

**Approval checklist:** Backend owner ☐ · Frontend owner ☐ · QA owner ☐ · Instructor ☐
