
# DriveLog — Entity Relationship Diagram

## Database Schema

```mermaid
erDiagram
    users ||--o{ vehicles : owns
    users ||--o{ refresh_tokens : has
    vehicles ||--o{ fuel_logs : records
    vehicles ||--o{ service_logs : has

    users {
        uuid id PK
        varchar email UK
        text password_hash
        timestamp created_at
        timestamp updated_at
    }

    vehicles {
        uuid id PK
        uuid user_id FK
        varchar brand
        varchar model
        int year
        varchar fuel_type
        decimal engine_volume
        int initial_mileage
        int current_mileage
        timestamp created_at
        timestamp updated_at
    }

    fuel_logs {
        uuid id PK
        uuid vehicle_id FK
        timestamp date
        int mileage
        decimal liters
        decimal cost
        boolean is_full_tank
        timestamp created_at
    }

    service_logs {
        uuid id PK
        uuid vehicle_id FK
        timestamp date
        varchar category
        text description
        int mileage
        decimal parts_cost
        decimal labor_cost
        boolean resets_maintenance_interval
        timestamp created_at
        timestamp updated_at
    }

    refresh_tokens {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        timestamp expires_at
        timestamp revoked_at
        timestamp created_at
    }
```

## Relationships

- users → vehicles: One-to-Many
- users → refresh_tokens: One-to-Many
- vehicles → fuel_logs: One-to-Many
- vehicles → service_logs: One-to-Many

## Deletion Rules

- Deleting a user cascades to their vehicles and refresh tokens.
- Deleting a vehicle cascades to its fuel and service logs.
- Deleting one vehicle does not affect other vehicles.
