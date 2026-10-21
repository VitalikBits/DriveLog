### users

Stores registered users and authentication information.

| Column | PostgreSQL Type | Constraints |
|--------|-----------------|-------------|
| id | UUID | PRIMARY KEY |
| email | VARCHAR(255) | NOT NULL, UNIQUE |
| password_hash | TEXT | NOT NULL |
| created_at | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | NOT NULL |

#### Business Rules

- Each user must have a unique email.
- Passwords must be hashed using bcrypt.
- Email and password are required for registration.
- Invalid login credentials must not grant access.
- A user can own multiple vehicles.


### vehicles

Stores vehicles belonging to registered users.

| Column | PostgreSQL Type | Constraints |
|--------|-----------------|-------------|
| id | UUID | PRIMARY KEY |
| user_id | UUID | NOT NULL, FOREIGN KEY |
| brand | VARCHAR(100) | NOT NULL |
| model | VARCHAR(100) | NOT NULL |
| year | INTEGER | NOT NULL |
| fuel_type | VARCHAR(30) | NOT NULL |
| engine_volume | DECIMAL(4,2) | NOT NULL |
| initial_mileage | INTEGER | NOT NULL, CHECK >= 0 |
| current_mileage | INTEGER | NOT NULL, CHECK >= 0 |
| created_at | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | NOT NULL |

#### Relationships

- user_id references users(id).
- One user can own multiple vehicles.
- One vehicle can have multiple fuel logs.
- One vehicle can have multiple service logs.

#### Business Rules

- Initial mileage is required when creating a vehicle.
- Initial mileage cannot be negative.
- Current mileage is initially equal to initial mileage.
- Current mileage must never decrease.
- Adding a fuel or service record may increase current mileage.
- Vehicle characteristics can be edited.
- Deleting a vehicle must cascade to its fuel and service logs.
- Deleting one vehicle must not affect other vehicles.


### fuel_logs

Stores refueling history for each vehicle.

| Column | PostgreSQL Type | Constraints |
|--------|-----------------|-------------|
| id | UUID | PRIMARY KEY |
| vehicle_id | UUID | NOT NULL, FOREIGN KEY |
| date | TIMESTAMP | NOT NULL |
| mileage | INTEGER | NOT NULL, CHECK (mileage >= 0) |
| liters | DECIMAL(10,2) | NOT NULL, CHECK (liters > 0) |
| cost | DECIMAL(12,2) | NOT NULL, CHECK (cost >= 0) |
| is_full_tank | BOOLEAN | NOT NULL |
| created_at | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

#### Relationships

- vehicle_id references vehicles(id).
- One vehicle can have multiple fuel logs.
- Deleting a vehicle cascades to its fuel logs.

#### Business Rules

- Refueling mileage must be >= vehicle current_mileage.
- is_full_tank must be explicitly provided.
- Fuel quantity must be greater than zero.
- Fuel cost cannot be negative.
- Creating a fuel log updates vehicle current_mileage
  when the new mileage is greater.
- Fuel logs are append-only.
- Existing fuel logs cannot be edited or deleted
  through the application API.
- Fuel consumption is calculated using the
  odometer difference between consecutive refuelings.
- Consumption is unavailable without a previous refueling.
- Consumption is unavailable when distance equals zero.
- Partial refueling calculation rules require clarification.
- Fuel log creation and mileage updates must be atomic.


### service_logs

Stores vehicle maintenance and repair history.

| Column | PostgreSQL Type | Constraints |
|--------|-----------------|-------------|
| id | UUID | PRIMARY KEY |
| vehicle_id | UUID | NOT NULL, FOREIGN KEY |
| date | TIMESTAMP | NOT NULL |
| category | VARCHAR(50) | NOT NULL |
| description | TEXT | NULL |
| mileage | INTEGER | NULL, CHECK (mileage >= 0) |
| parts_cost | DECIMAL(12,2) | NOT NULL, DEFAULT 0, CHECK (parts_cost >= 0) |
| labor_cost | DECIMAL(12,2) | NOT NULL, DEFAULT 0, CHECK (labor_cost >= 0) |
| resets_maintenance_interval | BOOLEAN | NOT NULL, DEFAULT FALSE |
| created_at | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | NOT NULL |

#### Relationships

- vehicle_id references vehicles(id).
- One vehicle can have multiple service logs.
- Deleting a vehicle cascades to its service logs.

#### Business Rules

- Each service record belongs to one vehicle.
- Categories include Brakes, Suspension,
  and other maintenance types.
- Mileage is optional.
- If provided, mileage must be >= current_mileage.
- Creating a service record may increase current_mileage.
- Parts and labor costs cannot be negative.
- Total service cost = parts_cost + labor_cost.
- Maintenance reminders use a 10,000 km interval.
- A qualifying maintenance record resets the interval.
- Ordinary repairs do not reset the interval.
- Creating a service record and updating vehicle
  mileage must be atomic.


### refresh_tokens

Stores refresh token sessions for authentication.

| Column | PostgreSQL Type | Constraints |
|--------|-----------------|-------------|
| id | UUID | PRIMARY KEY |
| user_id | UUID | NOT NULL, FOREIGN KEY |
| token_hash | VARCHAR(255) | NOT NULL, UNIQUE |
| expires_at | TIMESTAMP | NOT NULL |
| revoked_at | TIMESTAMP | NULL |
| created_at | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

#### Relationships

- user_id references users(id).
- One user can have multiple refresh tokens.
- Deleting a user cascades to their refresh tokens.

#### Business Rules

- Refresh tokens must not be stored in plaintext.
- Each refresh token belongs to one user.
- Expired refresh tokens cannot be used.
- Revoked refresh tokens cannot be used.
- Refresh tokens are rotated when refreshed.
- Logging out revokes the current refresh token.
- Multiple sessions per user are supported.

#### Related Requirements

- JWT authentication
- Refresh token support
- Secure session management


## Database Normalization

The database schema is designed to satisfy
Third Normal Form (3NF).

### First Normal Form (1NF)

- Each table has a primary key.
- Each column stores an atomic value.
- There are no repeating groups.

### Second Normal Form (2NF)

- All tables use a single-column primary key (UUID).
- Non-key attributes depend on the entire primary key.
- There are no partial dependencies.

### Third Normal Form (3NF)

- Non-key attributes do not have unintended
  transitive dependencies.
- User information is stored only in users.
- Vehicle information is stored only in vehicles.
- Fuel and service records reference vehicles
  through foreign keys.
- Total service cost is calculated from
  parts_cost and labor_cost instead of being
  stored redundantly.

### Data Integrity

- Primary keys uniquely identify records.
- Foreign keys enforce relationships.
- UNIQUE constraints prevent duplicate emails.
- CHECK constraints prevent invalid numeric values.
- Cascading deletes remove dependent vehicle records.
- Application-level validation enforces business rules.
- Database transactions keep mileage updates consistent.

### Design Notes

- current_mileage is stored as a maintained vehicle state.
- Mileage consistency must be enforced by backend logic.
- Partial refueling consumption rules require clarification.