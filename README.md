# CARE Cruise

CARE (Cruise Anytime Recreation Excellence) is a web app for running cruise bookings. It runs on the CARE relational database from Part 1 of the project.

The app has two sides:

- **Staff console:** set up ships and their cabins, plan trips and itineraries, price cabins, find or add passengers, build booking groups, book cabins, assign who sleeps where, sell packages, reserve entertainment, and take payments. What each person can do depends on their staff role.
- **Passenger portal:** passengers can view their trip, itinerary, cabin, packages, dining access, activities and statement, and change their password and contact details.

> **Status: in development.** The design is done and the foundation is being built. Most screens don't exist yet. Progress is tracked in [docs/CHECKLIST.md](docs/CHECKLIST.md).

## Roles

| Role | Can do |
|---|---|
| Admin | Everything: staff accounts, catalogs, ships and their layout, plus all trip and booking work |
| Trips & bookings | Create trips and itineraries and price cabins, plus all booking work |
| Bookings only | Passengers, groups, cabin bookings, packages, entertainment, payments |
| Passenger | View their own trip in the portal; change password and contact details |

Every permission check happens on the server.

## Tech stack

| Part | Uses |
|---|---|
| Client | React 19, TypeScript, Vite, React Router, TanStack Query, Astryx design system, Tailwind CSS v4 |
| Server | Node 24, Express 5, TypeScript (run with tsx), express-session, bcryptjs |
| Shared | TypeScript schema types, business-rule functions and Zod API schemas, used by both client and server |
| Database | MySQL 8 (AWS RDS) via mysql2. Until the database is deployed, the server runs on in-memory mock data |
| Tests | Vitest, Supertest |

## Getting started

You need **Node.js 24** and **npm 11**.

```bash
git clone https://github.com/Krishan101/CARE-Cruise.git
cd CARE-Cruise
npm install
cp server/.env.example server/.env
npm run dev
```

- The client opens at http://localhost:5173.
- The API runs at http://localhost:4000. Check it with http://localhost:4000/api/health.
- The client forwards `/api` requests to the server, so you only need to open the client.

`server/.env` defaults to `DATA_SOURCE=mock`, so no database is needed. To use MySQL, set `DATA_SOURCE=mysql` and fill in the `DB_*` values. MySQL support is still being built.

## Scripts

Run these from the repo root.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and client together |
| `npm run typecheck` | Type-checks shared, server and client |
| `npm run test` | Runs the shared and server tests |
| `npm run lint` | Lints all three packages |
| `npm run build -w @care/client` | Builds the client for production |

## Project layout

```
CARE-Cruise/
├── shared/   types, business rules and API schemas used by both sides
├── server/   Express API
├── client/   React app (staff console and passenger portal)
└── docs/     plan, design and decisions
```

## Docs

| File | What's in it |
|---|---|
| [docs/STACK.md](docs/STACK.md) | How the app is built, and API conventions |
| [docs/SCHEMA.md](docs/SCHEMA.md) | The database tables the app uses (read-only reference) |
| [docs/DESIGN.md](docs/DESIGN.md) | Screens and routes, the visual system, wireframes |
| [docs/CHECKLIST.md](docs/CHECKLIST.md) | Build plan and progress |
| [docs/PENDING.md](docs/PENDING.md) | Open questions and working assumptions |

## Database

The database schema belongs to the database owner on the team. The app is built against it as it is and never changes it. Questions about the schema go in [docs/PENDING.md](docs/PENDING.md).
