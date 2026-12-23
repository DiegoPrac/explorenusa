# ExploreNusa architecture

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

## Request boundaries

`app/page.tsx` manages discovery, profile and review state. `app/Map.tsx` loads on the client because Leaflet needs a browser. `app/Planner.tsx` owns the draft and print summary. `app/Admin.tsx` renders controls for moderators. All clients are untrusted. `app/api/[action]/route.ts` resolves the hashed session, checks expiry and suspension, validates the payload with Zod and applies ownership in the write itself. The browser cannot grant an admin role. GET responses are private and uncached. Review display names, ratings, text and aggregate save counts are public. Trip plans and saved IDs are private.

The relational schema is in `prisma/schema.prisma`. Composite keys on Save and Review enforce one record per user and place. The user ID supports trip retrieval. Category changes cascade to places. Deleting a place cascades to saves and reviews. A trip keeps its ordered stops inside a JSON plan so the entire draft can be replaced atomically. There is no foreign key inside that JSON. A deleted place can leave a dangling stop, which the user must remove before the next save. Concurrent edits have last-write-wins semantics.

## Ranking and cost

`lib/travel.ts` uses an explicit scoring rule. Add 4 for a preferred category, 3 / (1 + km / 50) from the first saved place in catalog order, 2 for a verified estimate within the selected cap, and average stars divided by 5. Omit missing signals. The price filter excludes unverified fees, so that bonus can be constant within filtered results. Haversine distance gives straight-line proximity. It says nothing about ferries or traffic. For 30 places, filtering in memory and sorting in O(n log n) keeps the API simple. Larger catalogs need server pagination, spatial indexes and a separate review endpoint.

For a trip of d inclusive calendar days with p people, total group cost is transport + extras + room × (d − 1) + food × d × p + sum(known admission) × p. Per-person cost divides by p. Unknown fees remain flagged. Travel minutes come from the planner. Times, tickets and facilities should be checked locally.

## Data provenance

`prisma/places.json` contains 30 editorial summaries with a public reference URL on each record. Coordinates are approximate map anchors. They have not been surveyed. The [national tourism portal](https://www.indonesia.travel/id/en/destination) provides further context. Missing ticket prices and hours stay unverified. Visit lengths are planning suggestions. The six credited photographs are linked to their subjects. Other cards use place names. Tile access requires a connection and follows the [OSM policy](https://operations.osmfoundation.org/policies/tiles/). Never bulk-fetch tiles.
