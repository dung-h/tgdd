# Software Requirements Specification (SRS) - TGDD-like E-Commerce

## Scope
The system includes:
- Customer Web (browse, search, product detail, cart, checkout, orders)
- Admin Web (dashboard, catalog CRUD, orders, promotions, users)
- Android App (offline-first catalog + cart + queued ops + sync)
- Backend API (NestJS) + Postgres + Redis

## Actors
- Customer: browse products, purchase, track orders
- Admin: manage catalog, manage orders, manage promotions/users

## Functional Requirements
### Auth
- FR-A1: Register and login using email/password
- FR-A2: JWT access + refresh tokens
- FR-A3: RBAC (Customer vs Admin)

### Catalog
- FR-C1: Category/Brand/Product/Variant/Image CRUD (Admin)
- FR-C2: Browse + search + basic filters (Customer Web + Android)

### Cart / Checkout / Orders
- FR-O1: Cart updates (Customer Web + Android local-first cart)
- FR-O2: Checkout creates an order with idempotency protection
- FR-O3: Order tracking timeline (shipping events)

### Integrations (Sandbox)
- FR-P1: Payment intent + webhook sandbox updates payment status
- FR-S1: Shipping sandbox + status advancement + timeline events

### Offline-first Sync (Breakthrough)
- FR-SYNC1: Android catalog cache using Room
- FR-SYNC2: Outbox queue for offline mutations + retry
- FR-SYNC3: `/api/sync/pull` catalog changes by cursor
- FR-SYNC4: `/api/sync/push` batch ops with idempotency `(userId, clientOpId)`

## Non-functional Requirements
- NFR-SEC: Argon2 password hashing, input validation, RBAC, rate limiting, security headers
- NFR-PERF: Paging/capped `take` on list APIs; avoid unbounded queries
- NFR-DEPLOY: Docker Compose local; production deploy via Docker + reverse proxy + HTTPS
- NFR-OBS: `/api/healthz`, structured logs, minimal audit trail for sensitive write actions

