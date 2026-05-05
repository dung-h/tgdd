#!/bin/sh
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "Running migrations (waiting for DB)..."
  i=0
  until npx prisma migrate deploy; do
    i=$((i+1))
    if [ "$i" -ge 30 ]; then
      echo "DB not ready after retries; exiting."
      exit 1
    fi
    echo "DB not ready yet; retrying in 2s..."
    sleep 2
  done
fi

if [ "$SEED_ON_STARTUP" = "1" ]; then
  echo "Seeding..."
  npx prisma db seed
fi

echo "Starting API..."
node dist/main.js
