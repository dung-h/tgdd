# TGDD-like E-Commerce Monorepo (Web + Android + API)

## Quick Start (Local)
1. `docker compose -f infra/compose/dev.yml up --build`
2. Customer Web: `http://localhost:35337`
3. Admin Web: `http://localhost:35338`
4. API: `http://localhost:35400/api`
5. Swagger: `http://localhost:35400/api/docs`

## Services
- `services/api` NestJS + Prisma + Postgres + Redis
- `apps/web-customer` Next.js customer UI
- `apps/web-admin` Next.js admin UI
- `apps/android` Kotlin/Compose (skeleton in Sprint 0)

## Docs
See `docs/` for SRS, ADRs, API notes, test plan, and deployment notes.


