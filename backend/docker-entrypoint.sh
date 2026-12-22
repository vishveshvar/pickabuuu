#!/bin/sh
# Waits for the database, applies idempotent migrations, then starts the API.
set -e

echo "[entrypoint] running migrations..."
node scripts/migrate.js

echo "[entrypoint] starting API..."
exec node dist/index.js
