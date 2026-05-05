# ADR 0001: Stack Selection

## Decision
- Backend: NestJS (Node.js/TypeScript)
- DB: PostgreSQL
- ORM/migrations: Prisma
- Cache/queue: Redis (later BullMQ)
- Web: Next.js (Customer + Admin)
- Android: Kotlin + Jetpack Compose (offline-first with Room + WorkManager)

## Rationale
- Fast scaffolding + strong typing + clean API docs (Swagger)
- Prisma improves velocity for schema/migrations and seed data
- Next.js supports SEO-ish customer pages and fast iteration
- Offline-first sync pattern is a strong SE highlight for thesis/demo

