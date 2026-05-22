#!/bin/sh
set -e

echo "=== Nexum Startup ==="

# Ensure data directory exists
mkdir -p /app/data

# Set Prisma database path to persistent volume
export DATABASE_URL="file:/app/data/nexum.db"

# Run Prisma migrations / push schema
echo "[1/3] Applying database schema..."
bunx prisma db push --skip-generate 2>/dev/null || true

# Generate Prisma client (ensure it matches schema)
echo "[2/3] Generating Prisma client..."
bunx prisma generate

# Seed database if empty (check if admin user exists)
echo "[3/3] Checking if database needs seeding..."
ADMIN_EXISTS=$(bunx prisma db execute --stdin <<EOF
SELECT COUNT(*) FROM User WHERE role = 'admin';
EOF
2>/dev/null | tail -1 | tr -d ' ' || echo "0")

if [ "$ADMIN_EXISTS" = "0" ] || [ -z "$ADMIN_EXISTS" ]; then
  echo "Database is empty or no admin found. Running seed..."
  npx tsx /app/prisma/seed.ts
  echo "Seed completed."
else
  echo "Database already has data. Skipping seed."
fi

echo "=== Starting Nexum Server ==="

# Run the actual command passed to entrypoint
exec "$@"
