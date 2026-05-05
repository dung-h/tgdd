# CI/CD

## CI (GitHub Actions)
Workflow: `.github/workflows/ci.yml`

Runs on push / PR:
- `npm ci`
- `npm run typecheck`
- `npm run lint`
- `npm run test`
- `npm run build`
- Playwright E2E:
  - starts Docker Compose (`infra/compose/dev.yml`)
  - waits for `http://localhost:35400/api/healthz`
  - runs `npm -w @tgdd/e2e run e2e`

## CD (VPS deploy)
Workflow: `.github/workflows/deploy-vps.yml` (manual trigger)

### Requirements on the VPS
- Docker Engine + Docker Compose plugin installed
- Ports `80/443` open
- Repo cloned (example path): `/opt/tgdd-demo`
- DNS A-record: `DOMAIN` points to the VPS public IP

### Required GitHub Secrets
- `VPS_HOST`
- `VPS_USER`
- `VPS_SSH_KEY` (private key, no passphrase)
- `VPS_APP_DIR` (example: `/opt/tgdd-demo`)
- `DOMAIN`
- `ACME_EMAIL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`

Optional:
- `VPS_PORT` (defaults to `22`)

### What the deploy does
- `git reset --hard origin/main`
- writes a `.env` file on the server
- runs `docker compose -f infra/compose/prod.yml up -d --build`


