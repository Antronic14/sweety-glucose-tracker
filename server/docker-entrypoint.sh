#!/bin/sh
set -e

echo "Applying Prisma database migrations..."
npx prisma migrate deploy

echo "Starting Sweety API server..."
exec node src/server.js
