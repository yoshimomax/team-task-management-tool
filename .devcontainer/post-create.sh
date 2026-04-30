#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "==> Writing .env with a random SESSION_SECRET"
if [ ! -f .env ]; then
  SECRET="$(openssl rand -hex 32)"
  cat > .env <<EOF
DATABASE_URL="file:./dev.db"
SESSION_SECRET="${SECRET}"
EOF
fi

echo "==> Installing dependencies"
npm ci

echo "==> Pushing Prisma schema to SQLite"
npm run db:push

echo "==> Seeding sample data (alice / bob, password: password)"
npm run db:seed

cat <<'EOF'

============================================================
✅  Setup complete.

  The dev server will start automatically (npm run dev).
  When port 3000 forwards, a preview tab opens.

  Sample logins (seeded):
    alice@example.com / password
    bob@example.com   / password
============================================================
EOF
