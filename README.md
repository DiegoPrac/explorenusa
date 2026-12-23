# ExploreNusa

[![Verify](https://github.com/DiegoPrac/explorenusa/actions/workflows/check.yml/badge.svg)](https://github.com/DiegoPrac/explorenusa/actions/workflows/check.yml) [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791)](https://www.postgresql.org/docs/17/) [![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)](tsconfig.json)

**Discover Indonesia. Plan meaningful journeys.** A full-stack trip planner for exploring 30 destinations, saving favorites and sharing the cost of a multi-day itinerary.

![ExploreNusa running at 1366 pixels](screenshots/1366.jpg)

[Phone](screenshots/390.jpg) · [Tablet](screenshots/768.jpg) · [Desktop](screenshots/1920.jpg) · [Compact](screenshots/360.jpg) · [Deployment](docs/DEPLOYMENT.md) · [Learning guide in Indonesian](LEARNING_GUIDE_ID.md) · [Interview practice](INTERVIEW_PREPARATION_ID.md)

## Problem and approach

A list of places is hard to turn into a realistic group budget. Travelers need to know which costs are shared and which are still missing. ExploreNusa connects discovery to a daily plan and reports unknown tickets separately.

- Search and sort the catalog, switch grid and list views or inspect a Leaflet map. Compare nearby places and read source links.
- Save places, set a category preference and review destinations. Admins manage categories, places, account suspension and review moderation.
- Organize, reorder and annotate stops, enter travel minutes, split costs in rupiah and print the plan.

**Stack** · Next.js App Router, React, TypeScript, Tailwind CSS, Leaflet, PostgreSQL, Prisma, Zod and bcryptjs. Vitest, Testing Library and Playwright cover calculations, access and browser behavior.

**Code map** · UI and API routes in `app/`, ranking and arithmetic in `lib/travel.ts`, records and schema in `prisma/`, photography in `public/` and browser and unit checks in `tests/`.

## Architecture and data model

```mermaid
flowchart LR
  UI[Next.js client] -->|JSON + cookie| API[App Router handler]
  UI --> M[Leaflet map]
  M --> T[OSM tiles]
  API -->|validated queries| P[Prisma]
  P --> DB[(PostgreSQL)]
  UI --> L[Local WebP photos]
```

```mermaid
erDiagram
  User ||--o{ Session : opens
  User ||--o{ Save : owns
  Place ||--o{ Save : receives
  User ||--o{ Review : writes
  Place ||--o{ Review : receives
  User ||--o{ Trip : plans
  Category ||--o{ Place : groups
```

[Architecture, data rules and trade-offs](docs/ARCHITECTURE.md)

## Run locally

Install Docker with Compose v2 and Git. Use Linux containers on Windows 11. With a source archive, open the extracted project folder and skip cloning.

```sh
git clone https://github.com/DiegoPrac/explorenusa.git
cd explorenusa
```

Copy `.env.example` to `.env` with `Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` on Linux. Set the variables before starting. Never commit this file.

| Setting | Local value or purpose |
|---|---|
| DB_PASSWORD | Generate a unique random hex string of at least 32 characters. Compose builds the private database URL. |
| APP_ORIGIN | http://localhost:3000 with no trailing slash |
| APP_ENV | local for private testing, production for a hosted deployment |
| SEED_DEMO | no by default. Choose yes for both local demo roles. |
| DEMO_PASSWORD | A different random local-only password of 16–64 ASCII characters when seeding demo accounts |
| DATABASE_URL | Outside Compose only, a PostgreSQL URL for a fresh dedicated database |


```sh
docker compose config -q
docker compose up --build -d
docker compose logs -f web
```

Open [localhost](http://localhost:3000). The web container runs `npx prisma migrate deploy && npm run seed` before serving requests. The named volume survives `docker compose down`. Seeds are idempotent for existing records and do not reset account passwords. Enabling a seed does not remove old demo accounts when you disable it. Never promote a demo database to production.

With local demo seeding enabled, sign in as `traveler@example.test` or `admin@example.test` with the password you set. Open Map, select a place, save it and create a two-day plan. Compare a known admission fee with a blank one.

## API

Read `GET /api/catalog` for places, categories, current profile, saves and trips. A signed-out response includes `"me": null`. All writes require JSON, `X-Nusa: 1` and a matching browser origin. For example, after signing in on localhost, run this in the same origin's browser console to save the first place.

```js
const {places} = await (await fetch('/api/catalog')).json()
const saved = await fetch('/api/save', {
  method: 'POST',
  headers: {'Content-Type':'application/json','X-Nusa':'1'},
  body: JSON.stringify({pid:places[0].id})
})
console.log(saved.status, await saved.json()) // 200 {ok:true}
```

| Path under /api | Method and payload |
|---|---|
| register, login | POST email and password, also name for registration |
| logout, profile | POST empty object to logout, name and favorite for profile |
| save | POST or DELETE pid |
| review | POST pid, stars 1–5 and body. DELETE pid, with optional uid for moderators |
| trips | POST plan, include id to edit. DELETE id. See Plan in lib/travel.ts |
| places, category | Admin POST to add or update, DELETE by id or category name |
| users | Admin POST id and disabled for a non-admin account |

Expected errors include 400 for invalid fields, 401 for a missing session, 403 for role or header failures and 404 for unavailable records.


## Verify from source

Use a **fresh isolated PostgreSQL 17 database** per run, Node.js 24 and npm. Export `DATABASE_URL`, `APP_ORIGIN`, `APP_ENV=local`, `SEED_DEMO=yes` and a new `DEMO_PASSWORD` in the shell. Compose variables are not automatically exported to your terminal. Leave the web port free and stop competing workers. These checks create test records.

```sh
npm ci
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run lint
npm test
npm run build
npx playwright install chromium
npm run e2e
```

Five unit/component tests plus six Playwright tests exercise the API and five viewport sizes. The admin test creates a category. Run against a new database to repeat it. GitHub Actions runs verification on Linux. Browser screenshots are artifacts. A successful build does not publish an application.

## Decisions and limits

A transparent ranking formula avoids relying on an external recommendation service. Flexible JSON plans simplify reordering but require application validation for stop references. The seed intentionally omits unverified fees, so a fee cap can yield zero results until an administrator adds checked estimates. Six credited photos cover six locations. The rest have typographic cards. The journal is shared across destinations. Routing, live schedules, verified opening hours and ticket booking remain outside this version. Next steps include route-aware estimates, richer licensed galleries and paged review queries.

[Photography and licenses](IMAGE_CREDITS.md) · [Destination records and sources](prisma/places.json)

## Deployment and authorship

Build from the Dockerfile, provision PostgreSQL and follow the [deployment checklist](docs/DEPLOYMENT.md). No hosted app is advertised.

Diego Valentino Augusta · [GitHub](https://github.com/DiegoPrac) · Independent student portfolio project. AI assisted with design, implementation, tests and documentation. See [AI assistance](AI_ASSISTANCE.md), [contributing](CONTRIBUTING.md), [security](SECURITY.md) and [rights](LICENSE). Dependencies and credited assets retain their own licenses.
