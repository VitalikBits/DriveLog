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
- `GET /api/auth/me`: returns current user; updates the current user profile (name, email, avatar); requires access token.

**Browser integration:** for cross-origin cookie requests, Backend must configure an explicit CORS origin and credentials; Frontend must send `credentials: 'include'`. CSRF protections for cookie-based refresh/logout must be decided before implementation. Access tokens should not be stored in localStorage by default.

### Example: register

`POST /api/auth/register`

```json
{
  "name": "Viktoriia",
  "email": "driver@example.com",
  "password": "StrongPass123"
}
```

`201 Created` (plus refresh cookie):

```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Viktoriia",
    "email": "driver@example.com",
    "avatar_url": null,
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
| 1 | PATCH | `/api/auth/me` | Update current user profile | 200 |
| 1 | GET | `/api/vehicles` | Own vehicles | 200 |
| 1 | POST | `/api/vehicles` | Create vehicle | 201 |
| 1 | GET | `/api/vehicles/{id}` | Vehicle details | 200 |
| 1 | PATCH | `/api/vehicles/{id}` | Edit vehicle | 200 |
| 1 | DELETE | `/api/vehicles/{id}` | Delete vehicle and dependent logs | 204 |
| 1 | GET | `/api/vehicles/{id}/fuel-logs` | List fuel logs | 200 |
| 1 | POST | `/api/vehicles/{id}/fuel-logs` | Add fuel log | 201 |
| 2 | GET | `/api/vehicles/{id}/service-logs` | List service history | 200 |
| 2 | POST | `/api/vehicles/{id}/service-logs` | Add service record | 201 |
| 2 | PATCH | `/api/vehicles/{id}/service-logs/{logId}` | Edit service details (safe fields only) | 200 |
| 2 | GET | `/api/vehicles/{id}/maintenance` | Maintenance status | 200 |
| 2 | GET | `/api/vehicles/{id}/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD` | Aggregate costs | 200 |
| 2 | GET | `/api/vehicles/{id}/report?from=YYYY-MM-DD&to=YYYY-MM-DD` | Download PDF report | 200 |
| 3 | GET | `/api/places?lat=...&lon=...&radius_km=...&category=...&q=...` | Search nearby places | 200 |

**No PATCH or DELETE for individual fuel logs:** fuel history is append-only; deleting the parent vehicle cascades to logs.  
**No DELETE for individual service records:** to preserve history integrity and mileage calculations; `PATCH` is restricted to safe fields only.

## 4. Vehicle contract

`POST /api/vehicles`

```json
{
  "brand": "Tesla",
  "model": "Model 3",
  "year": 2023,
  "fuel_type": "ELECTRIC",
  "engine_volume": null,
  "initial_mileage": 15000,
  "photo_url": null
}
```

`201 Created`:

```json
{
  "id": "7c99bce3-6c48-4a67-84c5-5a9b50e48211",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "brand": "Tesla",
  "model": "Model 3",
  "year": 2023,
  "fuel_type": "ELECTRIC",
  "engine_volume": null,
  "initial_mileage": 15000,
  "current_mileage": 15000,
  "photo_url": null,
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
  "date": "2026-10-25",
  "mileage": 234500,
  "liters": 35.5,
  "price_per_liter": 59.15,
  "cost": 2100,
  "is_full_tank": true,
  "station": "OKKO",
  "fuel_type": "A-95"
}
```

`201 Created`:

```json
{
  "id": "5bcfe69e-b8db-443d-bdcc-8c5707f7bd91",
  "vehicle_id": "7c99bce3-6c48-4a67-84c5-5a9b50e48211",
  "date": "2026-10-25",
  "mileage": 234500,
  "liters": 35.5,
  "price_per_liter": 59.15,
  "cost": 2100,
  "is_full_tank": true,
  "fuel_type": "A-95",
  "station": "OKKO",
  "consumption_l_per_100km": null,
  "created_at": "2026-10-22T10:00:00Z"
}
```

**Rules:** mileage >= vehicle current mileage (equal is allowed); liters > 0; cost >= 0; `is_full_tank` must be explicitly sent as true or false. On creation, `current_mileage` becomes the maximum of its previous value and new mileage, within one database transaction. `consumption_l_per_100km` is `null` when calculation is not possible.

## 6. Service and maintenance contract

`POST /api/vehicles/{id}/service-logs`

```json
{
  "date": "2026-10-25",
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

- `mileage` is required and must be `>=` vehicle current mileage when creating.
- Category enum: `OIL`, `BRAKES`, `SUSPENSION`, `PARTS`, `LABOR`, `OTHER`.
- `parts_cost` and `labor_cost` are required and nonnegative; `total_cost` is calculated automatically.
- `PATCH /api/vehicles/{id}/service-logs/{logId}` allows updating safe fields without modifying historical date or mileage.
- Deletion of individual service records is disabled to maintain history integrity.

## 7. Analytics contract

`GET /api/vehicles/{id}/analytics?from=2026-10-01&to=2026-10-31`

`200 OK`:

```json
{
  "total_cost": 4200,
  "fuel_cost": 2100,
  "service_cost": 600,
  "parts_cost": 1500,
  "current_mileage": 235000,
  "cost_per_km": 4.2
}
```

Cost per km = total expenses divided by distance driven, if distance > 0; otherwise `null`.

## 8. PDF report contract

`GET /api/vehicles/{id}/report?from=2026-10-01&to=2026-10-31`

Returns `200 OK` with `Content-Type: application/pdf` and `Content-Disposition: attachment; filename="drivelog-report.pdf"`. Frontend handles this as a binary Blob.

## 9. Nearby places contract

`GET /api/places?lat=49.84&lon=24.03&radius_km=10&category=SERVICE&q=repair`

Returns a JSON array of `Place` objects, containing `id`, `name`, `category`, `address`, `latitude`, `longitude`, `distance_km`, `phone`, and `rating`.

## 10. Error format

All JSON errors use the same structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data"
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

## 13. Decisions and Engineering Solutions (Approved)

1. **Service mileage conflict:** change `docs/database-design.md` and Prisma schema to `service_logs.mileage NOT NULL` to match TC-036.

2. **Maintenance record:** 
   - **What qualifies as a reset (`resets_maintenance_interval: true`):** Performing major or basic maintenance (such as engine oil and filter replacement, brake fluid change, etc.) after which the mileage countdown to the next service starts fresh. Controlled by the boolean flag `resets_maintenance_interval`.
   - **Initial mileage treatment before first maintenance:** The starting point before the first service record is derived from `initial_mileage` specified in the vehicle profile. The first service record can have a mileage equal to or greater than `initial_mileage`.

3. **Fuel:** 
   - **Chronological ordering:** All fuel logs are automatically sorted by the backend by date and odometer. If a user adds a log with a past date, the backend must recalculate consumption metrics for adjacent records.
   - **Partial refuels and formulas:** 
     - If a refuel is partial (`is_full_tank: false`), average fuel consumption (`consumption_l_per_100km`) is **not calculated** (returns `null`), as it is impossible to accurately measure fuel burned between non-full tanks.
     - If a refuel is full (`is_full_tank: true`), consumption is calculated using the formula:  
       $$\text{Consumption} = \frac{\text{Total liters from all refuels since the last full tank up to current} \times 100}{\text{Current mileage} - \text{Mileage of previous full tank}}$$

4. **Auth:** 
   - **Refresh Token:** Stored exclusively in **`HttpOnly`, `Secure`, SameSite=Lax** cookies (inaccessible via frontend JavaScript to prevent XSS).
   - **Access Token:** Short-lived JWT (e.g., 15 minutes) passed in the `Authorization: Bearer <token>` header.
   - **CORS / CSRF:** Backend configures explicit CORS with credentials enabled (`Access-Control-Allow-Credentials: true`). Cookie-based security relies on SameSite attributes and standard header protections.
   - **Logout (`/api/auth/logout`):** The server revokes the session in the database and clears the refresh cookie (`Set-Cookie` with zero expiration).

5. **Service history:** 
   - **Deletion:** Completely **disabled** for individual service records to preserve history integrity and mileage calculation chains. Deletion is only allowed via cascade when deleting the parent vehicle.
   - **Editing (`PATCH`):** Allowed only for safe fields (`category`, `description`, `service_location`, `parts_cost`, `labor_cost`, `resets_maintenance_interval`).
   - **Immutable-mileage rule:** The date and `mileage` of a service record **cannot be edited** after creation to prevent odometer conflicts.

6. **Costs:** 
   - **Currency:** Strictly **UAH** (Ukrainian Hryvnia). All monetary amounts are accepted as numeric values (stored as DECIMAL in the database).
   - **Categorization:** Expenses are categorized into Fuel (`FuelLog`), Service/Labor (`ServiceLog.labor_cost` and `parts_cost`), and consolidated in Analytics (`Analytics` calculating total costs and `cost_per_km`).

7. **Maps:** 
   - **External Provider:** Utilizing **Nominatim (OpenStreetMap)** for geocoding and place searching.
   - **Backend Proxy (`/api/places`):** The endpoint acts as a backend proxy. The frontend requests our backend (`GET /api/places?lat=...&lon=...`), which securely queries the external map API, maps the response to our `Place` schema, and returns sanitized data.

8. **Data model (`service_location`):** 
   - **Status:** **Approved and added.** The `service_location` field (string representing the garage or service station name/address) is integrated into `ServiceInput`, `ServicePatch`, and `ServiceLog` schemas.

9. **Vehicle fields (Electric Vehicles and Engine Volume):** 
   - **Solution for EVs:** 
     - The `engine_volume` field (number) is made **nullable** or allowed to be `0` for electric vehicles (e.g., EVs without internal combustion engines).
     - In `openapi.yaml`, the strict rule `exclusiveMinimum: true` for `engine_volume` is adjusted to allow `minimum: 0` (where `0` denotes an electric vehicle).

10. **User Profile & Avatar:** 
    - **Solution for User Profile:** 
      - The `PATCH /api/auth/me` endpoint is added to allow updating the current user profile from the frontend `ProfileModal.tsx`.
      - In `openapi.yaml`, the `User` and `UserPatch` schemas include the `avatar_url` field (nullable string) to support user profile pictures.


**Approval checklist:** Backend owner ☐ · Frontend owner ☐ · QA owner ☐ · Instructor ☐