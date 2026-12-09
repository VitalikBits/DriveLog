<p align="center"><img src="docs/assets/logo.svg" alt="DriveLog" width="360"></p>

<h1 align="center">DriveLog</h1>
<p align="center"><strong>Your digital vehicle service book</strong></p>
<p align="center">Track expenses. Manage maintenance. Drive smarter.</p>
<p align="center"><a href="README.md">English</a> · <a href="README-UK.md">Українська</a></p>
<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-22-43853D?logo=nodedotjs&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white">
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-6-46556A?logo=prisma&logoColor=white">
</p>

## About the project

DriveLog is a web application for managing personal vehicles, fuel and charging records, maintenance history and ownership expenses. It brings vehicle information together in one place and supports petrol, diesel, LPG, hybrid and electric vehicles. The project is developed by a three-person team as part of a Software Project Management course.

## Key features

| Module | Capabilities |
| --- | --- |
| Authentication | Registration, sign-in and session renewal |
| Garage | Vehicle profiles, mileage and vehicle selection |
| Fuel and charging | Record history, costs, consumption and period filters |
| Maintenance | Service history, parts and labour costs, maintenance indicators |
| Analytics | Expense summaries and charts by vehicle and period |
| PDF reports | Export vehicle reports and service records |
| Interactive maps | Geolocation, address search, nearby services, fuel and EV charging stations |

> Integration status: analytics is integrated; PDF export and maps are undergoing final review and QA.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, CSS Modules, Axios, Lucide React |
| Backend | Node.js, Express.js, Prisma ORM, Zod, PDFKit |
| Database | PostgreSQL 16 |
| Authentication and security | JWT, bcryptjs, Helmet, CORS |
| Maps (integration) | Leaflet, React Leaflet, Geoapify |
| Testing and tooling | Jest, Supertest, ESLint, Git, GitHub, Docker Compose |
| Design and planning | Figma, Trello, OpenAPI |

## System architecture

```mermaid
flowchart TD
    U["Web browser"] --> F["React / TypeScript"]
    F <-->|REST / JSON| B["Node.js / Express"]
    B <-->|Prisma| D[(PostgreSQL)]
    B <-->|Places API| G[Geoapify]
    B --> P[PDFKit]
```

The frontend communicates with the REST API through Axios. The API validates input, applies business rules and accesses PostgreSQL through Prisma. The client attaches a Bearer access token and coordinates token renewal after eligible 401 responses. Geoapify provides external place data, whose availability and completeness depend on the provider.

Core database models: `User`, `Vehicle`, `FuelLog`, `ServiceLog`, `RefreshToken`.

## Repository structure

```text
DriveLog/
├── backend/
│   ├── assets/
│   ├── prisma/
│   ├── src/
│   ├── tests/
│   ├── .env.example
│   └── docker-compose.yml
├── frontend/
│   ├── public/
│   └── src/
│       ├── api/
│       ├── assets/
│       ├── components/
│       ├── services/
│       └── types/
├── docs/
│   ├── assets/
│   │   └── logo.svg
│   ├── planning/
│   ├── api-contract.md
│   ├── database-design.md
│   ├── database-erd.md
│   └── openapi.yaml
├── README.md
└── README-UK.md
```

## Getting started

Requirements: Node.js 22.12+ (or a compatible newer LTS), npm, Git, Docker Desktop with Compose or a local PostgreSQL 16 instance. Obtain access to the repository before cloning.

```bash
git clone https://github.com/VitalikBits/DriveLog.git
cd DriveLog
cd backend
npm ci
```

Create the backend environment file from the example (PowerShell):

```powershell
Copy-Item .env.example .env
```

On macOS/Linux use `cp .env.example .env`. Configure `DATABASE_URL`, `FRONTEND_ORIGIN`, `JWT_ACCESS_SECRET` and `REFRESH_TOKEN_SECRET`. Replace example secrets with distinct strong random values. For Maps API, configure `GEOAPIFY_API_KEY` on the backend. Never commit `.env` files.

```bash
docker compose up -d db
npm run db:generate
npm run db:deploy
npm run dev
```

Docker Compose starts only PostgreSQL. The migration command assumes committed migrations are present. Check the local API at `http://localhost:3000/api/health` and `http://localhost:3000/api/ready`.

In a second terminal, from the repository root:

```bash
cd frontend
npm ci
```

Create `frontend/.env` with the following value for local development:

```dotenv
VITE_API_URL=http://localhost:3000/api
```

```bash
npm run dev
```

Open `http://localhost:5173`. Set backend `FRONTEND_ORIGIN` to the actual frontend origin if the port changes. The existing Vite proxy targets Render; the explicit local API URL above selects the local backend instead.

## Testing and quality assurance

```bash
# backend/
npm test
npm run db:validate

# frontend/ (separate terminal)
npm run lint
npm run build
```

The team uses test cases, defect reports, developer checks and regression testing. Backend test tooling includes Jest and Supertest. Final test results and release readiness are subject to QA confirmation.

## Project management

Development is organised into three two-week sprints using a task board, PERT estimates, pull requests and retrospectives.

| Sprint | Focus | Tasks | Planned person-hours |
| --- | --- | ---: | ---: |
| 1 | Foundation, authentication, garage and initial fuel features | 20 | 147.7 |
| 2 | Fuel history, maintenance, analytics and PDF | 24 | 148.4 |
| 3 | Maps, integration, testing and release preparation | 15 | 139.2 |
| **Total** | | **59** | **435.3** |

These are sprint-plan estimates, not measured actual hours. Actual effort was not tracked systematically and will be assessed separately.

## Documentation

- [API contract](docs/api-contract.md)
- [OpenAPI specification](docs/openapi.yaml)
- [Database design](docs/database-design.md)
- [Entity relationship diagram](docs/database-erd.md)

### Project planning

- [Technical specification (PDF)](docs/planning/technical-specification.pdf)
- [User stories and tasks (PDF)](docs/planning/user-stories-and-tasks.pdf)
- [Sprint planning (PDF)](docs/planning/sprint-planning.pdf)
- [Sprint 1 retrospective (PDF)](docs/planning/sprint-1-retrospective.pdf)
- [Sprint 2 retrospective (PDF)](docs/planning/sprint-2-retrospective.pdf)
- [Sprint 3 retrospective (PDF)](docs/planning/sprint-3-retrospective.pdf)

QA materials will be added after final testing.

## Development workflow

Create a task branch → implement and test → commit and push → open a pull request → review and QA → merge approved changes into main.

## Team

| Role | Responsibilities |
| --- | --- |
| Team Lead / UX/UI / Frontend | Planning, coordination, design, client development and integration |
| Backend / DevOps | REST API, database, server logic and deployment infrastructure |
| QA Engineer | Test planning, test cases, defect reporting and regression checks |

## Deployment and demo

The previous deployment used Render. Following the expiration of the free database period, the team is preparing an infrastructure migration. Updated URLs will be added after the new deployment is verified. Screenshots and a demo GIF will be added after final integration.

---
<p align="center">DriveLog · Software Project Management</p>
