# Deploy / Runbook

## Local (Docker Compose)
Prereq: Docker Desktop Engine must be running.

Run:
```powershell
docker compose -f infra/compose/dev.yml up --build
```

If you previously hit a Prisma migration failure (or you want a clean DB), reset volumes:
```powershell
docker compose -f infra/compose/dev.yml down -v
docker compose -f infra/compose/dev.yml up --build
```

Endpoints:
- Customer Web: `http://localhost:35337`
- Admin Web: `http://localhost:35338`
- API: `http://localhost:35400/api`
- Swagger: `http://localhost:35400/api/docs`
 - Android (emulator): API base default is `http://10.0.2.2:4000/api`

Seed admin (compose env):
- `admin@example.com` / `Admin@12345`

Seed customer (compose env):
- `customer@example.com` / `Customer@12345`
- Seed coupons:
  - `SAVE10` (10% off, capped)
  - `FLAT200K` (fixed discount, min subtotal required)

## Notes
- API container runs `prisma migrate deploy` on start.
- `SEED_ON_STARTUP=1` in compose will seed initial data.
- Seed supports:
  - `SEED_PRODUCTS` (default `120`)
  - `SEED_FORCE=1` to force refreshing mock catalog metadata (including demo images)
  - Seed always repairs placeholder/missing product images (replaces older `picsum` placeholders with Unsplash)

To refresh seed data inside the running dev API container:
```powershell
docker exec -e SEED_FORCE=1 tgdd_like_dev-api-1 npx prisma db seed
```
To only repair placeholder images (no forced catalog refresh):
```powershell
docker exec tgdd_like_dev-api-1 npx prisma db seed
```

Quick demo flow (Customer Web):
1. Login as `customer@example.com`
2. Add a product to cart
3. (Optional) Apply coupon in Cart or Checkout (`SAVE10` / `FLAT200K`)
4. Checkout -> place order -> sandbox payment success
5. Open Orders -> Order details -> shipping timeline

Quick demo flow (Admin order workflow):
1. Login as `admin@example.com` / `Admin@12345` at `http://localhost:35338/login`
2. Open `http://localhost:35338/orders`
3. Use state-machine actions on an order:
   - `Pack` -> `Ship` -> `Deliver`
   - Or `Cancel` -> `Refund` (for paid orders)

Quick demo flow (Android offline-first):
1. Open `apps/android` in Android Studio and run on emulator
   - If you want to build from CLI, configure `apps/android/local.properties`:
     ```properties
     sdk.dir=C:\\Users\\<you>\\AppData\\Local\\Android\\Sdk
     ```
2. Open Sync -> Pull catalog
3. Turn off network -> browse cached catalog
4. Login -> add to cart -> Checkout -> Queue order (outbox) while offline
5. Turn network on -> Sync -> Push outbox
6. Open Orders -> open order -> see shipping timeline events

## VPS (Production Skeleton)
`infra/compose/prod.yml` includes a **Caddy** reverse proxy with automatic HTTPS (Let's Encrypt) routing:
- `/` -> customer
- `/admin/` -> admin
- `/api/` -> api

Run (example):
```powershell
$env:DOMAIN="shopdemo.example.com"
$env:ACME_EMAIL="you@example.com"
$env:JWT_ACCESS_SECRET="change_me"
$env:JWT_REFRESH_SECRET="change_me"
docker compose -f infra/compose/prod.yml up --build -d
```

Notes:
- For real HTTPS, `DOMAIN` must be a DNS name pointing to your VPS, and ports `80/443` must be open.
- If `DOMAIN` is not set, it defaults to `localhost` (useful for quick local smoke tests).

