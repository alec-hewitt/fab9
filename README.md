# fab9

Cloud-based PLM + SCM platform with content-addressable data versioning.

## Quick Start

```bash
# Start infrastructure (Postgres, Redis, MinIO)
docker compose up -d

# Install dependencies
bun install

# Run database migrations
cd packages/db && bunx drizzle-kit migrate

# Seed sample data
bun run packages/db/src/seed.ts

# Start dev servers (API on :4000, Web on :3000)
bun run dev
```

## Architecture

```
fab9/
  apps/
    api/     → Hono + Bun API server (port 4000)
    web/     → React + Vite frontend (port 3000)
  packages/
    db/      → Drizzle ORM schema + migrations + helpers
    shared/  → Zod schemas + shared types
```

### Data Model

Every entity version is **content-addressed** (SHA-256 hash of contents), inspired by Git:

- **objects** — immutable content blobs keyed by hash
- **refs** — mutable pointers (like git branches) to current object hash
- **versions** — linked list of hashes forming version history
- **edges** — graph relationships between entities (BOM contains part, etc.)
- **events** — append-only audit log of all mutations

### Tech Stack

- **Frontend**: React 19, Vite, TanStack Router/Query, Tailwind CSS v4, React Three Fiber
- **Backend**: Hono on Bun
- **Database**: PostgreSQL 16 (Drizzle ORM)
- **Infrastructure**: Docker Compose (Postgres + Redis + MinIO)
